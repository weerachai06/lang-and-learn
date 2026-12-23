import { treaty } from "@elysiajs/eden";
import type { App } from "@learnlang/api/http";

export const client = treaty<App>(location.origin, { fetch: { credentials: "same-origin" } });

/** The sign-in ran out, or was ended from elsewhere. */
export class SignedOutError extends Error {
  constructor() {
    super("ยังไม่ได้เข้าสู่ระบบ");
  }
}

/** Turns an Eden response into data or a thrown error, as React Query expects. */
export function unwrap<T>(response: { data: T; error: unknown; status: number }): NonNullable<T> {
  if (response.status === 401) throw new SignedOutError();
  if (response.error || response.data == null) throw new Error(`คำขอไม่สำเร็จ (${response.status})`);
  return response.data;
}
