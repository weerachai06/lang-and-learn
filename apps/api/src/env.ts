import type { SessionDO } from "./do/session-do.ts";

export type Env = {
  DB: D1Database;
  SESSION: DurableObjectNamespace<SessionDO>;
  GEMINI_API_KEY: string;
  VOICE_MODEL: string;
  /** Translates captions. */
  TEXT_MODEL: string;
  /** Signs the sign-in cookies. */
  AUTH_SECRET?: string;
  /** Needed to create an account. */
  SIGNUP_CODE?: string;
  /** Sends the verification and password reset mails. */
  EMAIL?: SendEmail;
  /** Dev only: print mails instead of sending them. */
  MAIL_LOG?: string;
};
