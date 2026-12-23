import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

export type Me = { id: string; email: string };
export const ME = ["me"];

// By the library's code first: one status covers several problems.
const CODES: Record<string, string> = {
  EMAIL_NOT_VERIFIED: "ยังไม่ได้ยืนยันอีเมล ส่งลิงก์ยืนยันไปใหม่แล้ว",
  INVALID_TOKEN: "ลิงก์ใช้ไม่ได้หรือหมดอายุ ขอใหม่อีกครั้ง",
  INVALID_PASSWORD: "รหัสผ่านเดิมไม่ถูกต้อง",
};
const PROBLEMS: Record<number, string> = {
  401: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  403: "รหัสสมัครไม่ถูกต้อง",
  429: "ลองถี่เกินไป รอสักครู่",
};

export const DEAD_LINK = CODES.INVALID_TOKEN!;

async function authFetch(path: string, body?: object): Promise<{ user?: Me } | null> {
  const response = await fetch(`/api/auth/${path}`, body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) {
    const { code } = (await response.json().catch(() => ({}))) as { code?: string };
    throw new Error(CODES[code ?? ""] ?? PROBLEMS[response.status] ?? `คำขอไม่สำเร็จ (${response.status})`);
  }
  return response.json();
}

/** Who is signed in, or null. Asking also renews the sign-in cookie. */
export function useMe() {
  return useQuery({ queryKey: ME, queryFn: async () => (await authFetch("get-session"))?.user ?? null, staleTime: 60_000 });
}

/** Drops everything cached, so the next learner on this device sees none of it. */
function become(queryClient: QueryClient, me: Me | null) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== ME[0] });
  queryClient.setQueryData(ME, me);
}

export type Credentials = { email: string; password: string; signupCode?: string };

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    /** Null after signing up: nobody is signed in until the email is verified. */
    mutationFn: async ({ email, password, signupCode }: Credentials) => {
      // Where the link in a verification mail ends up.
      const callbackURL = "/";
      if (signupCode === undefined) return (await authFetch("sign-in/email", { email, password, callbackURL }))!.user!;
      // The name is required by the library and not shown.
      await authFetch("sign-up/email", { email, password, signupCode, callbackURL, name: email.split("@")[0] });
      return null;
    },
    onSuccess: (me) => {
      if (me) become(queryClient, me);
    },
  });
}

export function useRequestReset() {
  return useMutation({
    mutationFn: (email: string) => authFetch("request-password-reset", { email, redirectTo: "/reset-password" }),
  });
}

/** Ends every sign-in of that learner, so this device forgets its own too. */
export function useResetPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { token: string; newPassword: string }) => authFetch("reset-password", body),
    onSuccess: () => become(queryClient, null),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { currentPassword: string; newPassword: string }) => authFetch("change-password", { ...body, revokeOtherSessions: true }),
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authFetch("sign-out", {}),
    onSuccess: () => become(queryClient, null),
  });
}
