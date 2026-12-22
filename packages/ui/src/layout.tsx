import { useId, type ReactNode } from "react";
import { ChoiceCard } from "./components.tsx";

/** A titled group on a screen. `action` sits at the end of the title's line. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const heading = useId();
  return (
    <section aria-labelledby={heading} className="grid min-w-0 gap-2">
      <div className="flex min-h-touch items-center justify-between gap-4">
        <h2 id={heading} className="font-semibold text-muted">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Switches between the screens of one group. Give each link `segment`; the current one has aria-current. */
export function SectionNav({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav aria-label={label} className="mb-4 grid w-full max-w-screen auto-cols-fr grid-flow-col gap-1 self-center rounded-card border border-line bg-card p-1">
      {children}
    </nav>
  );
}

/** One choice among a few, side by side. */
export function ChoiceGroup<T extends string>({ legend, name, options, value, onChange }: {
  legend: string;
  name: string;
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="grid min-w-0 auto-cols-fr grid-flow-col gap-2">
      <legend className="mb-2 font-semibold text-muted">{legend}</legend>
      {options.map((option) => (
        <ChoiceCard key={option.value} className="place-content-center text-center" name={name} checked={value === option.value} onChange={() => onChange(option.value)}>
          <span>{option.label}</span>
        </ChoiceCard>
      ))}
    </fieldset>
  );
}
