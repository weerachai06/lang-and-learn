import { expect, test } from "bun:test";
import { pronounce } from "./pronounce.ts";

const none = () => undefined;
const lips = (text: string) => pronounce(text, none).flatMap((w) => w.units).map((u) => `${u.text}:${u.shapes?.join("+") ?? "?"}`);

test("vowels and labial consonants", () => {
  expect(lips("안녕하세요")).toEqual(["안:open", "녕:spread+half", "하:open", "세:mid", "요:spread+round"]);
  expect(lips("뭐")).toEqual(["뭐:closed+pucker+half"]);
  expect(lips("한국어")).toEqual(["한:open", "국:pucker", "어:half"]);
  expect(lips("좋아요")).toEqual(["좋:round", "아:open", "요:spread+round"]);
});

test("a final labial moves to a following vowel", () => {
  expect(lips("밥을")).toEqual(["밥:closed+open", "을:closed+flat"]);
  expect(lips("밥도")).toEqual(["밥:closed+open+closed", "도:round"]);
});

test("final clusters close the lips only when the labial is heard", () => {
  expect(lips("없어요")).toEqual(["없:half+closed", "어:half", "요:spread+round"]);
  expect(lips("여덟")).toEqual(["여:spread+half", "덟:half"]);
  expect(lips("밟다")).toEqual(["밟:closed+open+closed", "다:open"]);
  expect(lips("삶이")).toEqual(["삶:open", "이:closed+spread"]);
});

test("ㅢ loses its glide after a consonant", () => {
  expect(lips("의사")).toEqual(["의:flat+spread", "사:open"]);
  expect(lips("나의")).toEqual(["나:open", "의:flat+spread"]);
  expect(lips("희망")).toEqual(["희:spread", "망:closed+open"]);
});

test("digits have no data but the rest of the word does", () => {
  expect(lips("3시!")).toEqual(["3:?", "시:spread"]);
});

test("English comes from the dictionary", () => {
  const words: Record<string, string> = { think: "TH IH1 NG K", very: "V EH1 R IY0", "don't": "D OW1 N T" };
  const units = pronounce("Think, very; DON’T zzqx", (w) => words[w]).flatMap((w) => w.units);
  expect(units.map((u) => u.shapes)).toEqual([["tongueTeeth", "spread"], ["lipTeeth", "mid", "pout", "spread"], ["round", "pucker"], null]);
});

test("a voice gets the whole written word in its own language", () => {
  const spoken = pronounce("3시에 만나요 — OK, 5 ?", none).map((w) => [w.spoken, w.lang]);
  expect(spoken).toEqual([["3시에", "ko-KR"], ["만나요", "ko-KR"], ["OK,", "en-US"], ["5", "ko-KR"]]);
  expect(pronounce("Gate 5", none).map((w) => w.lang)).toEqual(["en-US", "en-US"]);
});
