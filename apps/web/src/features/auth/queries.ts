import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

export type Me = { id: string; email: string };
export const ME = ["me"];

const PROBLEMS: Record<number, string> = {
  401: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  403: "รหัสสมัครไม่ถูกต้อง",
  422: "อีเมลนี้สมัครแล้ว",
  429: "ลองถี่เกินไป รอสักครู่",
};

async function authFetch(path: string, body?: object): Promise<{ user?: Me } | null> {
  const response = await fetch(`/api/auth/${path}`, body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(PROBLEMS[response.status] ?? `คำขอไม่สำเร็จ (${response.status})`);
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
    mutationFn: async ({ email, password, signupCode }: Credentials) => {
      // With a code this creates the account. The name is required by the library and not shown.
      const result = signupCode === undefined
        ? await authFetch("sign-in/email", { email, password })
        : await authFetch("sign-up/email", { email, password, signupCode, name: email.split("@")[0] });
      return result!.user!;
    },
    onSuccess: (me) => become(queryClient, me),
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => authFetch("sign-out", {}),
    onSuccess: () => become(queryClient, null),
  });
}
