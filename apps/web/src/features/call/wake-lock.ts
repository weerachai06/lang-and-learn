/** Keeps the screen on during a call. Does nothing where unsupported or refused. */
export function keepScreenAwake() {
  let lock: WakeLockSentinel | undefined;
  let done = false;
  const request = async () => {
    if (done || document.visibilityState !== "visible") return;
    try {
      lock = await navigator.wakeLock?.request("screen");
      if (done) await lock?.release();
    } catch {
      // Low battery or a permissions policy: the call still works.
    }
  };
  document.addEventListener("visibilitychange", request);
  void request();
  return () => {
    done = true;
    document.removeEventListener("visibilitychange", request);
    void lock?.release().catch(() => {});
  };
}
