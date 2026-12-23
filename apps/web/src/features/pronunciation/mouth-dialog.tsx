import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Alert, Button, control, field, hint, Sheet, SheetClose, Switch } from "@learnlang/ui";
import { hasLatin, pronounce } from "../../../../../packages/core/src/index.ts";
import { callStore } from "../call/controller.ts";
import { Mirror } from "./mirror.tsx";
import { Mouth, MOUTHS } from "./mouth.tsx";
import { MOUTH_MS } from "../../../../../packages/contracts/src/index.ts";
import { usePreferences } from "../preferences/queries.ts";
import { speak } from "./speech.ts";

const SPEEDS = [
  { ms: MOUTH_MS[0], rate: 0.5, label: "ช้ามาก" },
  { ms: MOUTH_MS[1], rate: 0.75, label: "ช้า" },
  { ms: MOUTH_MS[2], rate: 1, label: "เร็ว" },
];

/** Steps through the lip shapes of one sentence and reads tapped words. The caller pauses the call. */
export function MouthDialog({ text, onClose }: { text: string; onClose: () => void }) {
  const sentence = useRef<HTMLParagraphElement>(null);
  // CMUdict is several MB, so it is fetched only for a sentence that has English in it.
  const english = useQuery({
    queryKey: ["cmudict"],
    queryFn: async () => (await import("cmu-pronouncing-dictionary")).dictionary,
    enabled: hasLatin(text),
    staleTime: Infinity,
    gcTime: Infinity,
    networkMode: "always",
  });
  const words = pronounce(text, (word) => (english.data && Object.hasOwn(english.data, word) ? english.data[word] : undefined));
  const frames = words.flatMap((word) => word.units).flatMap((unit, u) => (unit.shapes ?? []).map((shape) => ({ u, shape })));
  const loading = english.isLoading;

  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Never remembered: the camera only starts when asked, each time.
  const [preferences, savePreferences] = usePreferences();
  const ms = preferences.mouthMs;
  /** A camera that fails hides the mirror here without changing what the learner chose. */
  const [noCamera, setNoCamera] = useState(false);
  const mirror = preferences.mirror && !noCamera;
  const call = useSyncExternalStore(callStore.subscribe, callStore.get);
  const [speechProblem, setSpeechProblem] = useState<string>();
  /** A tapped unit that has no lip shapes: still read aloud, but the mouth rests. */
  const [unknown, setUnknown] = useState<number>();
  const frame = unknown === undefined ? frames[step] : undefined;
  const current = unknown ?? frame?.u;
  const last = frames.length - 1;

  // A long sentence scrolls, so the syllable being shown is kept in view.
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would take for a cleanup.
    sentence.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [current]);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => (step < last ? setStep(step + 1) : setPlaying(false)), ms);
    return () => clearTimeout(timer);
  }, [playing, step, last, ms]);

  const go = (to: number) => {
    setPlaying(false);
    setUnknown(undefined);
    setStep(Math.min(Math.max(to, 0), Math.max(last, 0)));
  };
  let unit = 0;

  return (
    <Sheet title="รูปปาก" onClose={onClose}>
      <p ref={sentence} className="flex max-h-[22dvh] flex-wrap justify-center gap-x-3 gap-y-1 overflow-y-auto">
        {words.map((word, w) => (
          <span key={w} className="flex flex-wrap" lang={word.lang}>
            {word.units.map((item) => {
              const u = unit++;
              const at = frames.findIndex((f) => f.u === u);
              return (
                <button
                  key={u}
                  type="button"
                  className="min-h-11 min-w-11 cursor-pointer rounded-control px-1 text-xl font-semibold aria-[current=true]:bg-primary aria-[current=true]:text-on-primary"
                  aria-current={current === u}
                  onClick={() => {
                    go(at < 0 ? step : at);
                    if (at < 0) setUnknown(u);
                    setSpeechProblem(undefined);
                    // The whole word, so the voice applies the sound changes inside it.
                    speak(word.spoken, word.lang, SPEEDS.find((s) => s.ms === ms)!.rate, setSpeechProblem);
                  }}
                >
                  {item.text}
                </button>
              );
            })}
          </span>
        ))}
      </p>
      <p className={hint}>แตะคำเพื่อฟังทั้งคำ{call.paused && " · พักการคุยอยู่ ปิดหน้าต่างเพื่อคุยต่อ"}</p>
      {speechProblem && <Alert>{speechProblem}</Alert>}
      <div className={`grid justify-center gap-2 ${mirror ? "grid-cols-2" : "grid-cols-[minmax(0,14rem)]"}`}>
        <Mouth shape={frame?.shape ?? "rest"} />
        {mirror && (
          <Mirror
            onUnavailable={() => setNoCamera(true)}
          />
        )}
      </div>
      <p className="min-h-[1.5em] text-center font-semibold">
        {loading ? "กำลังโหลดพจนานุกรม…" : english.isError ? "โหลดพจนานุกรมไม่ได้" : frame ? MOUTHS[frame.shape].label : "ไม่มีข้อมูล"}
      </p>
      <div className="grid grid-cols-[4rem_1fr_4rem] gap-2">
        <Button aria-label="ก่อนหน้า" disabled={step <= 0} onClick={() => go(step - 1)}>◀</Button>
        <Button
          variant="primary"
          disabled={loading || last < 0}
          onClick={() => {
            setUnknown(undefined);
            if (!playing && step >= last) setStep(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "หยุด" : "เล่น"}
        </Button>
        <Button aria-label="ถัดไป" disabled={step >= last} onClick={() => go(step + 1)}>▶</Button>
      </div>
      <div className="flex justify-center">
        <Switch
          label="กระจก"
          checked={mirror}
          onChange={(next) => {
            setNoCamera(false);
            savePreferences({ mirror: next });
          }}
        />
      </div>
      {noCamera && <Alert>เปิดกล้องไม่ได้ ตรวจสิทธิ์การใช้กล้องของ browser</Alert>}
      {mirror && <p className={hint}>ภาพจากกล้องอยู่ในเครื่องเท่านั้น ไม่บันทึกและไม่ส่งออก</p>}
      <label className={field}>
        ความเร็ว
        <select className={control} value={ms} onChange={(e) => savePreferences({ mouthMs: MOUTH_MS.find((value) => value === Number(e.target.value)) })}>
          {SPEEDS.map((s) => (
            <option key={s.ms} value={s.ms}>{s.label}</option>
          ))}
        </select>
      </label>
      <p className={hint}>มองจากด้านหน้าจึงไม่เห็นตำแหน่งลิ้น เช่น ㄹ ㄴ ㄷ หรือ L</p>
      <SheetClose>ปิด</SheetClose>
    </Sheet>
  );
}
