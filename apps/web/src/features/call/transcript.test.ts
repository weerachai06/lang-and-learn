import { expect, test } from "bun:test";
import type { ServerMessage } from "../../../../../packages/contracts/src/index.ts";
import { addMessage, type Line } from "./transcript.ts";

test("joins fragments per speaker until the turn ends", () => {
  const messages: ServerMessage[] = [
    { type: "history", turns: [{ seq: 0, speaker: "ai", text: "Hi", atMs: 1 }] },
    { type: "transcript", who: "user", text: "I am " },
    { type: "transcript", who: "ai", text: "Why" },
    { type: "transcript", who: "user", text: "here" },
    { type: "turnComplete" },
    { type: "transcript", who: "ai", text: "Next" },
  ];
  expect(messages.reduce(addMessage, [] as Line[]).map((l) => l.text)).toEqual(["Hi", "I am here", "Why", "Next"]);
});
