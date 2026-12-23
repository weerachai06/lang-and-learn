import { useState } from "react";
import { Alert, Button, ChoiceGroup, Screen, Section, TextField, TopBar } from "@learnlang/ui";
import { LANGS, LEVELS, SILENCE_MS } from "../../../../packages/contracts/src/index.ts";
import { useMe, useSignOut } from "../features/auth/queries.ts";
import { tabs } from "../features/nav/tabs.tsx";
import { LANG_NAMES, LEVEL_NAMES } from "../features/preferences/names.ts";
import { usePreferences } from "../features/preferences/queries.ts";

export function Profile() {
  const me = useMe();
  const signOut = useSignOut();
  const [preferences, savePreferences] = usePreferences();
  /** What is being typed. Saved when finished, as half a number would be out of range. */
  const [wait, setWait] = useState<string>();

  function saveWait() {
    if (wait === undefined) return;
    const silenceMs = Math.min(Math.max(Math.round(Number(wait)) || SILENCE_MS.default, SILENCE_MS.min), SILENCE_MS.max);
    setWait(undefined);
    if (silenceMs !== preferences.silenceMs) savePreferences({ silenceMs });
  }

  return (
    <Screen nav={tabs}>
      <TopBar title="ฉัน" />
      <div className="grid gap-6 pb-4">
        <Section title="ระดับการฝึก">
          <div className="grid gap-4">
            {LANGS.map((lang) => (
              <ChoiceGroup key={lang} legend={LANG_NAMES[lang]} name={`level-${lang}`} value={preferences.level[lang]} options={LEVELS.map((value) => ({ value, label: LEVEL_NAMES[value] }))} onChange={(value) => savePreferences({ level: { [lang]: value } })} />
            ))}
          </div>
        </Section>
        <Section title="เสียง">
          <TextField label="รอเงียบก่อน AI ตอบ (ms)" type="number" inputMode="numeric" enterKeyHint="done" min={SILENCE_MS.min} max={SILENCE_MS.max} step={100} value={wait ?? preferences.silenceMs} onChange={(e) => setWait(e.target.value)} onBlur={saveWait} />
        </Section>
        <Section title="บัญชี">
          <p className="break-all">{me.data?.email}</p>
          {signOut.isError && <Alert>{signOut.error.message}</Alert>}
          <Button disabled={signOut.isPending} onClick={() => signOut.mutate()}>ออกจากระบบ</Button>
        </Section>
      </div>
    </Screen>
  );
}
