import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { claimUnownedData } from "./adapters/d1.ts";

export type AuthConfig = { AUTH_SECRET?: string; SIGNUP_CODE?: string };

const DAY = 60 * 60 * 24;

export const authOptions = (config: AuthConfig, db: D1Database, origin: string) =>
  ({
    database: db,
    secret: config.AUTH_SECRET,
    // Taken from the request, because the LAN address of the dev machine changes.
    baseURL: origin,
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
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
export function createAuth(config: AuthConfig, db: D1Database, origin: string) {
  return config.AUTH_SECRET ? betterAuth(authOptions(config, db, origin)) : null;
}

/** The signed-in learner's id. Fails closed. */
export async function learnerOf(auth: ReturnType<typeof createAuth>, headers: Headers): Promise<string | null> {
  // Not refreshed here: a renewed cookie would be lost, as this response is not the one sent back.
  const found = await auth?.api.getSession({ headers, query: { disableRefresh: true } });
  return found?.user.id ?? null;
}
