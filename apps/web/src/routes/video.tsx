import { Link, useBlocker } from "@tanstack/react-router";
import { useRef, useState, type SubmitEvent } from "react";
import { Alert, Button, CopyButton, Dock, hint, iconLink, Loading, Screen, Status, TextArea, TextField, TopBar } from "@learnlang/ui";
import { VIDEO_LIMITS, type Video } from "../../../../packages/contracts/src/index.ts";
import { isPending, lineAt } from "../../../../packages/core/src/index.ts";
import { tabs } from "../features/nav/tabs.tsx";
import { MouthDialog } from "../features/pronunciation/mouth-dialog.tsx";
import { usePublish, useTranslate, useTranslation, useVideo, useVideos } from "../features/videos/queries.ts";
import { Captions, clock, WatchFrame } from "../features/videos/watch.tsx";
import { type PlayerHandle } from "../features/videos/youtube-player.tsx";

const BACK = <Link to="/videos" className={iconLink} aria-label="กลับไปรายการวิดีโอ">‹</Link>;

export function VideoScreen({ videoId }: { videoId: string }) {
  const video = useVideo(videoId);
  const canEdit = useVideos().data?.canEdit ?? false;
  const translating = useTranslation(videoId);
  const translate = useTranslate();
  const [editing, setEditing] = useState(false);
  const [practice, setPractice] = useState<string>();
  const player = useRef<PlayerHandle>(null);
  const [index, setIndex] = useState(-1);

  const data = video.data;
  const waiting = data && !data.published ? data.lines.filter(isPending).length : 0;
  const translated = !!data && waiting === 0;
  // A draft opens ready to be corrected: that is all there is to do with it.
  const edit = canEdit && translated && (editing || !data!.published);

  return (
    // Without the tabs while editing, so a stray tap does not lose the work.
    <Screen fixed wide nav={edit ? undefined : tabs}>
      <TopBar
        focus
        title={edit ? "แก้คำแปล" : "วิดีโอ"}
        start={BACK}
        end={
          canEdit && data?.published && !editing ? <Button className="px-3" onClick={() => setEditing(true)}>แก้</Button> : <span />
        }
      />
      <Loading pending={video.isPending} error={video.error?.message} />
      {data && (
        <>
          <WatchFrame
            videoId={data.id}
            player={player}
            onTime={(time) => setIndex(lineAt(data.lines, time))}
            tools={data.published && <CopyButton value={`${location.origin}/share/${data.shareId}`} label="คัดลอก link" done="คัดลอก link แล้ว" />}
          >
            {edit ? (
              <Editor video={data} current={index} player={player} onDone={() => setEditing(false)} />
            ) : translated ? (
              <Captions lines={data.lines} current={index} player={player} onPractice={setPractice} />
            ) : (
              <div className="grid gap-3 py-4">
                <Status>
                  {translating.pending ? "กำลังแปล… ถ้า AI ไม่ว่าง แอปจะรอแล้วลองใหม่เอง " : ""}แปลแล้ว {data.lines.length - waiting}/{data.lines.length} บรรทัด
                </Status>
                {translating.error && <Alert>{translating.error}</Alert>}
                {canEdit && <Button variant="primary" disabled={translating.pending} onClick={() => translate.mutate(data.id)}>{waiting < data.lines.length ? "แปลต่อ" : "แปลเป็นไทย"}</Button>}
              </div>
            )}
          </WatchFrame>
          {practice !== undefined && <MouthDialog text={practice} onClose={() => setPractice(undefined)} />}
        </>
      )}
    </Screen>
  );
}

type Parts = { video: Video; current: number; player: React.RefObject<PlayerHandle | null> };

/** Uncontrolled fields: a video has hundreds, and only saving needs their values. */
function Editor({ video, current, player, onDone }: Parts & { onDone: () => void }) {
  const publish = usePublish(video.id);
  const dirty = useRef(false);
  useBlocker({
    shouldBlockFn: () => dirty.current && !confirm("ยังไม่ได้บันทึก ออกจากหน้านี้ไหม"),
    enableBeforeUnload: () => dirty.current,
  });

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "");
    publish.mutate(
      {
        title: read("title"),
        lines: video.lines.map((line, i) => ({
          at: Math.min(Math.max(Math.round(Number(read(`at-${i}`))) || 0, 0), VIDEO_LIMITS.seconds),
          ko: read(`ko-${i}`),
          th: read(`th-${i}`),
        })),
      },
      {
        onSuccess: () => {
          dirty.current = false;
          onDone();
        },
      },
    );
  }

  const unsure = video.lines.filter((line) => line.unsure).length;
  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit} onInput={() => (dirty.current = true)}>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-3">
        <TextField label="ชื่อวิดีโอ" name="title" maxLength={VIDEO_LIMITS.title} defaultValue={video.title} />
        {unsure > 0 && <p className={`${hint} py-2`}>AI ไม่แน่ใจ {unsure} บรรทัด (ขอบแดง)</p>}
        <ol className="grid gap-4 pt-3">
          {video.lines.map((line, i) => (
            <li key={i} className={`grid gap-1 border-l-3 pl-2 [content-visibility:auto] [contain-intrinsic-size:auto_10rem] ${line.unsure ? "border-danger" : i === current ? "border-primary" : "border-transparent"}`}>
              <div className="flex items-center gap-2 text-sm text-muted">
                <Button className="px-3" onClick={() => player.current?.seek(line.at)}>▶ {clock(line.at)}</Button>
                <label className="ml-auto flex items-center gap-1">
                  วินาที
                  <input name={`at-${i}`} type="number" inputMode="numeric" min={0} max={VIDEO_LIMITS.seconds} defaultValue={line.at} className="min-h-touch w-20 rounded-control border border-control bg-card px-2" />
                </label>
              </div>
              <TextArea name={`ko-${i}`} lang="ko" aria-label={`เกาหลี บรรทัด ${i + 1}`} maxLength={VIDEO_LIMITS.text} defaultValue={line.ko} />
              <TextArea name={`th-${i}`} aria-label={`ไทย บรรทัด ${i + 1}`} maxLength={VIDEO_LIMITS.text} defaultValue={line.th} />
            </li>
          ))}
        </ol>
      </div>
      {publish.isError && <Alert>{publish.error.message}</Alert>}
      <Dock>
        <Button type="submit" variant="primary" disabled={publish.isPending}>{video.published ? "บันทึก" : "บันทึกและเผยแพร่"}</Button>
      </Dock>
    </form>
  );
}
