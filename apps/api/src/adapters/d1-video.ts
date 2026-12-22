import { and, asc, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { CaptionLine, SharedVideo, Video, VideoSummary } from "../../../../packages/contracts/src/index.ts";
import { authUser, captions, videos } from "./schema.ts";

const summary = { id: videos.id, title: videos.title, channel: videos.channel, published: videos.published };
const line = { at: captions.at, ko: captions.ko, th: captions.th, unsure: captions.unsure };

/** The owner is the first account. */
export async function isOwner(db: D1Database, learnerId: string): Promise<boolean> {
  const row = await drizzle(db).select({ id: authUser.id }).from(authUser).orderBy(asc(authUser.createdAt), sql`rowid`).limit(1).get();
  return row?.id === learnerId;
}

export function listVideos(db: D1Database, drafts: boolean): Promise<VideoSummary[]> {
  return drizzle(db)
    .select(summary)
    .from(videos)
    .where(drafts ? undefined : eq(videos.published, true))
    .orderBy(desc(videos.createdAt))
    .limit(100);
}

const linesOf = (db: D1Database, id: string) => drizzle(db).select(line).from(captions).where(eq(captions.videoId, id)).orderBy(asc(captions.seq));

export async function findVideo(db: D1Database, id: string): Promise<Video | null> {
  const row = await drizzle(db)
    .select({ ...summary, context: videos.context, shareId: videos.shareId })
    .from(videos)
    .where(eq(videos.id, id))
    .get();
  return row ? { ...row, lines: await linesOf(db, id) } : null;
}

/** What a share link shows: a published video, without the owner's notes. */
export async function findShared(db: D1Database, shareId: string): Promise<SharedVideo | null> {
  const row = await drizzle(db)
    .select({ id: videos.id, title: videos.title, channel: videos.channel })
    .from(videos)
    .where(and(eq(videos.shareId, shareId), eq(videos.published, true)))
    .get();
  return row ? { ...row, lines: await linesOf(db, row.id) } : null;
}

/** Writes the video and replaces all its lines. The share id is set once, when the video is added. */
export async function saveVideo(db: D1Database, video: Video, createdAt: number): Promise<void> {
  const orm = drizzle(db);
  const { id, title, channel, context, published, shareId } = video;
  await orm.batch([
    orm
      .insert(videos)
      .values({ id, title, channel, context, published, shareId, createdAt })
      .onConflictDoUpdate({ target: videos.id, set: { title, channel, context, published } }),
    orm.delete(captions).where(eq(captions.videoId, id)),
    // One JSON parameter, because a video has more lines than a statement takes parameters.
    // The select lists every column of the table in order.
    orm.insert(captions).select(sql`
      SELECT ${id}, key, json_extract(value, '$.at'), json_extract(value, '$.ko'), json_extract(value, '$.th'), json_extract(value, '$.unsure')
      FROM json_each(${JSON.stringify(video.lines)})`),
  ]);
}

/** Fills in translated lines from `from` on. Lines already filled, and a published video, are left alone. */
export async function saveChunk(db: D1Database, id: string, from: number, lines: CaptionLine[]): Promise<void> {
  await drizzle(db).run(sql`
    UPDATE ${captions} SET th = json_extract(chunk.value, '$.th'), unsure = json_extract(chunk.value, '$.unsure')
    FROM json_each(${JSON.stringify(lines)}) AS chunk
    WHERE captions.video_id = ${id} AND captions.seq = chunk.key + ${from} AND captions.th = '' AND captions.unsure = 0
      AND EXISTS (SELECT 1 FROM videos WHERE id = ${id} AND published = 0)`);
}
