import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NewVideo, Video } from "../../../../../packages/contracts/src/index.ts";
import type { VideoEdit } from "@learnlang/api/http";
import { toast } from "@learnlang/ui";
import { isPending } from "../../../../../packages/core/src/index.ts";
import { client, SignedOutError, unwrap } from "../../api.ts";

const LIST = ["videos"];
const one = (id: string) => ["videos", id];

export function useVideos() {
  return useQuery({ queryKey: LIST, queryFn: async () => unwrap(await client.api.videos.get()) });
}

export function useVideo(id: string) {
  return useQuery({ queryKey: one(id), queryFn: async () => unwrap(await client.api.videos({ id }).get()) });
}

const CREATE_PROBLEMS: Record<string, string> = {
  url: "ไม่ใช่ link วิดีโอ YouTube",
  noTimes: "ไม่พบเวลาในข้อความ ให้ copy จาก Show transcript",
  notKorean: "ข้อความไม่ใช่ภาษาเกาหลี เลือกภาษาใน transcript ก่อน copy",
  tooLong: "ยาวเกิน 60 นาที",
};

export function useCreateVideo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewVideo) => {
      const response = await client.api.videos.post(input);
      const problem = response.status === 422 ? CREATE_PROBLEMS[String(response.error?.value)] : undefined;
      if (problem) throw new Error(problem);
      return unwrap(response).id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: LIST }),
  });
}

/** Keyed by video, so its screen can show a translation started from the form. */
export function useTranslate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["translate"],
    // One request per chunk of lines. What is done stays on the server if this stops partway.
    mutationFn: async (id: string) => {
      // The model is often busy for a while, so a few waits are tried before the learner is asked.
      let busy = 0;
      let failed = 0;
      for (;;) {
        const response = await client.api.videos({ id }).translate.post();
        if (response.status === 401) throw new SignedOutError();
        if (response.status === 429) {
          if (++busy > 5) throw new Error("AI ไม่ว่างหรือโควตาเต็ม รอสักครู่แล้วกดแปลต่อ บรรทัดที่แปลแล้วเก็บไว้");
          await new Promise((resolve) => setTimeout(resolve, 30_000));
          continue;
        }
        if (response.error || !response.data) {
          if (++failed > 1) throw new Error("แปลไม่สำเร็จ กดแปลต่อได้ บรรทัดที่แปลแล้วเก็บไว้");
          continue;
        }
        busy = failed = 0;
        const video = response.data as Video;
        queryClient.setQueryData(one(id), video);
        if (video.published || !video.lines.some(isPending)) return video;
      }
    },
    onSuccess: (video) => {
      queryClient.setQueryData(one(video.id), video);
      return queryClient.invalidateQueries({ queryKey: LIST, exact: true });
    },
  });
}

export function useTranslation(id: string) {
  const states = useMutationState({ filters: { mutationKey: ["translate"], predicate: (m) => m.state.variables === id }, select: (m) => m.state });
  const last = states[states.length - 1];
  return { pending: last?.status === "pending", error: last?.status === "error" ? (last.error as Error).message : undefined };
}

export function usePublish(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (edit: VideoEdit) => unwrap(await client.api.videos({ id }).put(edit)) as Video,
    onSuccess: (video) => {
      // Here and not on the screen: the editor of a first publish is gone before its own callback would run.
      toast("บันทึกแล้ว");
      queryClient.setQueryData(one(id), video);
      return queryClient.invalidateQueries({ queryKey: LIST, exact: true });
    },
  });
}
