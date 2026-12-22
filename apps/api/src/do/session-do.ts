import { DurableObject } from "cloudflare:workers";
import { SESSION_LIMIT_MS, type EndReason, type Level, type ServerMessage, type Turn } from "../../../../packages/contracts/src/index.ts";
import {
  buildPrompt,
  initialState,
  reduce,
  type Effect,
  type SessionEvent,
  type SessionState,
} from "../../../../packages/core/src/index.ts";
import { findScenario, saveSession } from "../adapters/d1.ts";
import { geminiProvider } from "../adapters/gemini.ts";
import type { ProviderEvent, VoiceConnection } from "../adapters/voice-provider.ts";
import type { Env } from "../env.ts";
import { LEARNER_HEADER, type NewSession } from "../http.ts";

type Meta = { learnerId: string; scenarioId: string; silenceMs: number; level?: Level; startedAt?: number; resumeHandle?: string; ended?: boolean };
type Connection = { socket: WebSocket; voice?: VoiceConnection; state: SessionState };

const turnKey = (seq: number) => `turn:${String(seq).padStart(6, "0")}`;

/** One session. Runs the core reducer and performs its effects. */
export class SessionDO extends DurableObject<Env> {
  private current?: Connection;

  async init(session: NewSession & { learnerId: string }) {
    await this.ctx.storage.put<Meta>("meta", session);
  }

  async fetch(request: Request): Promise<Response> {
    const before = await this.ctx.storage.get<Meta>("meta");
    // Another learner's session looks the same as one that does not exist.
    if (!before || before.learnerId !== request.headers.get(LEARNER_HEADER)) return new Response("Unknown session", { status: 404 });

    // D1 lets other requests in while it runs, so it comes before any connection is replaced.
    const scenario = await findScenario(this.env.DB, before.scenarioId, before.learnerId);
    if (!scenario) return new Response("Unknown scenario", { status: 404 });
    // Read again: another request may have changed it while D1 was running.
    const meta = (await this.ctx.storage.get<Meta>("meta"))!;

    const [client, socket] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    socket.binaryType = "arraybuffer";
    socket.accept();
    const accepted = new Response(null, { status: 101, webSocket: client });

    // From here to `this.current = ...` only storage is awaited, which holds other requests back.
    if (this.current) this.dispatch(this.current, { type: "end", reason: "replaced", atMs: this.elapsed(meta) });
    const turns = [...(await this.ctx.storage.list<Turn>({ prefix: "turn:" })).values()];
    send(socket, { type: "history", turns });
    if (meta.ended) {
      send(socket, { type: "ended", reason: "hangup" });
      socket.close(1000, "ended");
      return accepted;
    }

    // The alarm, unlike a timer, survives an eviction.
    if (!meta.startedAt) {
      meta.startedAt = Date.now();
      await this.ctx.storage.put("meta", meta);
      await this.ctx.storage.setAlarm(meta.startedAt + SESSION_LIMIT_MS);
    }

    const nextSeq = turns.length ? turns[turns.length - 1]!.seq + 1 : 0;
    const connection: Connection = { socket, state: initialState(nextSeq, !!meta.resumeHandle) };
    this.current = connection;

    socket.addEventListener("message", ({ data }) => {
      if (typeof data !== "string") {
        // Audio skips the reducer; its state only gates it.
        if (connection.state.status === "live") connection.voice?.sendAudio(data as ArrayBuffer);
        return;
      }
      if (data === '{"type":"hangup"}') this.dispatch(connection, { type: "end", reason: "hangup", atMs: this.elapsed(meta) });
    });
    socket.addEventListener("close", () =>
      this.dispatch(connection, { type: "end", reason: "clientLeft", atMs: this.elapsed(meta) }),
    );

    const provider = geminiProvider(this.env.GEMINI_API_KEY, this.env.VOICE_MODEL);
    const config = { prompt: buildPrompt(scenario, meta.level), lang: scenario.lang, silenceMs: meta.silenceMs, resumeHandle: meta.resumeHandle };
    try {
      // Events can arrive before connect() returns, so they are applied after it.
      const early: ProviderEvent[] = [];
      let open = false;
      connection.voice = await provider.connect(config, (event) => {
        if (open) this.onProvider(connection, meta, event);
        else early.push(event);
      });
      open = true;
      early.forEach((event) => this.onProvider(connection, meta, event));
    } catch (error) {
      console.error("voice provider", error instanceof Error ? error.message : "failed");
      this.dispatch(connection, { type: "end", reason: "providerClosed", atMs: this.elapsed(meta) });
    }
    // The browser may have left while the provider was connecting.
    if (connection.state.status === "ended") connection.voice?.close();

    return accepted;
  }

