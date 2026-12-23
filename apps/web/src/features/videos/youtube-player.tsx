import { useEffect, useRef, useState, type Ref, useImperativeHandle } from "react";
import { Alert, link } from "@learnlang/ui";

export type PlayerHandle = { seek: (seconds: number) => void; pause: () => void };

type Player = {
  getCurrentTime?: () => number;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
  playVideo?: () => void;
  pauseVideo?: () => void;
  destroy: () => void;
};
type Api = { Player: new (host: HTMLElement, options: object) => Player };
declare global {
  interface Window {
    YT?: Api;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let loading: Promise<Api> | undefined;
/** YouTube's script, fetched the first time a video is opened. */
const loadApi = () =>
  (loading ??= new Promise<Api>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject();
    };
    document.head.append(script);
  }));

/** Full width and at least 200px tall, which YouTube requires, with nothing drawn over it. */
export function YouTubePlayer({ videoId, onTime, ref }: { videoId: string; onTime: (seconds: number) => void; ref: Ref<PlayerHandle> }) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<Player>(undefined);
  const report = useRef(onTime);
  report.current = onTime;
  const [failed, setFailed] = useState(false);

  useImperativeHandle(ref, () => ({
    seek: (seconds) => {
      player.current?.seekTo?.(seconds, true);
      player.current?.playVideo?.();
    },
    pause: () => player.current?.pauseVideo?.(),
  }));

  useEffect(() => {
    let gone = false;
    let timer: ReturnType<typeof setInterval>;
    // The API replaces the element it is given, so it gets one that React does not own.
    const host = box.current!.appendChild(document.createElement("div"));
    loadApi().then(
      (api) => {
        if (gone) return;
        player.current = new api.Player(host, {
          videoId,
          width: "100%",
          height: "100%",
          // Where the page can go full screen itself, the player's button would hide the captions.
          playerVars: { playsinline: 1, origin: location.origin, fs: document.fullscreenEnabled ? 0 : 1 },
          events: { onError: () => setFailed(true) },
        });
        timer = setInterval(() => {
          const seconds = player.current?.getCurrentTime?.();
          if (seconds !== undefined) report.current(seconds);
        }, 250);
      },
      () => setFailed(true),
    );
    return () => {
      gone = true;
      clearInterval(timer);
      player.current?.destroy();
      player.current = undefined;
      box.current?.replaceChildren();
    };
  }, [videoId]);

  return (
    <>
      <div ref={box} className="-mx-4 aspect-video min-h-[200px] shrink-0 bg-card wide:mx-0 wide:max-h-full [&_iframe]:size-full" />
      {failed && (
        <Alert className="text-center text-sm">
          เล่นในแอปไม่ได้ <a className={link} href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer">เปิดใน YouTube</a>
        </Alert>
      )}
    </>
  );
}
