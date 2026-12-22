import { expect, test } from "bun:test";
import { createApp, LEARNER_HEADER, type Services } from "./http.ts";

test("a preference patch holds only what was sent", async () => {
  const patches: unknown[] = [];
  const app = createApp({ savePreferences: async (_: string, patch: unknown) => (patches.push(patch), {}) } as unknown as Services);
  const send = (body: object) =>
    app.fetch(new Request("http://x/api/preferences", { method: "PATCH", headers: { "content-type": "application/json", [LEARNER_HEADER]: "a" }, body: JSON.stringify(body) }));
  await send({ showWave: false });
  await send({ level: { "en-US": "hard" } });
  expect(patches).toEqual([{ showWave: false }, { level: { "en-US": "hard" } }]);
});
