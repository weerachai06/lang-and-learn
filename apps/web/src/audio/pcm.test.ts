import { expect, test } from "bun:test";
import { fromPcm16, toPcm16 } from "./pcm.ts";

test("downsamples 48 kHz to 16 kHz and back to float", () => {
  const pcm = toPcm16(new Float32Array(480).fill(0.5), 48000);
  expect(pcm.length).toBe(160);
  expect(fromPcm16(pcm.buffer)[0]).toBeCloseTo(0.5, 3);
});
