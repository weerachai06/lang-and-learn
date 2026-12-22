import { expect, test } from "bun:test";
import { applyTranslation, lineAt, nextChunk, readTranscript, videoId } from "./video.ts";

test("finds the id in the usual addresses and nothing else", () => {
  for (const url of ["https://www.youtube.com/watch?v=Kkx6-9AJTY0&t=3s", "https://youtu.be/Kkx6-9AJTY0?si=x", "https://m.youtube.com/shorts/Kkx6-9AJTY0", "https://youtube.com/live/Kkx6-9AJTY0"])
    expect(videoId(url)).toBe("Kkx6-9AJTY0");
  for (const url of ["https://evil.example/watch?v=Kkx6-9AJTY0", "https://youtube.com/watch?v=short", "not a url"]) expect(videoId(url)).toBeNull();
});

const at = (result: ReturnType<typeof readTranscript>) => ("lines" in result ? result.lines : result);

test("reads the panel with its headings and spoken timestamps", () => {
  const pasted = "Chapter 1: 시작\n0:07\n7 seconds\n 안녕하세요 여러분\n1:05\n1 minute, 5 seconds\n오늘은\n조금 달라요";
  expect(at(readTranscript(pasted))).toEqual([{ at: 7, ko: "안녕하세요 여러분" }, { at: 65, ko: "오늘은 조금 달라요" }]);
});

test("reads time and text on one line, and keeps numbers that were said", () => {
  const pasted = "0:077 seconds안녕하세요\n0:09 5분 남았어\n0:12 3 초만요";
  expect(at(readTranscript(pasted))).toEqual([{ at: 7, ko: "안녕하세요" }, { at: 9, ko: "5분 남았어" }, { at: 12, ko: "3 초만요" }]);
});

test("says why it cannot be used", () => {
  expect(at(readTranscript("안녕하세요"))).toEqual({ problem: "noTimes" });
  expect(at(readTranscript("0:01\nHello everyone"))).toEqual({ problem: "notKorean" });
  expect(at(readTranscript("1:00:01\n안녕"))).toEqual({ problem: "tooLong" });
  expect(at(readTranscript("1:00:001 hour안녕"))).toEqual([{ at: 3600, ko: "안녕" }]);
});

const line = (ko: string, th = "", unsure = false) => ({ at: 0, ko, th, unsure });

test("takes a translation only when it shows which line it is for", () => {
  const lines = ["안녕하세요 여러분", "오늘은 특별한 손님을", "제 얼굴 잘 보이세요?", "[음악]", "바로 선생님이에요"].map((ko) => line(ko));
  const reply = {
    lines: [
      { i: 0, ko: "안녕하세요여러", th: "ก", unsure: false },
      { i: 1, ko: "제 얼굴 잘 보이", th: "เลื่อน", unsure: false }, // the next line's translation
      { i: 3, ko: "[음악]", th: "[เพลง]", unsure: false },
      { i: 4, ko: "바", th: "สั้นไป", unsure: false },
    ],
  };
  const done = applyTranslation(lines, reply, 0, 5);
  expect(done.map((l) => l.th)).toEqual(["ก", "", "", "[เพลง]", ""]);
  // Refused and skipped lines are asked for again.
  expect(nextChunk(done)).toEqual({ from: 1, to: 3 });
});

test("a repeated number is refused", () => {
  const reply = { lines: [{ i: 0, ko: "안녕", th: "ก" }, { i: 0, ko: "안녕", th: "ข" }] };
  expect(applyTranslation([line("안녕")], reply, 0, 1)[0]!.th).toBe("");
});

test("translates in chunks and never asks for a done line", () => {
  const lines = Array.from({ length: 200 }, () => line("가"));
  expect(nextChunk(lines)).toEqual({ from: 0, to: 60 });
  lines.fill(line("가", "ก"), 0, 60);
  lines[60] = line("가", "", true);
  expect(nextChunk(lines)).toEqual({ from: 61, to: 121 });
  expect(nextChunk([line("가", "ก")])).toBeNull();
});

test("finds the line being spoken", () => {
  const lines = [{ at: 5 }, { at: 8 }];
  expect([0, 5, 7.9, 100].map((t) => lineAt(lines, t))).toEqual([-1, 0, 0, 1]);
});
