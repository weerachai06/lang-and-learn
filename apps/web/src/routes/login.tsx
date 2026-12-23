import { useState, type SubmitEvent } from "react";
import { Alert, Button, Dock, hint, Screen, Switch, TextField, TopBar } from "@learnlang/ui";
import { useSignIn } from "../features/auth/queries.ts";

export function Login() {
  const [joining, setJoining] = useState(false);
  const [show, setShow] = useState(false);
  const signIn = useSignIn();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "");
    signIn.mutate({ email: read("email"), password: read("password"), signupCode: joining ? read("signup-code").trim() : undefined });
  }

  return (
    <Screen>
      <TopBar title={joining ? "สมัครบัญชี" : "เข้าสู่ระบบ"} />
      {/* A separate form per mode, so password managers can tell signing in from signing up. */}
      <form key={String(joining)} className="flex flex-1 flex-col gap-4" onSubmit={submit}>
        <TextField label="อีเมล" id="email" name="email" type="email" autoComplete="username" spellCheck={false} enterKeyHint="next" required />
        <TextField
          label={joining ? "ตั้งรหัสผ่าน (8 ตัวขึ้นไป)" : "รหัสผ่าน"}
          id={joining ? "new-password" : "current-password"}
          name="password"
          type={show ? "text" : "password"}
          autoComplete={joining ? "new-password" : "current-password"}
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint={joining ? "next" : "done"}
          minLength={joining ? 8 : undefined}
          required
        />
        <Switch label="แสดงรหัสผ่าน" checked={show} onChange={setShow} />
        {joining && (
          <TextField label="รหัสสมัคร" name="signup-code" autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="done" required />
        )}
        {!joining && <p className={hint}>ลืมรหัสผ่าน? ให้เจ้าของแอป reset ให้</p>}
        {signIn.isError && <Alert>{signIn.error.message}</Alert>}
        <Dock>
          <Button type="submit" variant="primary" disabled={signIn.isPending}>{joining ? "สมัครบัญชี" : "เข้าสู่ระบบ"}</Button>
          <Button
            onClick={() => {
              setJoining(!joining);
              signIn.reset();
            }}
          >
            {joining ? "มีบัญชีแล้ว" : "ยังไม่มีบัญชี"}
          </Button>
        </Dock>
      </form>
    </Screen>
  );
}
