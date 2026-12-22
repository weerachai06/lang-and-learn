// Gemini Live wire format. Pure, and the only place that knows Gemini field names.
import type { ProviderEvent, VoiceConfig } from "./voice-provider.ts";

export function setupMessage(model: string, c: VoiceConfig) {
  return JSON.stringify({
    setup: {
      model,
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { languageCode: c.lang } },
      systemInstruction: { parts: [{ text: c.prompt }] },
      realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: c.silenceMs } },
      sessionResumption: c.resumeHandle ? { handle: c.resumeHandle } : {},
      inputAudioTranscription: { mode: "VERBATIM" },
      outputAudioTranscription: {},
    },
  });
}

export const startMessage = JSON.stringify({ realtimeInput: { text: "Start the role-play now with your first line." } });

export function audioMessage(pcm: ArrayBuffer) {
  const bytes = new Uint8Array(pcm);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return JSON.stringify({ realtimeInput: { audio: { data: btoa(binary), mimeType: "audio/pcm;rate=16000" } } });
}

export function parseMessage(raw: string): ProviderEvent[] {
  const msg = JSON.parse(raw);
  const events: ProviderEvent[] = [];
  if (msg.setupComplete) events.push({ type: "ready" });
  const handle = msg.sessionResumptionUpdate?.newHandle;
  if (handle) events.push({ type: "resumeHandle", handle });
  const content = msg.serverContent;
  if (content?.interrupted) events.push({ type: "interrupted" });
  for (const part of content?.modelTurn?.parts ?? []) {
    if (!part.inlineData?.data) continue;
    const data = Uint8Array.from(atob(part.inlineData.data), (c) => c.charCodeAt(0)).buffer;
    events.push({ type: "audio", data });
  }
  if (content?.inputTranscription?.text) {
    events.push({ type: "transcript", who: "user", text: content.inputTranscription.text });
  }
  if (content?.outputTranscription?.text) {
    events.push({ type: "transcript", who: "ai", text: content.outputTranscription.text });
  }
  if (content?.turnComplete) events.push({ type: "turnComplete" });
  return events;
}
