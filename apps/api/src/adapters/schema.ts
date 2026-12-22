// Mirrors the tables that migrations/ creates. Migrations are still written and applied by hand with Wrangler.
import { sql } from "drizzle-orm";
import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const authUser = sqliteTable("auth_user", {
  id: text("id").primaryKey(),
  createdAt: text("createdAt").notNull(),
});

export const scenarios = sqliteTable("scenarios", {
  id: text("id").primaryKey(),
  lang: text("lang").$type<"en-US" | "ko-KR">().notNull(),
  category: text("category").notNull(),
  title: text("title").notNull(),
  situation: text("situation").notNull(),
  userRole: text("user_role").notNull(),
  aiRole: text("ai_role").notNull(),
  source: text("source").$type<"builtin" | "custom">().notNull(),
  // Without the default here, an insert that leaves it out would send NULL.
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  learnerId: text("learner_id"),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  scenarioId: text("scenario_id").notNull(),
  startedAt: integer("started_at").notNull(),
  seconds: integer("seconds").notNull(),
  learnerId: text("learner_id"),
});

export const turns = sqliteTable(
  "turns",
  {
    sessionId: text("session_id").notNull(),
    seq: integer("seq").notNull(),
    speaker: text("speaker").$type<"user" | "ai">().notNull(),
    text: text("text").notNull(),
    atMs: integer("at_ms").notNull(),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.seq] })],
);

export const preferences = sqliteTable("preferences", {
  learnerId: text("learner_id").primaryKey(),
  data: text("data").notNull(),
});

export const videos = sqliteTable("videos", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  channel: text("channel").notNull(),
  context: text("context").notNull(),
  published: integer("published", { mode: "boolean" }).notNull(),
  createdAt: integer("created_at").notNull(),
  shareId: text("share_id").notNull(),
});

export const captions = sqliteTable(
  "captions",
  {
    videoId: text("video_id").notNull(),
    seq: integer("seq").notNull(),
    at: integer("at_s").notNull(),
    ko: text("ko").notNull(),
    th: text("th").notNull(),
    unsure: integer("unsure", { mode: "boolean" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.videoId, table.seq] })],
);
