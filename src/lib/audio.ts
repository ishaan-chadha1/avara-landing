/** Two synthesised sounds, no files: a glass tick and a very quiet room tone. Off by default. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let room: { stop: () => void } | null = null;
let on = false;

function ensure() {
  if (ctx) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.5;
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
