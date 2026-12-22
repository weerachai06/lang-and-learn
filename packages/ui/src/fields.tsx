import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { control, controlBase, field } from "./classes.ts";

/** A visible label over its input. */
export function TextField({ label, className = "", ...input }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={field}>
      {label}
      <input className={`${control} ${className}`} {...input} />
    </label>
  );
}

// Each height is complete, so no two utilities fight.
const heights = { line: "min-h-touch", short: "min-h-16", medium: "min-h-24", tall: "min-h-32 max-h-[40dvh]" };

/** Grows with what is typed. Without `label`, give it an `aria-label`. */
export function TextArea({ label, size = "line", className = "", ...area }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: ReactNode; size?: keyof typeof heights }) {
  const box = <textarea className={`${controlBase} field-sizing-content ${heights[size]} ${className}`} {...area} />;
  return label ? <label className={field}>{label}{box}</label> : box;
}
