import { useNavigate } from "@tanstack/react-router";
import { useSyncExternalStore } from "react";
import { Status, Button, Dock, Screen, Switch, TopBar } from "@learnlang/ui";
import { callStore, hangUp, startCall } from "../features/call/controller.ts";
import { Waveform } from "../features/call/waveform.tsx";
import { usePreferences } from "../features/preferences/queries.ts";
import { Transcript } from "../features/call/transcript-view.tsx";

export function Call({ sessionId }: { sessionId: string }) {
  const navigate = useNavigate();
  const call = useSyncExternalStore(callStore.subscribe, callStore.get);
  const [{ showText, showWave }, savePreferences] = usePreferences();
  return (
    <Screen fixed>
      <TopBar focus title="สนทนา" end={<Status className="text-right text-muted">{call.paused ? "พักการคุย" : call.status}</Status>} />
      <Waveform animate={showWave} large={!showText} />
      <div className="flex flex-wrap justify-center gap-6">
        <Switch label="ข้อความ" checked={showText} onChange={(next) => savePreferences({ showText: next })} />
        <Switch label="คลื่นเสียง" checked={showWave} onChange={(next) => savePreferences({ showWave: next })} />
      </div>
      <Transcript lines={call.lines} live={call.live} hidden={!showText} />
      <Dock>
        {call.live ? (
          <Button variant="danger" onClick={hangUp}>วางสาย</Button>
        ) : (
          <>
            {call.canReconnect && (
              <Button variant="primary" onClick={() => startCall(call.lang, () => sessionId)}>แตะเพื่อเชื่อมต่อใหม่</Button>
            )}
            <Button variant="primary" onClick={() => navigate({ to: "/", search: { lang: call.lang } })}>กลับหน้าแรก</Button>
          </>
        )}
      </Dock>
    </Screen>
  );
}
