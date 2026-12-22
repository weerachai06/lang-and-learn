import { englishUnit, type Lookup } from "./english.ts";
import { koreanUnits } from "./korean.ts";
import type { Unit } from "./shapes.ts";

const TOKENS = /[가-힣]+|[A-Za-z]+(?:['’][A-Za-z]+)*|\d+/g;

export const hasLatin = (text: string) => /[A-Za-z]/.test(text);

/** A written word: what a voice should read, and the pieces that can be highlighted in it. */
export type Word = { spoken: string; lang: "ko-KR" | "en-US"; units: Unit[] };

function units(token: string, lookup: Lookup): Unit[] {
  if (/^[가-힣]/.test(token)) return koreanUnits(token);
  if (hasLatin(token)) return [englishUnit(token, lookup)];
  return [{ text: token, shapes: null }]; // digits: the reading depends on context
}

/** The script of each word picks the rules and the voice, not the call's language. */
export function pronounce(text: string, lookup: Lookup): Word[] {
  const korean = /[가-힣]/.test(text);
  return text.split(/\s+/).flatMap((spoken) => {
    const tokens = spoken.match(TOKENS);
    if (!tokens) return [];
    // A word of digits only is read in the sentence's language.
    const lang = /[가-힣]/.test(spoken) || (!hasLatin(spoken) && korean) ? "ko-KR" : "en-US";
    return [{ spoken, lang, units: tokens.flatMap((token) => units(token, lookup)) } satisfies Word];
  });
}
