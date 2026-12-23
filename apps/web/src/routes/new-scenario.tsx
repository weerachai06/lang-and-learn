import { Link, useNavigate } from "@tanstack/react-router";
import type { SubmitEvent } from "react";
import { Alert, Button, Dock, iconLink, Screen, TextArea, TextField, TopBar } from "@learnlang/ui";
import { LIMITS, type Lang } from "../../../../packages/contracts/src/index.ts";
import { tabs } from "../features/nav/tabs.tsx";
import { LANG_NAMES } from "../features/preferences/names.ts";
import { useCreateScenario } from "../features/scenarios/queries.ts";

export function NewScenario({ lang }: { lang: Lang }) {
  const navigate = useNavigate();
  const create = useCreateScenario();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "");
    create.mutate(
      { lang, title: read("title"), situation: read("situation"), userRole: read("userRole"), aiRole: read("aiRole") },
      { onSuccess: () => navigate({ to: "/", search: { lang } }) },
    );
  }

  // Attributes are camelCase in React; limits match the server schema.
  const input = { required: true, autoComplete: "off", pattern: ".*\\S.*" } as const;
  return (
    <Screen nav={tabs}>
      <TopBar focus title="สร้างสถานการณ์" start={<Link to="/" search={{ lang }} className={iconLink} aria-label="กลับ">‹</Link>} end={<span />} />
      <p className="pb-4 text-muted">ภาษา: {LANG_NAMES[lang]}</p>
      <form className="flex flex-1 flex-col gap-6" onSubmit={submit}>
        <TextField label="ชื่อ" name="title" maxLength={LIMITS.title} enterKeyHint="next" {...input} />
        <TextArea label="สถานการณ์" name="situation" maxLength={LIMITS.situation} required size="medium" />
        <TextField label="บทของเรา" name="userRole" maxLength={LIMITS.role} enterKeyHint="next" {...input} />
        <TextField label="บทของ AI" name="aiRole" maxLength={LIMITS.role} enterKeyHint="done" {...input} />
        {create.isError && <Alert>{create.error.message}</Alert>}
        <Dock><Button type="submit" variant="primary" disabled={create.isPending}>บันทึก</Button></Dock>
      </form>
    </Screen>
  );
}
