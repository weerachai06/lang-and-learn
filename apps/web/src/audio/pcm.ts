export const INPUT_RATE = 16000;
export const OUTPUT_RATE = 24000;

/** Downsamples by averaging each source window, then converts to 16-bit PCM. */
export function toPcm16(input: Float32Array, fromRate: number, toRate = INPUT_RATE): Int16Array<ArrayBuffer> {
  const ratio = fromRate / toRate;
  const out = new Int16Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.max(start + 1, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j]!;
    const sample = Math.max(-1, Math.min(1, sum / (end - start)));
    out[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
  }
  return out;
}

export function fromPcm16(data: ArrayBuffer): Float32Array<ArrayBuffer> {
  return Float32Array.from(new Int16Array(data, 0, Math.floor(data.byteLength / 2)), (s) => s / 0x8000);
}
