// The call lives outside React: audio must start from a click and survive re-renders.
import type { EndReason, Lang, ServerMessage } from "../../../../../packages/contracts/src/index.ts";
import { toPcm16 } from "../../audio/pcm.ts";
import { createPlayer } from "../../audio/player.ts";
import { addMessage, type Line } from "./transcript.ts";
import { keepScreenAwake } from "./wake-lock.ts";

export type CallSnapshot = { lang: Lang; status: string; live: boolean; lines: Line[]; canReconnect: boolean; paused: boolean; error?: string };

const END_TEXT: Record<EndReason, string> = {
  hangup: "วางสายแล้ว",
  timeLimit: "ครบ 14 นาทีแล้ว",
  providerClosed: "AI ตัดการเชื่อมต่อ",
  clientLeft: "หลุดการเชื่อมต่อ",
  replaced: "มีการเชื่อมต่อใหม่จากที่อื่น",
};

const idle: CallSnapshot = { lang: "en-US", status: "ยังไม่ได้เชื่อมต่อ", live: false, lines: [], canReconnect: true, paused: false };
let snapshot = idle;
let stop: (() => void) | undefined;
let pause: ((paused: boolean) => void) | undefined;
/** The reply audio of the current call. Read every frame, so it stays out of the snapshot. */
let voice: Pick<ReturnType<typeof createPlayer>, "analyser" | "speaking"> | undefined;
export const currentVoice = () => voice;
const listeners = new Set<() => void>();

const set = (change: Partial<CallSnapshot>) => {
  snapshot = { ...snapshot, ...change };
  listeners.forEach((listener) => listener());
};

export const callStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  get: () => snapshot,
};

export function hangUp() {
  stop?.();
}

/** Freezes the mic and the reply audio together. What arrives meanwhile plays after resuming. */
export function pauseCall(paused: boolean) {
  pause?.(paused);
}

export function resetCall() {
  stop?.();
  snapshot = idle;
}

/**
 * Call this directly from a click: iOS only lets the AudioContext start there,
 * so it is created before anything is awaited.
 */
export function startCall(lang: Lang, getSessionId: () => Promise<string> | string) {
  stop?.();
  const audio = new AudioContext();
  const player = createPlayer(audio);
  voice = player;
  const releaseScreen = keepScreenAwake();
  let socket: WebSocket | undefined;
  let mic: MediaStream | undefined;
  let done = false;
  let ready = false;

  const finish = (status: string, canReconnect: boolean) => {
    if (done) return;
    done = true;
    stop = undefined;
    pause = undefined;
    voice = undefined;
    releaseScreen();
    player.flush();
    mic?.getTracks().forEach((t) => t.stop());
    void audio.close();
    socket?.close(1000);
    set({ status, canReconnect, live: false, paused: false });
  };
  stop = () => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "hangup" }));
    finish(END_TEXT.hangup, false);
  };
  pause = (paused) => {
    void (paused ? audio.suspend() : audio.resume());
    set({ paused });
  };
  set({ lang, paused: false, status: "กำลังเชื่อมต่อ…", live: true, lines: [], canReconnect: false, error: undefined });

  const onMessage = (message: ServerMessage) => {
    set({ lines: addMessage(snapshot.lines, message) });
    if (message.type === "ready") {
      ready = true;
      set({ status: "คุยได้เลย" });
    } else if (message.type === "interrupted") {
      player.flush();
    } else if (message.type === "ended") {
      finish(END_TEXT[message.reason], message.reason !== "hangup" && message.reason !== "timeLimit");
    }
  };

  const connect = async () => {
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    if (done) return mic.getTracks().forEach((t) => t.stop());
    await audio.audioWorklet.addModule("/worklet.js");
    const sessionId = await getSessionId();
    if (done) return;

    socket = new WebSocket(`${location.origin.replace(/^http/, "ws")}/ws/session/${sessionId}`);
    socket.binaryType = "arraybuffer";
    socket.addEventListener("message", ({ data }) => {
      if (done) return;
      if (typeof data === "string") onMessage(JSON.parse(data) as ServerMessage);
      else player.play(data as ArrayBuffer);
    });
    socket.addEventListener("close", () => finish(END_TEXT.clientLeft, true));

    const capture = new AudioWorkletNode(audio, "capture");
    audio.createMediaStreamSource(mic).connect(capture);
    capture.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      if (ready && !snapshot.paused && socket?.readyState === WebSocket.OPEN) socket.send(toPcm16(data, audio.sampleRate).buffer);
    };
  };
  connect().catch((error: Error) => {
    if (done) return;
    const message = `ผิดพลาด: ${error.message}`;
    // A failure before the call screen opens has to show on the screen the user is on.
    set({ error: message });
    finish(message, true);
  });
}
