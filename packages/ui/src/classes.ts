// Class lists shared by more than one screen. Each variant is complete, so no two utilities fight.
const buttonBase =
  "min-h-touch rounded-control border cursor-pointer font-semibold touch-manipulation transition-[scale,opacity] duration-(--motion-fast) active:scale-97 motion-reduce:active:scale-100 active:opacity-80 disabled:opacity-50 disabled:cursor-default disabled:active:scale-100";

export const button = {
  plain: `${buttonBase} border-control bg-card`,
  primary: `${buttonBase} w-full border-transparent bg-primary text-on-primary`,
  danger: `${buttonBase} w-full border-transparent bg-danger text-on-primary`,
};

/** A form control without a height, for one that sets its own. */
export const controlBase = "w-full rounded-control border border-control bg-card px-3 py-2.5 user-invalid:border-danger";
export const control = `${controlBase} min-h-touch`;
export const field = "grid gap-1";
/** As many columns as fit, one on a phone. */
export const cardGrid = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] content-start";
export const card = "rounded-card border-2 border-line bg-card px-4 py-3";
export const error = "text-danger";
export const hint = "text-center text-sm text-muted";
/** A link inside `SectionNav`. */
export const segment =
  "grid min-h-11 touch-manipulation place-content-center rounded-control text-muted aria-[current]:bg-primary aria-[current]:font-semibold aria-[current]:text-on-primary";
export const link = "text-primary underline";
/** A square link or button holding one symbol, such as the way back. */
export const iconLink = "grid min-h-touch w-12 place-items-center text-2xl";

const bubbleBase = "max-w-[85%] rounded-card border px-3.5 py-2.5";
export const bubble = {
  ai: `${bubbleBase} self-start border-line bg-card`,
  user: `${bubbleBase} self-end border-transparent bg-primary text-on-primary`,
};
