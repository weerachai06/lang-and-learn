import { useEffect, useRef, useState } from "react";

/** Eases a list of numbers towards `target`, which must be a stable reference. */
export function useTween<T extends readonly number[]>(target: T, ms = 180): T {
  const [value, setValue] = useState<T>(target);
  const current = useRef<T>(target);

  useEffect(() => {
    const show = (next: T) => {
      current.current = next;
      setValue(next);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return show(target);
    const from = current.current;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(Math.max((now - start) / ms, 0), 1);
      const eased = t * (2 - t);
      show(from.map((n, i) => n + (target[i]! - n) * eased) as unknown as T);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);

  return value;
}
