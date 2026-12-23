import { Link, useRouterState } from "@tanstack/react-router";
import { segment } from "@learnlang/ui";
import type { Lang } from "../../../../../packages/contracts/src/index.ts";

/** The three groups of the app, with the addresses that belong to each. */
const TABS = [
  { to: "/", label: "พูด", owns: /^\/($|new|history)/, icon: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4" },
  { to: "/videos", label: "ดู", owns: /^\/videos/, icon: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm6 3v6l5-3z" },
  { to: "/me", label: "ฉัน", owns: /^\/me/, icon: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM5 20c0-4 3-6 7-6s7 2 7 6" },
] as const;

function Tabs() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return TABS.map(({ to, label, owns, icon }) => (
    <Link
      key={to}
      to={to}
      aria-current={owns.test(pathname) ? "true" : undefined}
      // The current tab is heavier as well as brighter, so colour is not the only sign.
      className="group grid min-h-14 touch-manipulation place-content-center justify-items-center gap-0.5 text-xs text-muted transition-[scale] duration-(--motion-fast) active:scale-95 aria-[current]:font-semibold aria-[current]:text-fg motion-reduce:active:scale-100"
    >
      <span className="grid h-7 w-14 place-items-center rounded-full group-aria-[current]:bg-line">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="w-6 fill-none stroke-current stroke-[1.75] [stroke-linecap:round] [stroke-linejoin:round] group-aria-[current]:stroke-[2.5]">
          <path d={icon} />
        </svg>
      </span>
      {label}
    </Link>
  ));
}

export const tabs = <Tabs />;

/** The screens of the speaking group. */
export function PracticeNav({ lang }: { lang: Lang }) {
  return (
    <>
      <Link to="/" search={{ lang }} activeOptions={{ exact: true, includeSearch: false }} className={segment}>สถานการณ์</Link>
      <Link to="/history" search={{ lang }} activeOptions={{ includeSearch: false }} className={segment}>ประวัติ</Link>
    </>
  );
}
