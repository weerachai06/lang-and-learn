import { useState, type ReactNode } from "react";
import { control, error } from "./classes.ts";
import { Button } from "./components.tsx";
import { toast } from "./toast.tsx";

/** Progress or a result that stays on the screen, read out politely. */
export function Status({ className = "", children }: { className?: string; children: ReactNode }) {
  return <p role="status" className={className}>{children}</p>;
}

/** Something went wrong. It stays until the screen changes. */
export function Alert({ className = "", children }: { className?: string; children: ReactNode }) {
  return <p role="alert" className={`${error} ${className}`}>{children}</p>;
}

/** What a screen shows while its data loads, or when it could not be had. */
export function Loading({ pending, error }: { pending: boolean; error?: string }) {
  if (pending) return <Status>กำลังโหลด…</Status>;
  return error ? <Alert>{error}</Alert> : null;
}

/** Copies `value`. Where the browser refuses, the text is shown to be copied by hand. */
export function CopyButton({ value, label, done }: { value: string; label: string; done: string }) {
  const [refused, setRefused] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setRefused(false);
      toast(done);
    } catch {
      setRefused(true);
    }
  }

  return (
    <>
      <Button className="px-3" onClick={copy}>{label}</Button>
      {refused && (
        <>
          <Alert>คัดลอกไม่ได้ เลือกข้อความเอง</Alert>
          <input readOnly aria-label={label} value={value} onFocus={(e) => e.target.select()} className={control} />
        </>
      )}
    </>
  );
}
