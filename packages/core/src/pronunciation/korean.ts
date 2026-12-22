// Lip shapes from Hangul spelling. Only the sound rules that change what the lips do are applied:
// nasalisation and tensification keep the same lips, so they are left out.
import type { Shape, Unit } from "./shapes.ts";

/** In Unicode vowel order: ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ */
const VOWELS: Shape[][] = [
  ["open"], ["mid"], ["spread", "open"], ["spread", "mid"], ["half"], ["mid"], ["spread", "half"], ["spread", "mid"],
  ["round"], ["round", "open"], ["round", "mid"], ["round", "mid"], ["spread", "round"],
  ["pucker"], ["pucker", "half"], ["pucker", "mid"], ["pucker", "spread"], ["spread", "pucker"],
  ["flat"], ["flat", "spread"], ["spread"],
];
const [EO, YEO, UI] = [4, 6, 19];

const LABIAL_ONSETS = new Set([6, 7, 8, 17]); // ㅁ ㅂ ㅃ ㅍ
const SILENT_ONSET = 11; // ㅇ
const HIEUT = 18;
const PALATALS = new Set([12, 13, 14]); // ㅈ ㅉ ㅊ

function decompose(syllable: string) {
  const code = syllable.charCodeAt(0) - 0xac00;
  return { onset: Math.floor(code / 588), vowel: Math.floor((code % 588) / 28), coda: code % 28 };
}

/** Whether the lips close for the final consonant, and on which syllable that happens. */
function labialCoda(syllable: string, coda: number, nextOnset: number | undefined): "here" | "next" | undefined {
  const linked = nextOnset === SILENT_ONSET;
  switch (coda) {
    case 16: // ㅁ
    case 17: // ㅂ
    case 26: // ㅍ
    case 10: // ㄻ
    case 14: // ㄿ
      return linked ? "next" : "here";
    case 11: // ㄼ is silent ㅂ, except before a vowel or ㅎ, and in 밟
      if (linked || nextOnset === HIEUT) return "next";
      return syllable === "밟" ? "here" : undefined;
    case 18: // ㅄ keeps ㅂ and passes ㅅ on
      return "here";
    default:
      return undefined;
  }
}

/** One unit per syllable. `word` must be Hangul syllables only. */
export function koreanUnits(word: string): Unit[] {
  const syllables = [...word];
  let carried = false;
  return syllables.map((text, i) => {
    const { onset, vowel, coda } = decompose(text);
    const next = syllables[i + 1];
    const closes = labialCoda(text, coda, next ? decompose(next).onset : undefined);

    let lips = VOWELS[vowel]!;
    if (vowel === YEO && PALATALS.has(onset)) lips = VOWELS[EO]!; // 져 sounds like 저
    if (vowel === UI && onset !== SILENT_ONSET) lips = ["spread"]; // 희 → [히]; bare 의 keeps its glide, also as a particle

    const shapes: Shape[] = [...lips];
    if (carried || LABIAL_ONSETS.has(onset)) shapes.unshift("closed");
    if (closes === "here") shapes.push("closed");
    carried = closes === "next";
    return { text, shapes };
  });
}
