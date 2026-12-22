import type { ServerMessage, Speaker } from "../../../../../packages/contracts/src/index.ts";

export type Line = { speaker: Speaker; text: string; open: boolean };

/** Folds server messages into chat bubbles. */
export function addMessage(lines: Line[], message: ServerMessage): Line[] {
  switch (message.type) {
    case "history":
      return message.turns.map(({ speaker, text }) => ({ speaker, text, open: false }));
    case "transcript": {
      const index = lines.findLastIndex((l) => l.open && l.speaker === message.who);
      if (index === -1) return [...lines, { speaker: message.who, text: message.text, open: true }];
      return lines.map((l, i) => (i === index ? { ...l, text: l.text + message.text } : l));
    }
    case "interrupted":
    case "turnComplete":
      return lines.map((l) => (l.open ? { ...l, open: false } : l));
    default:
      return lines;
  }
}
