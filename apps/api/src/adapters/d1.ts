import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type { PreferencesPatch, Scenario, SessionDetail, SessionSummary, Turn } from "../../../../packages/contracts/src/index.ts";
import { preferences, scenarios, sessions, turns } from "./schema.ts";

const scenario = {
  id: scenarios.id,
  lang: scenarios.lang,
  category: scenarios.category,
  title: scenarios.title,
  situation: scenarios.situation,
  userRole: scenarios.userRole,
  aiRole: scenarios.aiRole,
  source: scenarios.source,
};

// A learner sees the built-in scenarios and their own, never another learner's.
const visibleTo = (learnerId: string) => or(eq(scenarios.source, "builtin"), eq(scenarios.learnerId, learnerId));

export function listScenarios(db: D1Database, lang: string, learnerId: string): Promise<Scenario[]> {
  return drizzle(db)
    .select(scenario)
    .from(scenarios)
    .where(and(eq(scenarios.lang, lang as Scenario["lang"]), visibleTo(learnerId)))
    .orderBy(asc(scenarios.source), asc(scenarios.createdAt), asc(scenarios.category));
}

export async function findScenario(db: D1Database, id: string, learnerId: string): Promise<Scenario | null> {
  const row = await drizzle(db).select(scenario).from(scenarios).where(and(eq(scenarios.id, id), visibleTo(learnerId))).get();
  return row ?? null;
}

export async function insertScenario(db: D1Database, s: Scenario, learnerId: string): Promise<void> {
  await drizzle(db).insert(scenarios).values({ ...s, learnerId });
}

/** Writes a session and its turns. Safe to repeat: turns already there are left alone. */
export async function saveSession(
  db: D1Database,
  session: { id: string; learnerId: string | null; scenarioId: string; startedAt: number; seconds: number },
  said: Turn[],
): Promise<void> {
  const orm = drizzle(db);
  await orm.batch([
    orm.insert(sessions).values(session).onConflictDoUpdate({ target: sessions.id, set: { seconds: session.seconds } }),
    // One JSON parameter, because a long call has more turns than a statement takes parameters.
    // The select lists every column of the table in order. "WHERE true" lets SQLite parse the ON CONFLICT after it.
    orm
      .insert(turns)
      .select(sql`
        SELECT ${session.id}, json_extract(value, '$.seq'), json_extract(value, '$.speaker'), json_extract(value, '$.text'), json_extract(value, '$.atMs')
        FROM json_each(${JSON.stringify(said)}) WHERE true`)
      .onConflictDoNothing(),
  ]);
}

const summaries = (db: D1Database) =>
  drizzle(db)
    .select({ id: sessions.id, lang: scenarios.lang, title: scenarios.title, startedAt: sessions.startedAt, seconds: sessions.seconds })
    .from(sessions)
    .innerJoin(scenarios, eq(scenarios.id, sessions.scenarioId));

export function listSessions(db: D1Database, learnerId: string): Promise<SessionSummary[]> {
  return summaries(db).where(eq(sessions.learnerId, learnerId)).orderBy(desc(sessions.startedAt)).limit(100);
}

export async function findSession(db: D1Database, id: string, learnerId: string): Promise<SessionDetail | null> {
  const summary = await summaries(db).where(and(eq(sessions.id, id), eq(sessions.learnerId, learnerId))).get();
  if (!summary) return null;
  const said = await drizzle(db)
    .select({ seq: turns.seq, speaker: turns.speaker, text: turns.text, atMs: turns.atMs })
    .from(turns)
    .where(eq(turns.sessionId, id))
    .orderBy(asc(turns.seq));
  return { ...summary, turns: said };
}

export async function findPreferences(db: D1Database, learnerId: string): Promise<unknown> {
  const row = await drizzle(db).select({ data: preferences.data }).from(preferences).where(eq(preferences.learnerId, learnerId)).get();
  return row ? JSON.parse(row.data) : null;
}

/** Merged in the database, so two quick changes or two devices do not undo each other. */
export async function savePreferences(db: D1Database, learnerId: string, patch: PreferencesPatch): Promise<void> {
  const json = JSON.stringify(patch);
  await drizzle(db)
    .insert(preferences)
    .values({ learnerId, data: sql`json_patch('{}', ${json})` })
    .onConflictDoUpdate({ target: preferences.learnerId, set: { data: sql`json_patch(${preferences.data}, ${json})` } });
}

/** Data from before sign-in goes to the first learner, and to nobody after that. */
export async function claimUnownedData(db: D1Database, learnerId: string): Promise<void> {
  const orm = drizzle(db);
  const first = sql`(SELECT count(*) FROM auth_user) = 1`;
  await orm.batch([
    orm.update(scenarios).set({ learnerId }).where(and(isNull(scenarios.learnerId), eq(scenarios.source, "custom"), first)),
    orm.update(sessions).set({ learnerId }).where(and(isNull(sessions.learnerId), first)),
  ]);
}
