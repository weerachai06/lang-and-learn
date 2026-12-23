import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Button } from "@learnlang/ui";
import type { CaptionLine } from "../../../../../packages/contracts/src/index.ts";
import { YouTubePlayer, type PlayerHandle } from "./youtube-player.tsx";

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * The player with a panel: under it on a phone held upright, beside it on a wide screen.
 * Full screen takes both, since the player's own would leave the captions behind.
 */
export function WatchFrame({ videoId, player, onTime, tools, children }: { videoId: string; player: Ref<PlayerHandle>; onTime: (seconds: number) => void; tools?: ReactNode; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const changed = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);

  async function toggle() {
    if (document.fullscreenElement) return document.exitFullscreen();
    await box.current!.requestFullscreen();
    // Phones turn to landscape where they allow it; elsewhere the learner turns the phone.
    await (screen.orientation as { lock?: (to: string) => Promise<void> }).lock?.("landscape").catch(() => {});
  }

  return (
    // Placed by CSS only: moving the player in the page would start the video again.
    <div ref={box} className="flex min-h-0 flex-1 flex-col wide:grid wide:grid-cols-[3fr_2fr] wide:grid-rows-[auto_minmax(0,1fr)] wide:gap-x-4 [&:fullscreen]:bg-bg [&:fullscreen]:p-2">
      <div className="flex shrink-0 flex-col wide:row-span-2 wide:min-h-0">
        <YouTubePlayer ref={player} videoId={videoId} onTime={onTime} />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 wide:pt-0">
        {tools}
        {document.fullscreenEnabled && <Button className="px-3" onClick={toggle}>{full ? "ออกจากเต็มจอ" : "เต็มจอ"}</Button>}
      </div>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

/** The live captions: they follow the video, and stop following while the learner scrolls. */
export function Captions({ lines, current, player, onPractice }: { lines: CaptionLine[]; current: number; player: React.RefObject<PlayerHandle | null>; onPractice?: (korean: string) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const touched = useRef(0);

  useEffect(() => {
    if (Date.now() - touched.current < 4000) return;
    // Braces matter: newer browsers return a promise here, which React would take for a cleanup.
    list.current?.children[current]?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [current]);
  const hold = () => (touched.current = Date.now());

  return (
    <ol ref={list} onPointerDown={hold} onWheel={hold} onTouchMove={hold} className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2">
      {lines.map((line, i) => (
        <li key={i} aria-current={i === current} className="grid grid-cols-[3.5rem_1fr] gap-2 border-l-3 border-transparent py-1 transition-colors aria-[current=true]:border-primary aria-[current=true]:bg-line/40">
          <button
            type="button"
            className="min-h-11 cursor-pointer self-start text-sm text-primary tabular-nums"
            aria-label={`เล่นจาก ${clock(line.at)}`}
            onClick={() => {
              touched.current = 0;
              player.current?.seek(line.at);
            }}
          >
            {clock(line.at)}
          </button>
          <div className="grid content-center">
            {onPractice ? (
              <button
                type="button"
                lang="ko"
                className="min-h-11 cursor-pointer text-left font-semibold"
                onClick={() => {
                  player.current?.pause();
                  onPractice(line.ko);
                }}
              >
                {line.ko}
              </button>
            ) : (
              <p lang="ko" className="font-semibold">{line.ko}</p>
            )}
            <p>{line.th}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
