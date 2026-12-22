import type { EndReason, ServerMessage, Speaker, Turn } from "../../../contracts/src/index.ts";

export type SessionState = {
  status: "connecting" | "live" | "ended";
  nextSeq: number;
  /** Transcript fragments of the turn in progress. */
  pending: Record<Speaker, string>;
  /** True when this connection continues an earlier one. */
  resumed: boolean;
};

export type SessionEvent =
  | { type: "ready" }
  | { type: "transcript"; who: Speaker; text: string }
  | { type: "interrupted"; atMs: number }
  | { type: "turnComplete"; atMs: number }
  | { type: "resumeHandle"; handle: string }
  | { type: "end"; reason: EndReason; atMs: number };

export type Effect =
  | { type: "send"; message: ServerMessage }
  | { type: "startConversation" }
  | { type: "saveTurn"; turn: Turn }
  | { type: "saveResumeHandle"; handle: string }
  | { type: "close"; reason: EndReason; final: boolean };

export function initialState(nextSeq: number, resumed: boolean): SessionState {
  return { status: "connecting", nextSeq, pending: { user: "", ai: "" }, resumed };
}

function flush(state: SessionState, atMs: number): [SessionState, Effect[]] {
  let seq = state.nextSeq;
  const effects: Effect[] = [];
  for (const speaker of ["user", "ai"] as const) {
    const text = state.pending[speaker].trim();
    if (text) effects.push({ type: "saveTurn", turn: { seq: seq++, speaker, text, atMs } });
  }
  return [{ ...state, nextSeq: seq, pending: { user: "", ai: "" } }, effects];
}

export function reduce(state: SessionState, event: SessionEvent): [SessionState, Effect[]] {
  // Once ended, nothing else happens, so a second "end" cannot save or close twice.
  if (state.status === "ended") return [state, []];

  switch (event.type) {
    case "ready": {
      const effects: Effect[] = [{ type: "send", message: { type: "ready" } }];
      if (!state.resumed) effects.push({ type: "startConversation" });
      return [{ ...state, status: "live" }, effects];
    }
    case "transcript":
      return [
        { ...state, pending: { ...state.pending, [event.who]: state.pending[event.who] + event.text } },
        [{ type: "send", message: { type: "transcript", who: event.who, text: event.text } }],
      ];
    case "interrupted":
    case "turnComplete": {
      const [next, saves] = flush(state, event.atMs);
      return [next, [...saves, { type: "send", message: { type: event.type } }]];
    }
    case "resumeHandle":
      return [state, [{ type: "saveResumeHandle", handle: event.handle }]];
    case "end": {
      const [next, saves] = flush(state, event.atMs);
      // A dropped connection may come back; hanging up or running out of time may not.
      const final = event.reason === "hangup" || event.reason === "timeLimit";
      return [
        { ...next, status: "ended" },
        [
          ...saves,
          { type: "send", message: { type: "ended", reason: event.reason } },
          { type: "close", reason: event.reason, final },
        ],
      ];
    }
  }
}