  async alarm() {
    const meta = await this.ctx.storage.get<Meta>("meta");
    if (!meta) return;
    if (this.current) this.dispatch(this.current, { type: "end", reason: "timeLimit", atMs: this.elapsed(meta) });
    else await this.ctx.storage.put<Meta>("meta", { ...meta, ended: true });
    // Also covers an object evicted mid-call. A failure here makes the alarm run again.
    await this.flushHistory();
  }

  /** Copies the turns in storage to D1 for the history screen. */
  private async flushHistory() {
    const meta = await this.ctx.storage.get<Meta>("meta");
    const turns = [...(await this.ctx.storage.list<Turn>({ prefix: "turn:" })).values()];
    // A call where the learner never spoke is not worth listing.
    if (!meta?.startedAt || !turns.some((turn) => turn.speaker === "user")) return;
    const seconds = Math.round(turns[turns.length - 1]!.atMs / 1000);
    await saveSession(this.env.DB, { id: this.ctx.id.toString(), learnerId: meta.learnerId ?? null, scenarioId: meta.scenarioId, startedAt: meta.startedAt, seconds }, turns);
  }

  private elapsed(meta: Meta) {
    return meta.startedAt ? Date.now() - meta.startedAt : 0;
  }

  private onProvider(connection: Connection, meta: Meta, event: ProviderEvent) {
    const atMs = this.elapsed(meta);
    switch (event.type) {
      case "audio":
        if (connection.state.status === "live") connection.socket.send(event.data);
        return;
      case "closed":
        console.log("voice provider closed", event.code, event.reason);
        return this.dispatch(connection, { type: "end", reason: "providerClosed", atMs });
      case "interrupted":
      case "turnComplete":
        return this.dispatch(connection, { type: event.type, atMs });
      default:
        return this.dispatch(connection, event);
    }
  }

  private dispatch(connection: Connection, event: SessionEvent) {
    const [state, effects] = reduce(connection.state, event);
    connection.state = state;
    effects.forEach((effect) => this.perform(connection, effect));
  }

  private perform(connection: Connection, effect: Effect) {
    switch (effect.type) {
      case "send":
        return send(connection.socket, effect.message);
      case "startConversation":
        return connection.voice?.startConversation();
      case "saveTurn":
        void this.ctx.storage.put(turnKey(effect.turn.seq), effect.turn);
        return;
      case "saveResumeHandle":
        return this.updateMeta({ resumeHandle: effect.handle });
      case "close":
        if (effect.final) this.updateMeta({ ended: true });
        this.close(connection, effect.reason);
        // The turns saved by the effects before this one are already visible in storage.
        this.ctx.waitUntil(
          this.flushHistory()
            // Nothing is left for the alarm to do after a final, successful copy.
            .then(() => (effect.final ? this.ctx.storage.deleteAlarm() : undefined))
            .catch((error: unknown) => console.error("history", error instanceof Error ? error.message : "failed")),
        );
        return;
    }
  }

  private updateMeta(change: Partial<Meta>) {
    void this.ctx.storage.transaction(async (tx) => {
      const meta = await tx.get<Meta>("meta");
      if (meta) await tx.put<Meta>("meta", { ...meta, ...change });
    });
  }

  private close(connection: Connection, reason: EndReason) {
    if (this.current === connection) this.current = undefined;
    connection.voice?.close();
    try {
      connection.socket.close(1000, reason);
    } catch {
      // Already closed by the browser.
    }
  }
}

function send(socket: WebSocket, message: ServerMessage) {
  try {
    socket.send(JSON.stringify(message));
  } catch {
    // The browser is gone; its close event ends the session.
  }
}
