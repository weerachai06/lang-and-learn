import { expect, test } from "bun:test";
import { DEFAULT_PREFERENCES, readPreferences } from "./preferences.ts";

test("nothing stored gives the defaults", () => {
  expect(readPreferences(null)).toEqual(DEFAULT_PREFERENCES);
});

test("keeps what is valid and drops the rest", () => {
  const read = readPreferences({ lang: "ko-KR", level: { "ko-KR": "easy", "en-US": "nope" }, silenceMs: 5, showWave: false, extra: 1 });
  expect(read).toEqual({ ...DEFAULT_PREFERENCES, lang: "ko-KR", level: { "en-US": "medium", "ko-KR": "easy" }, showWave: false });
});
