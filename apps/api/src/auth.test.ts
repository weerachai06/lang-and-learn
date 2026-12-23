import { expect, test } from "bun:test";
import { createAuth, learnerOf } from "./auth.ts";

test("without a secret there is no auth, so nobody gets in", async () => {
  const auth = createAuth({ SIGNUP_CODE: "c" }, {} as D1Database, "https://app.example", async () => {});
  expect(auth).toBeNull();
  expect(await learnerOf(auth, new Headers({ cookie: "better-auth.session_token=x" }))).toBeNull();
});
