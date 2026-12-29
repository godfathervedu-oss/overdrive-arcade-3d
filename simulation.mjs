import assert from "node:assert/strict";
globalThis.matchMedia = () => ({ matches: false });
globalThis.window = { addEventListener() {} };
const { create, step } = await import("./src/game.js");
for (const [m, v] of [
  [0, 0],
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 0],
  [1, 1],
  [2, 0],
  [2, 1],
  [3, 0],
  [3, 1],
  [4, 0],
]) {
  const g = create(m, v, []);
  for (let frame = 0; frame < 12000 && !g.done; frame++) {
    let gate = g.items.find((n) => n.type === "Gate" && !n.used),
      dx = (gate?.x || 0) - g.x;
    let x =
      m === 3
        ? v
          ? -g.x
          : Math.max(-1, Math.min(1, 12 - g.x))
        : m === 1
          ? Math.max(-1, Math.min(1, (dx - g.vx * 0.12) * 0.4))
          : 0;
    let y =
      m === 2
        ? Math.max(-1, Math.min(1, -g.s * 0.7))
        : g.arena
          ? Math.max(-1, Math.min(1, -g.s))
          : 1;
    step(
      g,
      {
        x,
        y,
        jump: m !== 2 && frame % 118 === 1,
        action: m === 2 || g.spin < 6.25,
        alt: m === 2,
      },
      1 / 120,
    );
  }
  console.log(
    m,
    v,
    g.win,
    g.time.toFixed(1),
    g.score.toFixed(1),
    g.gates,
    g.life,
  );
  assert(g.done && g.win && Number.isFinite(g.score));
}
