import { useState, type SubmitEvent } from "react";
import { Alert, Button, ChoiceGroup, Screen, Section, Switch, TextField, toast, TopBar } from "@learnlang/ui";
import { LANGS, LEVELS, SILENCE_MS } from "../../../../packages/contracts/src/index.ts";
import { useChangePassword, useMe, useSignOut } from "../features/auth/queries.ts";
import { tabs } from "../features/nav/tabs.tsx";
import { LANG_NAMES, LEVEL_NAMES } from "../features/preferences/names.ts";
import { usePreferences } from "../features/preferences/queries.ts";

function ChangePassword({ email }: { email: string }) {
  const change = useChangePassword();
  const [show, setShow] = useState(false);
  const type = show ? "text" : "password";

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    change.mutate(
      { currentPassword: String(data.get("current-password")), newPassword: String(data.get("new-password")) },
      {
        onSuccess: () => {
          form.reset();
          toast("เปลี่ยนรหัสผ่านแล้ว เครื่องอื่นออกจากระบบแล้ว");
        },
      },
    );
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      {/* Tells password managers whose password this is. */}
      <input type="text" autoComplete="username" value={email} readOnly hidden />
      <TextField label="รหัสผ่านเดิม" name="current-password" type={type} autoComplete="current-password" autoCapitalize="off" spellCheck={false} enterKeyHint="next" required />
      <TextField label="รหัสผ่านใหม่ (8 ตัวขึ้นไป)" name="new-password" type={type} autoComplete="new-password" autoCapitalize="off" spellCheck={false} enterKeyHint="done" minLength={8} required />
      <Switch label="แสดงรหัสผ่าน" checked={show} onChange={setShow} />
      {change.isError && <Alert>{change.error.message}</Alert>}
      <Button type="submit" disabled={change.isPending}>เปลี่ยนรหัสผ่าน</Button>
    </form>
  );
}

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
          {me.data && <ChangePassword email={me.data.email} />}
          {signOut.isError && <Alert>{signOut.error.message}</Alert>}
          <Button disabled={signOut.isPending} onClick={() => signOut.mutate()}>ออกจากระบบ</Button>
        </Section>
      </div>
    </Screen>
  );
}
