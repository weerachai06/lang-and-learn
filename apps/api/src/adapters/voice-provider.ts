import type { Lang, Speaker } from "../../../../packages/contracts/src/index.ts";

export type VoiceConfig = { prompt: string; lang: Lang; silenceMs: number; resumeHandle?: string };

export type ProviderEvent =
  | { type: "ready" }
  | { type: "audio"; data: ArrayBuffer }
  | { type: "transcript"; who: Speaker; text: string }
  | { type: "interrupted" }
  | { type: "turnComplete" }
  | { type: "resumeHandle"; handle: string }
  | { type: "closed"; code: number; reason: string };

export type VoiceConnection = {
  sendAudio(pcm16k: ArrayBuffer): void;
  /** Asks the model to say the first line. */
  startConversation(): void;
  close(): void;
};

/** The single seam for swapping the voice model. */
export type VoiceProvider = {
  connect(config: VoiceConfig, onEvent: (event: ProviderEvent) => void): Promise<VoiceConnection>;
};
