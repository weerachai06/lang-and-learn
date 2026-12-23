import { useState, type SubmitEvent } from "react";
import { Alert, Button, Dock, link, Screen, Status, Switch, TextField, TopBar } from "@learnlang/ui";
import { useRequestReset, useSignIn } from "../features/auth/queries.ts";

export function Login() {
  const [joining, setJoining] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [show, setShow] = useState(false);
  const signIn = useSignIn();
  const reset = useRequestReset();
  // A verification link that failed comes back here with the reason in the address.
  const [linkError] = useState(() => new URLSearchParams(location.search).get("error"));

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "");
    signIn.mutate({ email: read("email"), password: read("password"), signupCode: joining ? read("signup-code").trim() : undefined });
  }

  function requestReset(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    reset.mutate(String(new FormData(event.currentTarget).get("email")));
  }

  function toSignIn() {
    setJoining(false);
    setForgot(false);
    signIn.reset();
    reset.reset();
  }

  const signedUp = signIn.data === null;
  if (signedUp || reset.isSuccess) {
    return (
      <Screen>
        <TopBar title="เช็กอีเมล" />
        {/* The same words whether or not the address has an account, which the server does not tell. */}
        <Status>
          {signedUp
            ? "ส่งลิงก์ยืนยันไปที่อีเมลแล้ว กดลิงก์ภายใน 1 ชั่วโมง ถ้าไม่ได้รับ อาจเคยสมัครแล้ว ให้ลองเข้าสู่ระบบหรือกดลืมรหัสผ่าน"
            : "ถ้าอีเมลนี้สมัครไว้ จะได้ลิงก์ตั้งรหัสผ่านใหม่ ใช้ได้ภายใน 1 ชั่วโมง"}
        </Status>
        <Dock>
          <Button onClick={toSignIn}>กลับไปเข้าสู่ระบบ</Button>
        </Dock>
      </Screen>
    );
  }

  if (forgot) {
    return (
      <Screen>
        <TopBar title="ลืมรหัสผ่าน" />
        <form className="flex flex-1 flex-col gap-4" onSubmit={requestReset}>
          <TextField label="อีเมล" name="email" type="email" autoComplete="username" spellCheck={false} enterKeyHint="send" required />
          {reset.isError && <Alert>{reset.error.message}</Alert>}
          <Dock>
            <Button type="submit" variant="primary" disabled={reset.isPending}>ส่งลิงก์ตั้งรหัสใหม่</Button>
            <Button onClick={toSignIn}>กลับไปเข้าสู่ระบบ</Button>
          </Dock>
        </form>
      </Screen>
    );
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
        {!joining && <button type="button" className={`${link} self-start`} onClick={() => { setForgot(true); signIn.reset(); }}>ลืมรหัสผ่าน?</button>}
        {linkError && signIn.isIdle && <Alert>ลิงก์ยืนยันใช้ไม่ได้หรือหมดอายุ เข้าสู่ระบบเพื่อรับลิงก์ใหม่</Alert>}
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
