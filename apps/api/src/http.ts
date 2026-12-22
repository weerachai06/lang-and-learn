// HTTP routes only. Free of Cloudflare types so that web can import the App type.
import { Elysia, t } from "elysia";
import { CloudflareAdapter } from "elysia/adapter/cloudflare-worker";
import { LANGS, LEVELS, LIMITS, MOUTH_MS, SILENCE_MS, VIDEO_LIMITS, type Level, type Preferences, type PreferencesPatch, type Scenario, type ScenarioInput, type SessionDetail, type SessionSummary, type CaptionLine, type NewVideo, type Video, type VideoList, type SharedVideo } from "../../../packages/contracts/src/index.ts";
import { normalizeScenario } from "../../../packages/core/src/index.ts";

/** Set by the Worker after it has checked the sign-in. */
export const LEARNER_HEADER = "x-learner-id";

export type NewSession = { scenarioId: string; silenceMs: number; level: Level };

export type Services = {
  listScenarios(learnerId: string, lang: string): Promise<Scenario[]>;
  createScenario(learnerId: string, input: ScenarioInput): Promise<Scenario>;
  /** Returns the session id, or null when this learner has no such scenario. */
  createSession(learnerId: string, session: NewSession): Promise<string | null>;
  listSessions(learnerId: string): Promise<SessionSummary[]>;
  findSession(learnerId: string, id: string): Promise<SessionDetail | null>;
  getPreferences(learnerId: string): Promise<Preferences>;
  savePreferences(learnerId: string, patch: PreferencesPatch): Promise<Preferences>;
  videos: VideoService;
};

export type Refusal = "forbidden" | "missing" | "busy" | "failed";
export type VideoEdit = { title: string; lines: Pick<CaptionLine, "at" | "ko" | "th">[] };
export type CreateProblem = "forbidden" | "url" | "noTimes" | "notKorean" | "tooLong";

export type VideoService = {
  /** No learner: anyone with the link. */
  shared(shareId: string): Promise<SharedVideo | null>;
  list(learnerId: string): Promise<VideoList>;
  find(learnerId: string, id: string): Promise<Video | null>;
  create(learnerId: string, input: NewVideo): Promise<{ id: string } | { problem: CreateProblem }>;
  translate(learnerId: string, id: string): Promise<Video | Refusal>;
  publish(learnerId: string, id: string, edit: VideoEdit): Promise<Video | Refusal>;
};

const REFUSALS: Record<Refusal, 403 | 404 | 429 | 502> = { forbidden: 403, missing: 404, busy: 429, failed: 502 };

const lang = t.UnionEnum(LANGS);
const text = (maxLength: number) => t.String({ minLength: 1, maxLength });
const level = t.UnionEnum(LEVELS);
const youtubeId = t.Object({ id: t.String({ pattern: "^[A-Za-z0-9_-]{11}$" }) });
// UnionEnum declares its first value as a default, which would fill in whatever a patch leaves out.
const NO_DEFAULT = { default: undefined };
const patchLang = t.UnionEnum(LANGS, NO_DEFAULT);
const patchLevel = t.UnionEnum(LEVELS, NO_DEFAULT);
const silenceMs = t.Integer({ minimum: SILENCE_MS.min, maximum: SILENCE_MS.max });

export function createApp(services: Services) {
  return new Elysia({ adapter: CloudflareAdapter, prefix: "/api" })
    .derive(({ request }) => ({ learner: request.headers.get(LEARNER_HEADER)! }))
    .get("/scenarios", ({ learner, query }) => services.listScenarios(learner, query.lang), { query: t.Object({ lang }) })
    .post(
      "/scenarios",
      async ({ learner, body, status }) => {
        const input = normalizeScenario(body);
        return input ? services.createScenario(learner, input) : status(422, "A field is blank or too long");
      },
      {
        body: t.Object({
          lang,
          title: text(LIMITS.title),
          situation: text(LIMITS.situation),
          userRole: text(LIMITS.role),
          aiRole: text(LIMITS.role),
        }),
      },
    )
    .post(
      "/sessions",
      async ({ learner, body, status }) => {
        const id = await services.createSession(learner, body);
        return id ? { id } : status(404, "Unknown scenario");
      },
      { body: t.Object({ scenarioId: text(100), silenceMs, level }) },
    )
    .get("/sessions", ({ learner }) => services.listSessions(learner))
    .get(
      "/sessions/:id",
      async ({ learner, params, status }) => (await services.findSession(learner, params.id)) ?? status(404, "Unknown session"),
      { params: t.Object({ id: t.String({ pattern: "^[0-9a-f]{64}$" }) }) },
    )
    .get("/preferences", ({ learner }) => services.getPreferences(learner))
    .patch("/preferences", ({ learner, body }) => services.savePreferences(learner, body), {
      body: t.Object({
        lang: t.Optional(patchLang),
        level: t.Optional(t.Object({ "en-US": t.Optional(patchLevel), "ko-KR": t.Optional(patchLevel) })),
        silenceMs: t.Optional(silenceMs),
        showText: t.Optional(t.Boolean()),
        showWave: t.Optional(t.Boolean()),
        mirror: t.Optional(t.Boolean()),
        mouthMs: t.Optional(t.UnionEnum(MOUTH_MS, NO_DEFAULT)),
      }),
    })
    // The one route the Worker lets through without a sign-in.
    .get("/share/:shareId", async ({ params, status }) => (await services.videos.shared(params.shareId)) ?? status(404, "Unknown link"), {
      params: t.Object({ shareId: t.String({ pattern: "^[0-9a-f]{32}$" }) }),
    })
    .get("/videos", ({ learner }) => services.videos.list(learner))
    .get(
      "/videos/:id",
      async ({ learner, params, status }) => (await services.videos.find(learner, params.id)) ?? status(404, "Unknown video"),
      { params: youtubeId },
    )
    .post(
      "/videos",
      async ({ learner, body, status }) => {
        const result = await services.videos.create(learner, body);
        if ("id" in result) return result;
        return status(result.problem === "forbidden" ? 403 : 422, result.problem);
      },
      {
        body: t.Object({
          url: text(500),
          // Room for the timestamps and labels around the words themselves.
          transcript: text(VIDEO_LIMITS.chars * 4),
          context: t.String({ maxLength: VIDEO_LIMITS.context }),
        }),
      },
    )
    .post(
      "/videos/:id/translate",
      async ({ learner, params, status }) => {
        const result = await services.videos.translate(learner, params.id);
        return typeof result === "string" ? status(REFUSALS[result], result) : result;
      },
      { params: youtubeId },
    )
    .put(
      "/videos/:id",
      async ({ learner, params, body, status }) => {
        const result = await services.videos.publish(learner, params.id, body);
        return typeof result === "string" ? status(REFUSALS[result], result) : result;
      },
      {
        params: youtubeId,
        body: t.Object({
          title: t.String({ maxLength: VIDEO_LIMITS.title }),
          lines: t.Array(
            t.Object({
              at: t.Integer({ minimum: 0, maximum: VIDEO_LIMITS.seconds }),
              ko: t.String({ maxLength: VIDEO_LIMITS.text }),
              th: t.String({ maxLength: VIDEO_LIMITS.text }),
            }),
            { minItems: 1, maxItems: VIDEO_LIMITS.lines },
          ),
        }),
      },
    )
    .compile();
}

export type App = ReturnType<typeof createApp>;
