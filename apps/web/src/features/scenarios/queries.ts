import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Lang, Level, ScenarioInput } from "../../../../../packages/contracts/src/index.ts";
import { client, unwrap } from "../../api.ts";

export function useScenarios(lang: Lang) {
  return useQuery({
    queryKey: ["scenarios", lang],
    queryFn: async () => unwrap(await client.api.scenarios.get({ query: { lang } })),
  });
}

export function useCreateScenario() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ScenarioInput) => unwrap(await client.api.scenarios.post(input)),
    onSuccess: (_, input) => queryClient.invalidateQueries({ queryKey: ["scenarios", input.lang] }),
  });
}

export function useCreateSession() {
  return useMutation({
    mutationFn: async (input: { scenarioId: string; silenceMs: number; level: Level }) => unwrap(await client.api.sessions.post(input)).id,
    // Fail at once when offline: a paused request would leave the call waiting with the mic open.
    networkMode: "always",
  });
}
