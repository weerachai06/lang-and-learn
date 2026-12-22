import type { NewVideo, Video, VideoList } from "../../../../packages/contracts/src/index.ts";
import { applyTranslation, isPending, nextChunk, readTranscript, translationPrompt, videoId } from "../../../../packages/core/src/index.ts";
import { findShared, findVideo, isOwner, listVideos, saveChunk, saveVideo } from "../adapters/d1-video.ts";
import { ModelError, translate } from "../adapters/gemini-text.ts";
import type { Env } from "../env.ts";
import type { CreateProblem, Refusal, VideoEdit, VideoService } from "../http.ts";

/** Name and channel from YouTube. A failure is not fatal: the owner can type the title when editing. */
async function describe(id: string) {
  try {
    const address = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${address}`, { signal: AbortSignal.timeout(8_000) });
    if (response.ok) {
      const { title, author_name } = (await response.json()) as { title?: string; author_name?: string };
      return { title: title || id, channel: author_name ?? "" };
    }
  } catch {
    // Offline or blocked.
  }
  return { title: id, channel: "" };
}

export function videoService(env: () => Env): VideoService {
  const visible = async (learnerId: string, id: string) => {
    const [video, owner] = await Promise.all([findVideo(env().DB, id), isOwner(env().DB, learnerId)]);
    return { video: video && (video.published || owner) ? video : null, owner };
  };

  return {
    shared: (shareId: string) => findShared(env().DB, shareId),

    async list(learnerId: string): Promise<VideoList> {
      const canEdit = await isOwner(env().DB, learnerId);
      return { canEdit, videos: await listVideos(env().DB, canEdit) };
    },

    async find(learnerId: string, id: string): Promise<Video | null> {
      return (await visible(learnerId, id)).video;
    },

    /** Keeps the Korean first, so a translation that fails can be retried without pasting again. */
    async create(learnerId: string, input: NewVideo): Promise<{ id: string } | { problem: CreateProblem }> {
      if (!(await isOwner(env().DB, learnerId))) return { problem: "forbidden" };
      const id = videoId(input.url);
      if (!id) return { problem: "url" };
      const existing = await findVideo(env().DB, id);
      // Work already done on a video is never replaced by pasting it again.
      if (existing && (existing.published || existing.lines.some((line) => line.th))) return { id };
      const read = readTranscript(input.transcript);
      if ("problem" in read) return read;
      const lines = read.lines.map((line) => ({ ...line, th: "", unsure: false }));
      await saveVideo(env().DB, { id, ...(await describe(id)), shareId: crypto.randomUUID().replaceAll("-", ""), context: input.context.trim(), published: false, lines }, Date.now());
      return { id };
    },

    /** Translates the next lines still waiting; the caller repeats until none are. Each line is asked for once. */
    async translate(learnerId: string, id: string): Promise<Video | Refusal> {
      if (!(await isOwner(env().DB, learnerId))) return "forbidden";
      const video = await findVideo(env().DB, id);
      if (!video) return "missing";
      const chunk = video.published ? null : nextChunk(video.lines);
      if (!chunk) return video;
      const { GEMINI_API_KEY, TEXT_MODEL, DB } = env();
      let reply: unknown;
      try {
        reply = await translate(GEMINI_API_KEY, TEXT_MODEL, translationPrompt(video, video.lines, chunk.from, chunk.to));
      } catch (error) {
        console.error("translate", error instanceof Error ? error.message : "failed");
        return error instanceof ModelError && error.busy ? "busy" : "failed";
      }
      const lines = applyTranslation(video.lines, reply, chunk.from, chunk.to);
      // Lines the reply did not settle stay pending. A reply that settles none counts as a failure.
      if (lines.every(isPending)) return "failed";
      await saveChunk(DB, id, chunk.from, lines);
      return (await findVideo(DB, id)) ?? "missing";
    },

    /** The owner's corrected version, which everyone then sees. */
    async publish(learnerId: string, id: string, edit: VideoEdit): Promise<Video | Refusal> {
      if (!(await isOwner(env().DB, learnerId))) return "forbidden";
      const video = await findVideo(env().DB, id);
      if (!video) return "missing";
      const lines = edit.lines
        .map((line) => ({ at: line.at, ko: line.ko.trim(), th: line.th.trim(), unsure: false }))
        .filter((line) => line.ko || line.th)
        .sort((a, b) => a.at - b.at);
      const saved = { ...video, title: edit.title.trim() || video.title, published: true, lines };
      await saveVideo(env().DB, saved, Date.now());
      return saved;
    },
  };
}
