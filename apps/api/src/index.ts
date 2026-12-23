import { env } from "cloudflare:workers";
import { readPreferences } from "../../../packages/core/src/index.ts";
import { mailer } from "./adapters/mail.ts";
import { findPreferences, findScenario, findSession, insertScenario, listScenarios, listSessions, savePreferences } from "./adapters/d1.ts";
import { createAuth, learnerOf } from "./auth.ts";
import type { Env } from "./env.ts";
import { videoService } from "./features/video.ts";
import { createApp, LEARNER_HEADER } from "./http.ts";

export { SessionDO } from "./do/session-do.ts";

const bindings = () => env as unknown as Env;
const preferencesOf = async (learnerId: string) => readPreferences(await findPreferences(bindings().DB, learnerId));

const app = createApp({
  videos: videoService(bindings),
  listScenarios: (learnerId, lang) => listScenarios(bindings().DB, lang, learnerId),
  async createScenario(learnerId, input) {
    const scenario = { ...input, id: crypto.randomUUID(), category: "custom", source: "custom" as const };
    await insertScenario(bindings().DB, scenario, learnerId);
    return scenario;
  },
  async createSession(learnerId, { scenarioId, silenceMs, level }) {
    const { DB, SESSION } = bindings();
    if (!(await findScenario(DB, scenarioId, learnerId))) return null;
    const id = SESSION.newUniqueId();
    await SESSION.get(id, { locationHint: "apac-se" }).init({ learnerId, scenarioId, silenceMs, level });
    return id.toString();
  },
  listSessions: (learnerId) => listSessions(bindings().DB, learnerId),
  findSession: (learnerId, id) => findSession(bindings().DB, id, learnerId),
  getPreferences: preferencesOf,
  async savePreferences(learnerId, patch) {
    await savePreferences(bindings().DB, learnerId, patch);
    return preferencesOf(learnerId);
  },
});

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin) return new Response("Forbidden", { status: 403 });

    const auth = createAuth(env, env.DB, url.origin, mailer(env));
    if (url.pathname.startsWith("/api/auth/")) {
      return auth ? auth.handler(request) : new Response("AUTH_SECRET is not set", { status: 500 });
    }
    // A share link is public. Nothing else under /api is, and no caller-named learner gets through with it.
    if (request.method === "GET" && /^\/api\/share\/[0-9a-f]{32}$/.test(url.pathname)) {
      const headers = new Headers(request.headers);
      headers.delete(LEARNER_HEADER);
      return app.fetch(new Request(request, { headers }));
    }
    // One gate in front of both the HTTP routes and the Durable Object.
    const learnerId = await learnerOf(auth, request.headers);
    if (!learnerId) return new Response("Sign in first", { status: 401 });
    // Overwritten on every request, so a caller cannot name a learner.
    const headers = new Headers(request.headers);
    headers.set(LEARNER_HEADER, learnerId);
    const signed = new Request(request, { headers });

    const session = url.pathname.match(/^\/ws\/session\/([0-9a-f]{64})$/);
    if (session) {
      if (request.headers.get("upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
      let id: DurableObjectId;
      try {
        id = env.SESSION.idFromString(session[1]!);
      } catch {
        return new Response("Unknown session", { status: 404 });
      }
      return env.SESSION.get(id).fetch(signed);
    }
    return app.fetch(signed);
  },
};
