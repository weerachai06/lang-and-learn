import { LANGS, LEVELS, MOUTH_MS, SILENCE_MS, type Preferences } from "../../contracts/src/index.ts";

export const DEFAULT_PREFERENCES: Preferences = {
  lang: "en-US",
  level: { "en-US": "medium", "ko-KR": "medium" },
  silenceMs: SILENCE_MS.default,
  showText: true,
  showWave: true,
  mirror: false,
  mouthMs: 600,
};

/** Reads stored preferences. Anything missing or unexpected falls back to the default. */
export function readPreferences(stored: unknown): Preferences {
  const data = (typeof stored === "object" && stored ? stored : {}) as Record<string, unknown>;
  const level = (typeof data.level === "object" && data.level ? data.level : {}) as Record<string, unknown>;
  const base = DEFAULT_PREFERENCES;
  const oneOf = <T,>(value: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback);
  const flag = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
  const wait = data.silenceMs;
  return {
    lang: oneOf(data.lang, LANGS, base.lang),
    level: {
      "en-US": oneOf(level["en-US"], LEVELS, base.level["en-US"]),
      "ko-KR": oneOf(level["ko-KR"], LEVELS, base.level["ko-KR"]),
    },
    silenceMs: typeof wait === "number" && wait >= SILENCE_MS.min && wait <= SILENCE_MS.max ? wait : base.silenceMs,
    showText: flag(data.showText, base.showText),
    showWave: flag(data.showWave, base.showWave),
    mirror: flag(data.mirror, base.mirror),
    mouthMs: oneOf(data.mouthMs, MOUTH_MS, base.mouthMs),
  };
}
