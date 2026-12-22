/** Lip shapes as seen from the front. The tongue is mostly invisible, so it is not modelled. */
export type Shape =
  | "closed" // m b p
  | "open" // ㅏ
  | "half" // ㅓ, unrounded
  | "mid" // ㅔ ㅐ
  | "spread" // ㅣ
  | "flat" // ㅡ
  | "round" // ㅗ
  | "pucker" // ㅜ, w
  | "pout" // sh ch r
  | "lipTeeth" // f v
  | "tongueTeeth"; // th

/** One highlightable piece: a Korean syllable or an English word. `null` means no data. */
export type Unit = { text: string; shapes: Shape[] | null };
