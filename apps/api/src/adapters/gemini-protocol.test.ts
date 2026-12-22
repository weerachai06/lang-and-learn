import { expect, test } from "bun:test";
import { audioMessage, parseMessage, setupMessage } from "./gemini-protocol.ts";

test("setup asks for resumption and uses the scenario language", () => {
  const config = { prompt: "p", lang: "ko-KR" as const, silenceMs: 900 };
  const { setup } = JSON.parse(setupMessage("m", config));
  expect(setup.sessionResumption).toEqual({});
  expect(setup.generationConfig.speechConfig.languageCode).toBe("ko-KR");
  expect(JSON.parse(setupMessage("m", { ...config, resumeHandle: "h" })).setup.sessionResumption).toEqual({ handle: "h" });
});

test("audio survives the round trip and interruption comes first", () => {
  const pcm = new Int16Array([1, -2, 300]).buffer;
  const { data } = JSON.parse(audioMessage(pcm)).realtimeInput.audio;
  const events = parseMessage(JSON.stringify({ serverContent: { interrupted: true, modelTurn: { parts: [{ inlineData: { data } }] } } }));
  expect(events.map((e) => e.type)).toEqual(["interrupted", "audio"]);
  expect(new Int16Array((events[1] as { data: ArrayBuffer }).data)).toEqual(new Int16Array([1, -2, 300]));
});
