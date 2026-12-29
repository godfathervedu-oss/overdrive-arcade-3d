import { data } from "./state.js";
let ctx,
  engine,
  level,
  beat = 0;
function tone(f, end, t, vol, type = "sine", bus = "effects") {
  if (!ctx || !data[bus]) return;
  let o = ctx.createOscillator(),
    v = ctx.createGain(),
    now = ctx.currentTime;
  o.type = type;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, now + t);
  v.gain.setValueAtTime(0.0001, now);
  v.gain.linearRampToValueAtTime((vol * data[bus]) / 100, now + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, now + t);
  o.connect(v).connect(ctx.destination);
  o.start();
  o.stop(now + t);
}
export function sound(k) {
  tone(
    ...{
      ding: [690, 1420, 0.22, 0.2],
      jump: [175, 580, 0.28, 0.15],
      hit: [128, 26, 0.24, 0.34, "sawtooth"],
      fire: [970, 88, 0.14, 0.12],
      land: [110, 38, 0.16, 0.19],
      ui: [410, 861, 0.095, 0.12],
    }[k],
  );
}
export function motor(g) {
  if (!ctx) return;
  engine.frequency.value = g
    ? 48 + Math.abs(g.vs) * (g.m === 1 ? 4 : 2) + (g.surface === "Ice" ? 90 : 0)
    : 40;
  level.gain.setTargetAtTime(
    g?.ground
      ? (Math.min(0.036, Math.abs(g.vs) * 0.002) * data.effects) / 100
      : 0,
    ctx.currentTime,
    0.08,
  );
}
window.addEventListener("pointerdown", (event) => {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    engine = ctx.createOscillator();
    engine.type = "triangle";
    level = ctx.createGain();
    level.gain.value = 0;
    engine.connect(level).connect(ctx.destination);
    engine.start();
    setInterval(() => {
      if (document.hidden) return;
      let i = beat++ % 32,
        f = [55, 82.41, 65.41, 49][i >> 3];
      if (i % 4 === 0) tone(122, 36, 0.22, 0.35, "sine", "music");
      if (i % 2 === 0) tone(f, f, 0.29, 0.22, "triangle", "music");
      if (i % 8 === 0) tone(f * 3, f * 3.01, 2.4, 0.084, "sine", "ambience");
      if ([1, 4, 7].includes(i % 8)) {
        let n = f * [6, 8, 12][i % 3];
        tone(n, n, 0.32, 0.1, "sine", "music");
      }
    }, 135);
  }
  ctx.resume().catch(() => {});
  if (event?.target?.closest?.("button")) sound("ui");
});
