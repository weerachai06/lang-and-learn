import { useId } from "react";
import type { Shape } from "../../../../../packages/core/src/index.ts";
import { useTween } from "./use-tween.ts";

/**
 * [half width, upper lip lift, lower lip drop, upper lip thickness, lower lip thickness,
 *  roundness 0.5-1, teeth on lower lip, tongue between teeth, protrusion]
 */
type Geometry = readonly [number, number, number, number, number, number, number, number, number];

export const MOUTHS: Record<Shape | "rest", { label: string; geometry: Geometry }> = {
  rest: { label: "พักปาก", geometry: [46, 0, 0, 13, 18, 0.55, 0, 0, 0] },
  closed: { label: "เม้มปิดปาก", geometry: [48, 0, 0, 8, 12, 0.5, 0, 0, 0] },
  open: { label: "อ้าปากกว้าง", geometry: [43, 8, 44, 12, 16, 0.85, 0, 0, 0] },
  half: { label: "อ้าปานกลาง ปากไม่ห่อ", geometry: [37, 7, 28, 13, 18, 0.95, 0, 0, 0] },
  mid: { label: "อ้าเล็กน้อย ปากกว้าง", geometry: [50, 6, 17, 11, 16, 0.65, 0, 0, 0] },
  spread: { label: "ฉีกปากออกข้าง", geometry: [62, 7, 9, 9, 12, 0.62, 0, 0, 0] },
  flat: { label: "ปากแบน ฟันเกือบชิด", geometry: [51, 2, 4, 11, 15, 0.5, 0, 0, 0] },
  round: { label: "ห่อปากกลม", geometry: [31, 13, 23, 16, 21, 1, 0, 0, 0.75] },
  pucker: { label: "จู๋ปากเล็ก ยื่นออก", geometry: [24, 5, 7, 20, 25, 1, 0, 0, 1] },
  pout: { label: "ยื่นปากเล็กน้อย", geometry: [34, 9, 12, 18, 23, 0.9, 0, 0, 0.35] },
  lipTeeth: { label: "ฟันบนแตะริมฝีปากล่าง", geometry: [45, 6, 1, 11, 15, 0.55, 1, 0, 0] },
  tongueTeeth: { label: "ปลายลิ้นแตะระหว่างฟัน", geometry: [44, 6, 14, 11, 16, 0.65, 0, 1, 0] },
};

const X = 120;
const Y = 96; // where the lips meet at rest
/** [offset from the middle, width] of the six front teeth and their neighbours. */
const TEETH = [[-36, 10], [-25.5, 11], [-14, 13.5], [0.5, 13.5], [14.5, 11], [26, 10]] as const;

