// Lip shapes from ARPAbet, the notation used by CMUdict.
import type { Shape, Unit } from "./shapes.ts";

/** Sounds missing here (t d n l s z k g ng h) are made behind the lips. */
const PHONES: Record<string, Shape[]> = {
  P: ["closed"], B: ["closed"], M: ["closed"],
  F: ["lipTeeth"], V: ["lipTeeth"],
  TH: ["tongueTeeth"], DH: ["tongueTeeth"],
  W: ["pucker"], Y: ["spread"], R: ["pout"],
  SH: ["pout"], ZH: ["pout"], CH: ["pout"], JH: ["pout"],
  AA: ["open"], AE: ["open"], AH: ["half"], AO: ["round"], AW: ["open", "pucker"], AY: ["open", "spread"],
  EH: ["mid"], ER: ["pout"], EY: ["mid", "spread"], IH: ["spread"], IY: ["spread"],
  OW: ["round", "pucker"], OY: ["round", "spread"], UH: ["pucker"], UW: ["pucker"],
};

/** Returns the ARPAbet spelling of a lowercase word, or undefined when it is unknown. */
export type Lookup = (word: string) => string | undefined;

export function englishUnit(word: string, lookup: Lookup): Unit {
  const arpabet = lookup(word.toLowerCase().replaceAll("’", "'"));
  if (!arpabet) return { text: word, shapes: null };
  const shapes = arpabet
    .split(" ")
    .flatMap((phone) => PHONES[phone.replace(/\d/, "")] ?? [])
    .filter((shape, i, all) => shape !== all[i - 1]);
  return { text: word, shapes };
}
