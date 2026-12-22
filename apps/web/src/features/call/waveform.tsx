import { useEffect, useRef } from "react";
import { callStore, currentVoice } from "./controller.ts";

const BARS = 32;

/** Bars that move with the AI's voice. Drawn on a canvas so React never re-renders per frame. */
export function Waveform({ animate, large }: { animate: boolean; large: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const node = canvas.current!;
    const context = node.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const levels = new Uint8Array(BARS * 2);
    let frame = 0;

    const draw = () => {
      const voice = currentVoice();
      const speaking = !callStore.get().paused && (voice?.speaking() ?? false);
      label.current!.textContent = speaking ? "AI กำลังพูด" : "";

      const width = node.clientWidth * devicePixelRatio;
      const height = node.clientHeight * devicePixelRatio;
      if (node.width !== width || node.height !== height) Object.assign(node, { width, height });

      levels.fill(0);
      if (speaking && animate && !reduced.matches) voice!.analyser.getByteFrequencyData(levels);

      context.clearRect(0, 0, width, height);
      context.fillStyle = getComputedStyle(node).color;
      const step = width / BARS;
      for (let i = 0; i < BARS; i++) {
        // Mirrored around the middle, where the voice frequencies are strongest.
        const bin = Math.floor(Math.abs(i - (BARS - 1) / 2));
        const size = Math.max(4 * devicePixelRatio, (levels[bin]! / 255) * height);
        context.fillRect(i * step + step * 0.2, (height - size) / 2, step * 0.6, size);
      }
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  return (
    <div className={`grid justify-items-center gap-1 text-primary ${large ? "flex-1 content-center" : ""}`}>
      <canvas ref={canvas} aria-hidden="true" className={`w-full ${large ? "h-40" : "h-20"}`} />
      <p ref={label} className="min-h-[1.5em] text-sm text-muted" />
    </div>
  );
}
