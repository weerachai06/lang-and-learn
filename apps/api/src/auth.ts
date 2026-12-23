import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { claimUnownedData } from "./adapters/d1.ts";
import type { SendMail } from "./adapters/mail.ts";

export type AuthConfig = { AUTH_SECRET?: string; SIGNUP_CODE?: string };

const DAY = 60 * 60 * 24;
/** How long a link in a mail works. */
const LINK_SECONDS = 60 * 60;

export const authOptions = (config: AuthConfig, db: D1Database, origin: string, send: SendMail) =>
  ({
    database: db,
    secret: config.AUTH_SECRET,
    // Taken from the request, because the LAN address of the dev machine changes.
    baseURL: origin,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      requireEmailVerification: true,
      resetPasswordTokenExpiresIn: LINK_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) =>
        send({ to: user.email, subject: "ตั้งรหัสผ่าน LearnLang ใหม่", text: `กด link นี้เพื่อตั้งรหัสผ่านใหม่ (ใช้ได้ครั้งเดียว ภายใน 1 ชั่วโมง)\n${url}\n\nถ้าไม่ได้ขอ ไม่ต้องทำอะไร` }),
    },
    emailVerification: {
      // Signing in before verifying sends another one.
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: LINK_SECONDS,
      sendVerificationEmail: ({ user, url }) =>
        send({ to: user.email, subject: "ยืนยันอีเมลของ LearnLang", text: `กด link นี้เพื่อยืนยันอีเมล (ภายใน 1 ชั่วโมง)\n${url}\n\nถ้าไม่ได้สมัคร ไม่ต้องทำอะไร` }),
    },
    // Prefixed so that they cannot be mistaken for practice sessions.
    user: { modelName: "auth_user" },
    session: { modelName: "auth_session", expiresIn: 90 * DAY, updateAge: DAY },
    account: { modelName: "auth_account" },
    verification: { modelName: "auth_verification" },
    // On by default only where NODE_ENV says production. It slows password and sign-up code guessing.
    rateLimit: { enabled: true },
    advanced: {
      useSecureCookies: origin.startsWith("https:"),
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
    hooks: {
      // Only people who were given the code may create an account. No code set means nobody may.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        if (!config.SIGNUP_CODE || ctx.body?.signupCode !== config.SIGNUP_CODE) {
          throw new APIError("FORBIDDEN", { message: "Wrong sign-up code" });
        }
      }),
    },
    databaseHooks: {
      user: { create: { after: (user) => claimUnownedData(db, user.id) } },
    },
  }) satisfies BetterAuthOptions;

/** Null without a secret: Better Auth would otherwise fall back to a public default one. */
export function createAuth(config: AuthConfig, db: D1Database, origin: string, send: SendMail) {
  return config.AUTH_SECRET ? betterAuth(authOptions(config, db, origin, send)) : null;
}

/** The signed-in learner's id. Fails closed. */
export async function learnerOf(auth: ReturnType<typeof createAuth>, headers: Headers): Promise<string | null> {
  // Not refreshed here: a renewed cookie would be lost, as this response is not the one sent back.
  const found = await auth?.api.getSession({ headers, query: { disableRefresh: true } });
  return found?.user.id ?? null;
}
