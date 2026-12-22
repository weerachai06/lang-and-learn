import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Preferences, PreferencesPatch } from "../../../../../packages/contracts/src/index.ts";
import { client, unwrap } from "../../api.ts";

const KEY = ["preferences"];

export function usePreferencesQuery(enabled = true) {
  return useQuery({ queryKey: KEY, queryFn: async () => unwrap(await client.api.preferences.get()), staleTime: 60_000, enabled });
}

/** For screens behind the sign-in gate, which has loaded the preferences before they render. */
export function usePreferences() {
  const queryClient = useQueryClient();
  const { data } = usePreferencesQuery();
  const mutation = useMutation({
    mutationFn: async (patch: PreferencesPatch) => unwrap(await client.api.preferences.patch(patch)),
    // One at a time, so the last choice is the one that stays.
    scope: { id: "preferences" },
    onError: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
  const save = (patch: PreferencesPatch) => {
    // Shown at once: a controlled input would jump back while the request runs.
    void queryClient.cancelQueries({ queryKey: KEY });
    queryClient.setQueryData<Preferences>(KEY, (old) => old && { ...old, ...patch, level: { ...old.level, ...patch.level } });
    mutation.mutate(patch);
  };
  return [data!, save] as const;
}
