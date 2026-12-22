import { expect, test } from "bun:test";
import { buildPrompt, normalizeScenario } from "./scenario.ts";

const input = { lang: "ko-KR" as const, title: " 카페 ", situation: "ordering", userRole: "customer", aiRole: "barista" };

test("trims and accepts", () => {
  expect(normalizeScenario(input)?.title).toBe("카페");
});

test("rejects blank and oversized fields", () => {
  expect(normalizeScenario({ ...input, aiRole: "   " })).toBeNull();
  expect(normalizeScenario({ ...input, title: "a".repeat(61) })).toBeNull();
});

test("prompt carries both roles and the language", () => {
  const prompt = buildPrompt(input);
  expect(prompt).toContain("Your role: barista");
  expect(prompt).toContain("The learner's role: customer");
  expect(prompt).toContain("Speak only Korean");
});

test("the level changes how the AI is told to speak", () => {
  expect(buildPrompt(input, "easy")).toContain("beginner");
  expect(buildPrompt(input, "hard")).toContain("advanced");
});
