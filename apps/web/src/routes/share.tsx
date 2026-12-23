import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Loading, Screen, TopBar } from "@learnlang/ui";
import { client, unwrap } from "../api.ts";
import { lineAt } from "../../../../packages/core/src/index.ts";
import { Captions, WatchFrame } from "../features/videos/watch.tsx";
import type { PlayerHandle } from "../features/videos/youtube-player.tsx";

/** Public: nothing here may ask who is looking. */
export function Share({ shareId }: { shareId: string }) {
  const video = useQuery({ queryKey: ["share", shareId], retry: false, queryFn: async () => unwrap(await client.api.share({ shareId }).get()) });
  const player = useRef<PlayerHandle>(null);
  const [index, setIndex] = useState(-1);
  const data = video.data;

  return (
    <Screen fixed wide>
      <TopBar title={data?.title ?? "LearnLang"} />
      <Loading pending={video.isPending} error={video.isError ? "เปิด link นี้ไม่ได้ อาจพิมพ์ผิด หรือไม่มีวิดีโอนี้แล้ว" : undefined} />
      {data && (
        <WatchFrame videoId={data.id} player={player} onTime={(time) => setIndex(lineAt(data.lines, time))}>
          <Captions lines={data.lines} current={index} player={player} />
        </WatchFrame>
      )}
    </Screen>
  );
}
