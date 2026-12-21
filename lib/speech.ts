export function speak(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => /en-GB|en_GB/i.test(v.lang));
  if (voices[0]) utter.voice = voices[0];
  utter.rate = 1;
  utter.pitch = 0.85; // deeper, J.A.R.V.I.S.-like tone
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

export function vibrate(pattern: number | number[] = 40): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(pattern);
  }
}
