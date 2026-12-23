import { useNavigate } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert, Button, Dock, Screen, Switch, TextField, toast, TopBar } from "@learnlang/ui";
import { DEAD_LINK, useResetPassword } from "../features/auth/queries.ts";

/** Without a token the link was already used or has expired. */
export function ResetPassword({ token }: { token?: string }) {
  const [show, setShow] = useState(false);
  const reset = useResetPassword();
  const navigate = useNavigate();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get("new-password"));
    reset.mutate(
      { token: token!, newPassword },
      {
        onSuccess: () => {
          toast("ตั้งรหัสผ่านใหม่แล้ว เข้าสู่ระบบอีกครั้ง");
          navigate({ to: "/", replace: true });
        },
      },
    );
  }

  return (
    <Screen>
      <TopBar title="ตั้งรหัสผ่านใหม่" />
      <form className="flex flex-1 flex-col gap-4" onSubmit={submit}>
        {token ? (
          <>
            <TextField label="รหัสผ่านใหม่ (8 ตัวขึ้นไป)" name="new-password" type={show ? "text" : "password"} autoComplete="new-password" autoCapitalize="off" spellCheck={false} enterKeyHint="done" minLength={8} required />
            <Switch label="แสดงรหัสผ่าน" checked={show} onChange={setShow} />
            {reset.isError && <Alert>{reset.error.message}</Alert>}
          </>
        ) : (
          <Alert>{DEAD_LINK}</Alert>
        )}
        <Dock>
          {token && <Button type="submit" variant="primary" disabled={reset.isPending}>ตั้งรหัสผ่าน</Button>}
          <Button onClick={() => navigate({ to: "/" })}>ไปหน้าเข้าสู่ระบบ</Button>
        </Dock>
      </form>
    </Screen>
  );
}
