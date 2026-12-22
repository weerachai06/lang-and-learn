/** Reads words with the device's own voices. Nothing goes through the call. */
const NAMES: Record<string, string> = { ko: "เกาหลี", en: "อังกฤษ" };

// Kept so the browser cannot collect it, which would drop its events.
let current: SpeechSynthesisUtterance | undefined;

export function speak(text: string, lang: string, rate: number, onProblem: (message: string) => void) {
  if (!("speechSynthesis" in window)) return onProblem("browser นี้อ่านออกเสียงไม่ได้");
  speechSynthesis.cancel();
  const language = lang.slice(0, 2);
  // The list can still be empty while it loads; then the browser is left to try.
  const voices = speechSynthesis.getVoices();
  if (voices.length && !voices.some((voice) => voice.lang.startsWith(language))) {
    return onProblem(`เครื่องนี้ไม่มีเสียงอ่านภาษา${NAMES[language]} ติดตั้งได้ในการตั้งค่าเสียงอ่านของเครื่อง`);
  }
  current = new SpeechSynthesisUtterance(text);
  current.lang = lang;
  current.rate = rate;
  current.onerror = ({ error }) => {
    if (error !== "canceled" && error !== "interrupted") onProblem("อ่านออกเสียงไม่สำเร็จ");
  };
  speechSynthesis.speak(current);
}

export function stopSpeech() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}
