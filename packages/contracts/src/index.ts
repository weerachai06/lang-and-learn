// Types and limits shared by web and api. No runtime dependencies.

export const LANGS = ["en-US", "ko-KR"] as const;
export type Lang = (typeof LANGS)[number];

export const LIMITS = { title: 60, situation: 500, role: 100 } as const;
export const SILENCE_MS = { min: 100, max: 3000, default: 800 } as const;
export const SESSION_LIMIT_MS = 14 * 60_000;

export const LEVELS = ["easy", "medium", "hard"] as const;
export type Level = (typeof LEVELS)[number];
/** Time per lip shape on the mouth screen. */
export const MOUTH_MS = [900, 600, 350] as const;

/** What a learner chose about how practice should be. */
export type Preferences = {
  lang: Lang;
  level: Record<Lang, Level>;
  silenceMs: number;
  showText: boolean;
  showWave: boolean;
  mirror: boolean;
  mouthMs: (typeof MOUTH_MS)[number];
};
/** Only what changed. Levels merge per language. */
export type PreferencesPatch = Partial<Omit<Preferences, "level">> & { level?: Partial<Preferences["level"]> };

export type ScenarioInput = { lang: Lang; title: string; situation: string; userRole: string; aiRole: string };
export type Scenario = ScenarioInput & { id: string; category: string; source: "builtin" | "custom" };

export type Speaker = "user" | "ai";
export type Turn = { seq: number; speaker: Speaker; text: string; atMs: number };
export type EndReason = "hangup" | "timeLimit" | "providerClosed" | "clientLeft" | "replaced";

/** Browser to server: audio is a binary frame of 16 kHz PCM16, control is JSON. */
export type ClientMessage = { type: "hangup" };

/** Server to browser: audio is a binary frame of 24 kHz PCM16, the rest is JSON. */
export type ServerMessage =
  | { type: "ready" }
  | { type: "history"; turns: Turn[] }
  | { type: "transcript"; who: Speaker; text: string }
  | { type: "interrupted" }
  | { type: "turnComplete" }
  | { type: "ended"; reason: EndReason };

export type SessionSummary = { id: string; lang: Lang; title: string; startedAt: number; seconds: number };
export type SessionDetail = SessionSummary & { turns: Turn[] };

export const VIDEO_LIMITS = { seconds: 60 * 60, lines: 1800, chars: 80_000, context: 500, title: 200, text: 1000 } as const;

/** One subtitle of a video: when it starts, what was said, and the corrected translation. */
export type CaptionLine = { at: number; ko: string; th: string; unsure: boolean };
/** `id` is the YouTube video id. A draft is visible to the owner only. */
export type VideoSummary = { id: string; title: string; channel: string; published: boolean };
export type Video = VideoSummary & { context: string; shareId: string; lines: CaptionLine[] };
/** What anyone with the share link sees. */
export type SharedVideo = { id: string; title: string; channel: string; lines: CaptionLine[] };
export type VideoList = { canEdit: boolean; videos: VideoSummary[] };
export type NewVideo = { url: string; transcript: string; context: string };
