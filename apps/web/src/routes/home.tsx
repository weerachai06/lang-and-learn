import { Link, useNavigate } from "@tanstack/react-router";
import { useState, useSyncExternalStore, type SubmitEvent } from "react";
import { Alert, Button, cardGrid, ChoiceCard, ChoiceGroup, Dock, link, Loading, Screen, SectionNav, TopBar } from "@learnlang/ui";
import { LANGS, type Lang } from "../../../../packages/contracts/src/index.ts";
import { PracticeNav, tabs } from "../features/nav/tabs.tsx";
import { LANG_NAMES, LEVEL_NAMES } from "../features/preferences/names.ts";
import { usePreferences } from "../features/preferences/queries.ts";
import { callStore, startCall } from "../features/call/controller.ts";
import { useCreateSession, useScenarios } from "../features/scenarios/queries.ts";

export function Home({ lang }: { lang: Lang }) {
  const navigate = useNavigate();
  const call = useSyncExternalStore(callStore.subscribe, callStore.get);
  const scenarios = useScenarios(lang);
  const createSession = useCreateSession();
  const [picked, setPicked] = useState<string>();
  const [preferences, savePreferences] = usePreferences();
  const selected = scenarios.data?.find((s) => s.id === picked) ?? scenarios.data?.[0];

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!selected) return;
    startCall(lang, async () => {
      const id = await createSession.mutateAsync({ scenarioId: selected.id, silenceMs: preferences.silenceMs, level: preferences.level[lang] });
      void navigate({ to: "/call/$sessionId", params: { sessionId: id } });
      return id;
    });
  }

  return (
    <Screen wide nav={tabs}>
      <TopBar title="พูด" />
      <SectionNav label="หมวดพูด"><PracticeNav lang={lang} /></SectionNav>

      <form className="flex flex-1 flex-col gap-4" onSubmit={submit}>
        <div className="grid w-full max-w-screen gap-2 self-center">
          <ChoiceGroup legend="ภาษา" name="lang" value={lang} options={LANGS.map((value) => ({ value, label: <span lang={value}>{LANG_NAMES[value]}</span> }))} onChange={(value) => {
            savePreferences({ lang: value });
            void navigate({ to: "/", search: { lang: value }, replace: true });
          }} />
          <p className="text-center text-sm text-muted">
            ระดับ {LEVEL_NAMES[preferences.level[lang]]} · <Link to="/me" className={`${link} inline-flex min-h-11 items-center`}>เปลี่ยน</Link>
          </p>
        </div>

        <fieldset className="min-w-0">
          <legend className="sr-only">สถานการณ์</legend>
          <Loading pending={scenarios.isPending} error={scenarios.error?.message} />
          <div className={`${cardGrid} gap-2`}>
            {scenarios.data?.map((s, i) => (
              <ChoiceCard key={s.id} className="rise content-start" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} name="scenario" checked={selected?.id === s.id} onChange={() => setPicked(s.id)}>
                <strong>{s.title}</strong>
                <small className="text-muted">คุณ: {s.userRole} · AI: {s.aiRole}</small>
              </ChoiceCard>
            ))}
            <Link to="/new" search={{ lang }} className="grid min-h-touch place-content-center rounded-card border-2 border-dashed border-control px-4 py-3 text-primary">+ สร้างสถานการณ์เอง</Link>
          </div>
        </fieldset>

        <Dock>
          {call.error && <Alert>{call.error}</Alert>}
          <Button type="submit" variant="primary" disabled={!selected || call.live}>
            {createSession.isPending ? "กำลังเชื่อมต่อ…" : "เริ่มคุย"}
          </Button>
        </Dock>
      </form>
    </Screen>
  );
}
