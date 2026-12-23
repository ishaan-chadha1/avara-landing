import { NOTE } from "./note";

/** Set this to a file in /public (for example "/audio/voice-note.mp3") once a real note is recorded.
 *  Until then the browser's own Hindi voice reads the line, or its Indian English one. */
export const RECORDING: string | null = null;

export const canPlay = () => RECORDING !== null || "speechSynthesis" in window;

/** Plays the sample note. `onProgress` gets 0-1; `onEnd` fires once, however it ends. */
export function playNote(onProgress: (p: number) => void, onEnd: () => void): () => void {
  let frame = 0;
  let done = false;
  let halt = () => {};
  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    halt();
    onEnd();
  };

  if (RECORDING) {
    const audio = new Audio(RECORDING);
    const run = () => {
      if (audio.duration) onProgress(audio.currentTime / audio.duration);
      frame = requestAnimationFrame(run);
    };
    audio.onended = audio.onerror = finish;
    halt = () => audio.pause();
    audio.play().then(run, finish);
    return finish;
  }

  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = synth.getVoices();
  const hindi = voices.find((v) => /^hi/i.test(v.lang));
  const voice = hindi ?? voices.find((v) => /^en[-_]IN/i.test(v.lang)) ?? voices.find((v) => /^en/i.test(v.lang));
  // Only a Hindi voice can read the note as it was said; an English one reads what it means.
  const line = hindi ? NOTE.devanagari : NOTE.english;
  const say = new SpeechSynthesisUtterance(line);
  if (voice) say.voice = voice;
  say.lang = voice?.lang ?? "en-IN";
  say.rate = 0.95;
  // Speech reports words, not time: glide towards the last word heard, at roughly reading pace.
  let heard = 0;
  let shown = 0;
  let last = 0;
  say.onboundary = (e) => (heard = e.charIndex / line.length);
  const run = (now: number) => {
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    shown = Math.min(0.99, Math.max(shown + dt / 9.5, shown + (heard - shown) * Math.min(1, dt * 6)));
    onProgress(shown);
    frame = requestAnimationFrame(run);
  };
  say.onstart = () => (frame = requestAnimationFrame(run));
  say.onend = say.onerror = finish;
  halt = () => synth.cancel();
  synth.speak(say);
  // Some browsers accept speech and never start it.
  const watchdog = setTimeout(() => !last && finish(), 4000);
  const stop = finish;
  return () => {
    clearTimeout(watchdog);
    stop();
  };
}
