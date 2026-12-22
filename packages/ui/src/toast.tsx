import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

type Toast = { id: number; message: string };

const SHOWN_MS = 4000;
let toasts: Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();
const change = (next: Toast[]) => {
  toasts = next;
  listeners.forEach((listener) => listener());
};

/**
 * A passing confirmation. It goes away by itself, so only say what the screen also shows another way.
 * Errors and progress stay in the page: use `Alert` and `Status`.
 */
export function toast(message: string) {
  change([...toasts.slice(-2), { id: ++nextId, message }]);
}

const dismiss = (id: number) => change(toasts.filter((item) => item.id !== id));

/** What had focus before the toasts did. */
let cameFrom: HTMLElement | null = null;

function ToastItem({ id, message }: Toast) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = () => (timer.current = setTimeout(() => dismiss(id), SHOWN_MS));
  useEffect(() => {
    start();
    return () => clearTimeout(timer.current);
  }, []);

  return (
    // It stays while the learner is on its button.
    <div className="rise flex items-center gap-2 rounded-card border border-control bg-card py-1 pr-1 pl-4 shadow-lg" onFocus={() => clearTimeout(timer.current)} onBlur={start}>
      <p className="flex-1">{message}</p>
      <button type="button" className="min-h-touch w-12 cursor-pointer text-xl" aria-label="ปิดข้อความ" onClick={(e) => {
          const button = e.currentTarget;
          // The button is about to go, and focus would go with it.
          if (document.activeElement === button) {
            const next = [...button.closest(".toaster")!.querySelectorAll("button")].find((other) => other !== button);
            (next ?? cameFrom)?.focus();
          }
          dismiss(id);
        }}
      >×</button>
    </div>
  );
}

/** Mount once. Toasts appear above everything, a full screen video included. */
export function Toaster() {
  const list = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => toasts,
  );
  const region = useRef<HTMLDivElement>(null);
  // While something fills the screen, what is outside it is drawn but cannot be pressed.
  const host = useSyncExternalStore(
    (listener) => {
      document.addEventListener("fullscreenchange", listener);
      return () => document.removeEventListener("fullscreenchange", listener);
    },
    () => document.fullscreenElement ?? document.body,
  );
  const latest = list[list.length - 1];
  const newest = latest?.id;

  useEffect(() => {
    const element = region.current!;
    if (!element.showPopover) return;
    // Shown again for each new toast, so it goes above whatever entered the top layer since.
    if (element.matches(":popover-open") && !element.contains(document.activeElement)) element.hidePopover();
    if (newest !== undefined && !element.matches(":popover-open")) element.showPopover();
  }, [newest, host]);

  return (
    <>
      {/* Present from the start, so screen readers hear what is added to it. */}
      {/* Keyed, so the same message twice is heard twice. */}
      <div role="status" className="sr-only">{latest && <span key={latest.id}>{latest.message}</span>}</div>
      {createPortal(
        <div ref={region} popover="manual" role="region" aria-label="การแจ้งเตือน" className="toaster"
          onFocus={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) cameFrom = e.relatedTarget as HTMLElement | null;
          }}
        >
          {list.map((item) => <ToastItem key={item.id} {...item} />)}
        </div>,
        host,
      )}
    </>
  );
}
