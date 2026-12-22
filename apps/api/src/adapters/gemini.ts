import { audioMessage, parseMessage, setupMessage, startMessage } from "./gemini-protocol.ts";
import type { VoiceProvider } from "./voice-provider.ts";

const URL_BASE =
  "https://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent";

export function geminiProvider(apiKey: string, model: string): VoiceProvider {
  return {
    async connect(config, onEvent) {
      const response = await fetch(`${URL_BASE}?key=${encodeURIComponent(apiKey)}`, {
        headers: { Upgrade: "websocket" },
      });
      const socket = response.webSocket;
      if (!socket) throw new Error(`Gemini refused the connection: ${response.status}`);
      socket.binaryType = "arraybuffer";
      socket.accept();

      const decoder = new TextDecoder();
      socket.addEventListener("message", ({ data }) => {
        parseMessage(typeof data === "string" ? data : decoder.decode(data as ArrayBuffer)).forEach(onEvent);
      });
      socket.addEventListener("close", (e) => onEvent({ type: "closed", code: e.code, reason: e.reason }));
      socket.send(setupMessage(model, config));

      return {
        sendAudio: (pcm) => socket.send(audioMessage(pcm)),
        startConversation: () => socket.send(startMessage),
        close: () => socket.close(1000),
      };
    },
  };
}