/** A front view of the lower face, drawn from one set of numbers so every part moves together. */
export function Mouth({ shape }: { shape: Shape | "rest" }) {
  const id = useId();
  const [w, lift, drop, upper, lower, round, bite, tongue, pout] = useTween(MOUTHS[shape].geometry);

  const inner = w * 0.86;
  const jaw = Math.max(0, drop - 6); // the chin and lower teeth move, the upper teeth never do
  const [left, right] = [X - w, X + w];
  const [innerLeft, innerRight] = [X - inner, X + inner];
  const bend = inner * round;
  const outer = 0.35 + 0.6 * round;
  const top = Y - lift - upper;
  const peak = Math.min(12, w * 0.34);
  const upperEdge = `C ${X - bend} ${Y - lift * 1.33}, ${X + bend} ${Y - lift * 1.33}, ${innerRight} ${Y}`;
  const lowerEdge = `C ${X - bend} ${Y + drop * 1.33}, ${X + bend} ${Y + drop * 1.33}, ${innerRight} ${Y}`;
  const hole = `M ${innerLeft} ${Y} ${upperEdge} C ${X + bend} ${Y + drop * 1.33}, ${X - bend} ${Y + drop * 1.33}, ${innerLeft} ${Y} Z`;
  const upperLip =
    `M ${left} ${Y} C ${X - w * outer} ${Y - (lift + upper) * 0.75}, ${X - peak - w * 0.22} ${top}, ${X - peak} ${top}` +
    ` Q ${X - peak * 0.4} ${top} ${X} ${top + upper * 0.3} Q ${X + peak * 0.4} ${top} ${X + peak} ${top}` +
    ` C ${X + peak + w * 0.22} ${top}, ${X + w * outer} ${Y - (lift + upper) * 0.75}, ${right} ${Y}` +
    ` L ${innerRight} ${Y} C ${X + bend} ${Y - lift * 1.33}, ${X - bend} ${Y - lift * 1.33}, ${innerLeft} ${Y} Z`;
  const bottom = Y + (drop + lower) * 1.33;
  const lowerLip =
    `M ${left} ${Y} L ${innerLeft} ${Y} ${lowerEdge} L ${right} ${Y}` +
    ` C ${X + w * outer} ${bottom}, ${X - w * outer} ${bottom}, ${left} ${Y} Z`;
  const chin = 168 + jaw * 0.6;

  return (
    <svg className="mouth w-full" viewBox="0 0 240 228" aria-hidden="true">
      <clipPath id={`${id}hole`}>
        <path d={hole} />
      </clipPath>
      <radialGradient id={`${id}shade`}>
        <stop offset="0.45" style={{ stopColor: "var(--mouth-shadow)" }} stopOpacity="0.45" />
        <stop offset="1" style={{ stopColor: "var(--mouth-shadow)" }} stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}upper`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--mouth-upper-top)" }} />
        <stop offset="1" style={{ stopColor: "var(--mouth-upper-bottom)" }} />
      </linearGradient>
      <linearGradient id={`${id}lower`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--mouth-lower-top)" }} />
        <stop offset="0.55" style={{ stopColor: "var(--mouth-lower-middle)" }} />
        <stop offset="1" style={{ stopColor: "var(--mouth-lower-bottom)" }} />
      </linearGradient>

      <path className="skin" d={`M 14 0 C 14 ${110 + jaw * 0.5}, 66 ${chin + 32}, 120 ${chin + 32} C 174 ${chin + 32}, 226 ${110 + jaw * 0.5}, 226 0 Z`} />
      {/* nose and philtrum */}
      <path className="crease" d="M 96 22 Q 96 38 110 36 Q 120 44 130 36 Q 144 38 144 22" />
      <ellipse className="nostril" cx="108" cy="33" rx="6" ry="3" />
      <ellipse className="nostril" cx="132" cy="33" rx="6" ry="3" />
      <path className="crease faint" d={`M 113 46 Q 111 ${(46 + top) / 2} ${X - peak} ${top - 3} M 127 46 Q 129 ${(46 + top) / 2} ${X + peak} ${top - 3}`} />
      {/* chin crease */}
      <path className="crease" d={`M 96 ${chin + 2} Q 120 ${chin - 8} 144 ${chin + 2}`} />
      <ellipse cx={X} cy={Y + (drop - lift) / 2} rx={w + 26} ry={(drop + lift + upper + lower) / 2 + 22} fill={`url(#${id}shade)`} opacity={pout} />

      <path className="hole" d={hole} />
      <g clipPath={`url(#${id}hole)`}>
        <ellipse className="tongue" cx={X} cy={Y + drop + 1} rx={inner * 0.72} ry={drop * 0.42} />
        {TEETH.map(([dx, width]) => (
          <g key={dx} className="tooth">
            <rect x={X + dx} y={Y - 30 - pout * 18} width={width} height="34" rx="3.5" />
            <rect x={X + dx + 1} y={Y + jaw - 1 + pout * 18} width={width - 2} height="26" rx="3" />
          </g>
        ))}
        <ellipse className="tongue" cx={X} cy={Y + 5} rx="21" ry="7" opacity={tongue} />
      </g>

      <path fill={`url(#${id}upper)`} d={upperLip} />
      <path fill={`url(#${id}lower)`} d={lowerLip} />
      <path className="seam" d={hole} />
      <ellipse className="shine" cx={X} cy={Y + drop + lower * 0.55} rx={w * 0.34} ry={lower * 0.16} />
      {/* f, v: the upper teeth rest on top of the lower lip */}
      <g opacity={bite}>
        {TEETH.slice(1, 5).map(([dx, width]) => (
          <rect key={dx} className="tooth" x={X + dx} y={Y - 3} width={width} height="11" rx="3" />
        ))}
      </g>
    </svg>
  );
}
