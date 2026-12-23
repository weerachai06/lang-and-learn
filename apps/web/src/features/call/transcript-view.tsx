import { Bubble } from "@learnlang/ui";
import { useEffect, useRef, useState } from "react";
import { MouthDialog } from "../pronunciation/mouth-dialog.tsx";
import { stopSpeech } from "../pronunciation/speech.ts";
import { pauseCall } from "./controller.ts";
import type { Line } from "./transcript.ts";

/** Chat bubbles. A finished AI sentence opens its lip shapes, pausing the call if one is running. */
export function Transcript({ lines, live = false, hidden = false }: { lines: Line[]; live?: boolean; hidden?: boolean }) {
  const log = useRef<HTMLDivElement>(null);
  /** The sentence whose lip shapes are open, copied at the tap so it cannot change underneath. */
  const [practice, setPractice] = useState<string>();
  const practising = practice !== undefined;

  useEffect(() => {
    if (!practising) return;
    pauseCall(true);
    return () => {
      stopSpeech(); // before the mic opens again, so it does not hear the tail
      pauseCall(false);
    };
  }, [practising]);
  // A running call follows the newest line; a past one is read from the top.
  useEffect(() => {
    if (live && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [live, lines, hidden]);

  return (
    <>
      <div ref={log} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain py-2" role="log" aria-label="บทสนทนา" tabIndex={0} hidden={hidden}>
        {lines.map((line, i) => {
          const tappable = line.speaker === "ai" && (!line.open || !live);
          return (
            <Bubble key={i} speaker={line.speaker} enter={live && i === lines.length - 1} onClick={tappable ? () => setPractice(line.text) : undefined}>
              {line.text}
              {tappable && <small className="text-muted underline">แตะดูรูปปาก</small>}
            </Bubble>
          );
        })}
      </div>
      {practice !== undefined && <MouthDialog text={practice} onClose={() => setPractice(undefined)} />}
    </>
  );
}
