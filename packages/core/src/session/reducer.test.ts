import { expect, test } from "bun:test";
import { initialState, reduce, type SessionEvent, type SessionState } from "./reducer.ts";

function run(events: SessionEvent[], state: SessionState = initialState(0, false)) {
  const effects = events.flatMap((event) => {
    const [next, out] = reduce(state, event);
    state = next;
    return out;
  });
  const saved = effects.flatMap((e) => (e.type === "saveTurn" ? [e.turn] : []));
  return { state, effects, saved };
}
const say = (who: "user" | "ai", text: string): SessionEvent => ({ type: "transcript", who, text });

test("AI opens a new session but not a resumed one", () => {
  expect(run([{ type: "ready" }]).effects.map((e) => e.type)).toEqual(["send", "startConversation"]);
  expect(run([{ type: "ready" }], initialState(3, true)).effects.map((e) => e.type)).toEqual(["send"]);
});

test("turn complete saves fragments joined, numbered after earlier turns", () => {
  const { saved } = run([say("user", "I am "), say("user", "here"), say("ai", "Why?"), { type: "turnComplete", atMs: 5 }], initialState(4, false));
  expect(saved).toEqual([
    { seq: 4, speaker: "user", text: "I am here", atMs: 5 },
    { seq: 5, speaker: "ai", text: "Why?", atMs: 5 },
  ]);
});

test("an empty turn saves nothing", () => {
  expect(run([{ type: "turnComplete", atMs: 1 }]).saved).toEqual([]);
});

test("interruption keeps the partial reply once", () => {
  const { saved } = run([say("ai", "Please show"), { type: "interrupted", atMs: 2 }, { type: "turnComplete", atMs: 3 }]);
  expect(saved.map((t) => t.text)).toEqual(["Please show"]);
});

test("hang-up mid-turn saves then closes for good, only once", () => {
  const { effects, saved, state } = run([say("user", "bye"), { type: "end", reason: "hangup", atMs: 9 }, { type: "end", reason: "clientLeft", atMs: 10 }]);
  expect(saved).toHaveLength(1);
  expect(effects.filter((e) => e.type === "close")).toEqual([{ type: "close", reason: "hangup", final: true }]);
  expect(state.status).toBe("ended");
});

test("only hang-up and the time limit are final", () => {
  const final = (reason: "timeLimit" | "providerClosed" | "clientLeft" | "replaced") =>
    run([{ type: "end", reason, atMs: 0 }]).effects.flatMap((e) => (e.type === "close" ? [e.final] : []))[0];
  expect([final("timeLimit"), final("providerClosed"), final("clientLeft"), final("replaced")]).toEqual([true, false, false, false]);
});
