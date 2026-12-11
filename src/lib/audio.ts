/** Synthesised, no files: a glass tick, a chapter note and a very quiet room tone. Off by default. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let room: { stop: () => void } | null = null;
let on = false;
const LEVEL = 0.5;
let ducked = false;

function ensure() {
  if (ctx) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = ducked ? LEVEL / 2 : LEVEL;
  master.connect(ctx.destination);
}

function startRoom() {
  if (!ctx || !master) return;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, ctx.currentTime);
  out.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 2.5);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  filter.connect(out).connect(master);
  const oscs = [110, 164.81, 220.6, 277.18].map((f, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = i ? "sine" : "triangle";
    o.frequency.value = f;
    g.gain.value = 0.5 / (i + 1);
    o.connect(g).connect(filter);
    o.start();
    return o;
  });
  const c = ctx;
  room = {
    stop: () => {
      out.gain.cancelScheduledValues(c.currentTime);
      out.gain.setTargetAtTime(0, c.currentTime, 0.2);
      oscs.forEach((o) => o.stop(c.currentTime + 1.2));
    },
  };
}

export function setAudio(next: boolean) {
  if (next === on) return;
  on = next;
  if (on) {
    ensure();
    void ctx!.resume();
    startRoom();
    tick(1.2);
  } else {
    room?.stop();
    room = null;
  }
}

/** Half volume while something is in front of the room. */
export function duck(next: boolean) {
  ducked = next;
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(next ? LEVEL / 2 : LEVEL, t + 0.3);
}

/** A fingernail on glass. `pitch` shifts it slightly so repeated ticks do not sound canned. */
export function tick(pitch = 1) {
  if (!on || !ctx || !master) return;
  const t = ctx.currentTime;
  for (const [ratio, level, decay] of [[1, 0.11, 0.11], [2.76, 0.05, 0.07], [5.4, 0.022, 0.035]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 1850 * pitch * ratio;
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + decay + 0.02);
  }
}

/** A new chapter: one struck glass note, stepping up the scale, gone in under 80ms. */
export function chime(chapter: number) {
  if (!on || !ctx || !master) return;
  const t = ctx.currentTime;
  const base = 880 * Math.pow(2, [0, 2, 4, 7, 9][chapter % 5] / 12);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 5200;
  filter.connect(master);
  for (const [ratio, level, decay] of [[1, 0.09, 0.078], [2.01, 0.04, 0.06], [3.02, 0.016, 0.04]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = base * ratio;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g).connect(filter);
    o.start(t);
    o.stop(t + decay + 0.02);
  }
}
