import { useQuery } from "@tanstack/react-query";
import { client, unwrap } from "../../api.ts";

export function useHistory() {
  return useQuery({
    queryKey: ["history"],
    queryFn: async () => unwrap(await client.api.sessions.get()),
  });
}

export function useSession(id: string) {
  return useQuery({
    queryKey: ["history", id],
    queryFn: async () => unwrap(await client.api.sessions({ id }).get()),
  });
}
