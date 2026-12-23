import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert, button, Button, cardGrid, Dock, error, hint, iconLink, Loading, Screen, Section, Status, TextArea, TextField, TopBar } from "@learnlang/ui";
import { VIDEO_LIMITS, type VideoSummary } from "../../../../packages/contracts/src/index.ts";
import { readTranscript } from "../../../../packages/core/src/index.ts";
import { clock } from "../features/videos/watch.tsx";
import { tabs } from "../features/nav/tabs.tsx";
import { useCreateVideo, useTranslate, useVideos } from "../features/videos/queries.ts";

export function Videos() {
  const videos = useVideos();
  const list = videos.data?.videos ?? [];
  const drafts = list.filter((video) => !video.published);
  const published = list.filter((video) => video.published);
  return (
    <Screen wide nav={tabs}>
      <TopBar focus title="ดู" />
      <Loading pending={videos.isPending} error={videos.error?.message} />
      {videos.data && list.length === 0 && <p>ยังไม่มีวิดีโอ</p>}
      <div className="grid gap-4 pb-4">
        {drafts.length > 0 && <Section title="ฉบับร่าง"><VideoList videos={drafts} /></Section>}
        {published.length > 0 && <Section title="วิดีโอ"><VideoList videos={published} /></Section>}
      </div>
      {videos.data?.canEdit && (
        <Dock>
          <Link to="/videos/new" className={`${button.primary} grid place-content-center`}>+ เพิ่มวิดีโอ</Link>
        </Dock>
      )}
    </Screen>
  );
}

function VideoList({ videos }: { videos: VideoSummary[] }) {
  return (
    <ul className={`${cardGrid} gap-4`}>
      {videos.map((video) => (
        <li key={video.id} className="rise">
          <Link to="/videos/$videoId" params={{ videoId: video.id }} className="grid gap-2 transition-[scale] duration-(--motion-fast) active:scale-98 motion-reduce:active:scale-100">
            <img src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`} alt="" loading="lazy" width={320} height={180} className="aspect-video h-auto w-full rounded-card border border-line object-cover" />
            <span className="grid">
              <strong className="line-clamp-2">{video.title}</strong>
              <small className="text-muted">{video.channel}</small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const PREVIEW = {
  noTimes: "ไม่พบเวลาในข้อความ ให้ copy จาก Show transcript",
  notKorean: "ข้อความไม่ใช่ภาษาเกาหลี เลือกภาษาใน transcript ก่อน copy",
  tooLong: "ยาวเกิน 60 นาที",
};

export function NewVideo() {
  const navigate = useNavigate();
  const create = useCreateVideo();
  const translate = useTranslate();
  const [transcript, setTranscript] = useState("");
  const read = transcript.trim() ? readTranscript(transcript) : undefined;
  const lines = read && "lines" in read ? read.lines : undefined;

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    create.mutate(
      { url: String(data.get("url")), transcript, context: String(data.get("context")) },
      {
        onSuccess: (id) => {
          translate.mutate(id);
          void navigate({ to: "/videos/$videoId", params: { videoId: id } });
        },
      },
    );
  }

  return (
    <Screen nav={tabs}>
      <TopBar title="เพิ่มวิดีโอ" start={<Link to="/videos" className={iconLink} aria-label="กลับ">‹</Link>} end={<span />} />
      <form className="flex flex-1 flex-col gap-4" onSubmit={submit}>
        <TextField label="link YouTube" name="url" type="url" inputMode="url" autoComplete="off" enterKeyHint="next" required />
        <TextArea label="transcript ภาษาเกาหลี" required value={transcript} onChange={(e) => setTranscript(e.target.value)} placeholder={"0:07\n안녕하세요 여러분"} size="tall" />
        <Status className={read && !lines ? error : hint}>
          {lines ? `พบ ${lines.length} บรรทัด ถึง ${clock(lines[lines.length - 1]!.at)}` : read && "problem" in read ? PREVIEW[read.problem] : "ใน YouTube: เปิดคำอธิบายใต้คลิป → Show transcript → เลือกภาษาเกาหลี → copy"}
        </Status>
        <TextArea label="บริบท (ไม่บังคับ)" name="context" maxLength={VIDEO_LIMITS.context} placeholder="เช่น รายการวาไรตี้ คนพูดเป็นเพื่อนสนิท ใช้ภาษากันเอง" size="short" />
        {create.isError && <Alert>{create.error.message}</Alert>}
        <Dock>
          <Button type="submit" variant="primary" disabled={!lines || create.isPending}>แปลเป็นไทย</Button>
        </Dock>
      </form>
    </Screen>
  );
}
