import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { bubble, button, card } from "./classes.ts";

/**
 * A phone-width column inside the safe areas. `fixed` keeps it to the window so its middle can scroll.
 * `nav` holds the links of the main menu: a tab bar at the bottom, a rail at the left when there is room.
 */
export function Screen({ fixed = false, wide = false, nav, children }: { fixed?: boolean; wide?: boolean; nav?: ReactNode; children: ReactNode }) {
  const column = (
    <main
      className={`mx-auto flex max-w-screen flex-col ${wide ? "wide:max-w-6xl" : ""} pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] ${fixed ? "h-dvh" : "min-h-dvh"} ${nav ? "[--nav-height:calc(3.5rem+env(safe-area-inset-bottom))] wide:[--nav-height:0px]" : ""}`}
    >
      {children}
      {nav && (
        <nav aria-label="เมนูหลัก" className="tabbar sticky bottom-0 -mx-4 mt-auto grid shrink-0 auto-cols-fr grid-flow-col border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] wide:fixed wide:inset-y-0 wide:left-0 wide:m-0 wide:w-[calc(5rem+env(safe-area-inset-left))] wide:auto-rows-min wide:grid-flow-row wide:content-center wide:gap-2 wide:border-t-0 wide:border-r wide:pl-[env(safe-area-inset-left)]">
          {nav}
        </nav>
      )}
    </main>
  );
  // The rail takes its own space, so the column stays centred in what is left. The wrapper is there
  // with or without the menu: taking it away would remount the screen, a playing video included.
  return <div className={nav ? "wide:pl-20" : ""}>{column}</div>;
}

/** The heading takes focus on arrival when `focus` is set, so screen readers follow navigation. */
export function TopBar({ title, focus = false, start, end }: { title: string; focus?: boolean; start?: ReactNode; end?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) heading.current?.focus();
  }, []);
  return (
    <header className="flex min-h-touch items-center justify-between gap-4 pt-[max(.75rem,env(safe-area-inset-top))] pb-3">
      {start}
      <h1 ref={heading} tabIndex={-1} className="text-title font-semibold">{title}</h1>
      {end}
    </header>
  );
}

/** Actions that stay within thumb reach. */
export function Dock({ children }: { children: ReactNode }) {
  // Sits on the tab bar when there is one, otherwise clears the safe area itself.
  return <div className="sticky bottom-(--nav-height,0px) mt-auto grid gap-2 bg-bg pt-3 pb-[max(.75rem,calc(env(safe-area-inset-bottom)-var(--nav-height,0px)))] wide:grid-cols-[minmax(0,var(--container-screen))] wide:justify-center">{children}</div>;
}

export function Button({ variant = "plain", type = "button", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof button }) {
  return <button type={type} className={`${button[variant]} ${className}`} {...props} />;
}

/** A radio drawn as a card. The input stays focusable and covers it, so the whole card is the target. */
export function ChoiceCard({ className = "", style, children, ...input }: InputHTMLAttributes<HTMLInputElement> & { children: ReactNode }) {
  return (
    <label
      style={style}
      className={`${card} relative grid min-h-touch cursor-pointer touch-manipulation transition-[scale,border-color,box-shadow] duration-(--motion-fast) active:scale-98 motion-reduce:active:scale-100 has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-checked:ring-inset has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${className}`}
    >
      <input type="radio" className="absolute inset-0 m-0 cursor-pointer opacity-0" {...input} />
      {children}
    </label>
  );
}

/** A chat bubble. With `onClick` it is a button. `enter` animates it in, for a line that just arrived. */
export function Bubble({ speaker, enter = false, onClick, children }: { speaker: "ai" | "user"; enter?: boolean; onClick?: () => void; children: ReactNode }) {
  // The wrapper stays put when the bubble turns into a button, so the animation does not run again.
  return (
    <div className={`flex shrink-0 flex-col ${enter ? "rise" : ""}`}>
      {onClick ? (
        <button type="button" data-bubble={speaker} className={`${bubble[speaker]} grid cursor-pointer text-left transition-[scale] duration-(--motion-fast) active:scale-97 motion-reduce:active:scale-100`} onClick={onClick}>
          {children}
        </button>
      ) : (
        <p data-bubble={speaker} className={bubble[speaker]}>{children}</p>
      )}
    </div>
  );
}

export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-touch cursor-pointer items-center gap-2">
      {label}
      {/* `switch` is not in React's types yet. The role covers browsers without it. */}
      <input type="checkbox" role="switch" className="switch" {...({ switch: "" } as object)} checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** A modal bottom sheet: mounted means open. `onClose` runs once the exit animation is over. */
export function Sheet({ title, onClose, className = "", children }: { title: string; onClose: () => void; className?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  useEffect(() => dialog.current!.showModal(), []);

  const closed = async () => {
    const exit = dialog.current?.getAnimations().map((animation) => animation.finished) ?? [];
    // The timeout keeps a stuck animation from leaving the sheet, and whatever it paused, hanging.
    await Promise.race([Promise.allSettled(exit), new Promise((done) => setTimeout(done, 500))]);
    onClose();
  };

  return (
    <dialog ref={dialog} className={`sheet ${className}`} aria-labelledby={heading} onClose={closed} {...({ closedby: "any" } as object)}>
      <h1 id={heading} className="text-title font-semibold">{title}</h1>
      {children}
    </dialog>
  );
}

/** Closes the sheet it is in, so the exit animation runs. */
export function SheetClose({ children }: { children: ReactNode }) {
  return (
    <Button variant="primary" onClick={(e) => e.currentTarget.closest("dialog")?.close()}>{children}</Button>
  );
}
