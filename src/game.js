import { data } from "./state.js";
import { sound } from "./sound.js";
const clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
  len = Math.hypot;
export function create(m, v, course) {
  let arena = m === 2 || (m === 3 && v === 1),
    g = {
      m,
      v,
      arena,
      items: [],
      x: 0,
      s: arena ? -9 : 0,
      h: 0,
      vx: 0,
      vs: 0,
      vy: 0,
      time: 0,
      limit: [60, 45, 90, v ? 40 : 55, 90][m],
      end: [820, 740, 0, 510, 120][m],
      score: 0,
      gates: 0,
      life: 5,
      cd: 0,
      msg: "",
      until: 0,
      spin: 0,
      tilt: 0,
      ground: true,
      shake: 0,
      energy: 1,
      red: 0,
      bots: [],
      shots: [],
    };
  let put = (type, x, s, r = 0) => g.items.push({ type, x, s, r });
  if (m === 4) g.items = structuredClone(course);
  if (m === 0 || m === 1 || (m === 3 && !v)) {
    for (let i = 0; i < Math.floor(g.end / 60); i++) {
      let s = i * 60,
        x = [0, -7, 6, 0, 8, -6][i % 6];
      if (!m) {
        put("Ramp", x, s + 17);
        put("Rail", x > 0 ? -5 : 6, s + 20);
        put("Spring", -x, s + 42);
        put(i % 2 ? "Snow" : "Ice", x, s + 49);
      } else if (m === 1) {
        put("Gate", x, s + 46);
        put("Ramp", i % 2 ? 0 : x, s + 21);
        put("Block", x > 0 ? -6 : 7, s + 35);
        put("Boost", i % 2 ? -9 : 9, s + 12);
        if (i % 4 === 1) put("Cut", -11, s + 26);
      } else {
        put("Spinner", x, s + 18);
        put("Spring", -7, s + 10);
        put("Ice", 6, s + 29);
        put("Lift", 0, s + 39);
        put("Block", -6, s + 51);
      }
    }
  }
  if (m === 2) {
    for (let x of [-8, 8]) for (let s of [-6, 6]) put("Block", x, s);
    g.bots = Array.from({ length: v ? 3 : 1 }, (_, i) => ({
      x: (i - 1) * 5,
      s: i === 2 ? -10 : 10,
      ally: i === 2,
      cd: 1 + i * 0.25,
      dead: 0,
    }));
  }
  if (m === 3 && v) {
    for (let x of [-7, 7]) for (let s of [-7, 7]) put("Spinner", x, s);
    put("Ice", 0, 0);
    put("Spring", 0, 9);
  }
  return g;
}
function flash(g, text, tone = "ding") {
  g.msg = text;
  g.until = g.time + 1.15;
  sound(tone);
}
function hit(g) {
  if (g.cd > 0) return;
  g.cd = g.m === 3 && g.v ? 1.85 : 0.95;
  g.shake = 0.27;
  if (g.m === 3) g.life--;
  g.score = Math.max(0, g.score - 50);
  flash(g, "IMPACT", "hit");
}
function rift(g, a, d) {
  let p = [g, ...g.bots],
    blue = false,
    red = false;
  if (g.energy < 0.02) g.hot = true;
  if (g.energy > 0.33) g.hot = false;
  g.shield = a.alt && !g.hot;
  g.energy = clamp(g.energy + d * (g.shield ? -0.45 : 0.18), 0, 1);
  for (let b of p) {
    if (b.dead > 0) {
      b.dead -= d;
      continue;
    }
    let team = b === g || b.ally;
    b.fire = (b.fire || 0) - d;
    let target = team ? g.bots.find((n) => !n.ally && n.dead <= 0) : g;
    if (b !== g) {
      let i = p.indexOf(b),
        r = len(b.x, b.s),
        t = g.time * 1.6 + i * 2;
      b.x += (Math.cos(t) * 3 - b.x) * d * 1.55;
      b.s += (Math.sin(t) * 3 - b.s) * d * 1.55;
      if (r < 4 && team) blue = true;
      else if (r < 4) red = true;
    } else if (len(g.x, g.s) < 4) blue = true;
    if (b.fire <= 0 && target && (b !== g || a.action)) {
      let x = target.x - b.x,
        s = target.s - b.s;
      if (b === g && a.aim) {
        x = a.aim.x - g.x;
        s = a.aim.s - g.s;
      }
      let l = len(x, s) || 1;
      g.shots.push({
        x: b.x,
        s: b.s,
        vx: (x / l) * 22,
        vs: (s / l) * 22,
        team,
      });
      b.fire = b === g ? 0.24 : 1.25;
      if (b === g) sound("fire");
    }
  }
  for (let j = g.shots.length - 1; j >= 0; j--) {
    let o = g.shots[j];
    o.x += o.vx * d;
    o.s += o.vs * d;
    let gone =
      Math.max(Math.abs(o.x), Math.abs(o.s)) > 15 ||
      g.items.some((n) => Math.abs(n.x - o.x) < 2 && Math.abs(n.s - o.s) < 2);
    for (let b of p)
      if (
        !gone &&
        !!(b === g || b.ally) !== !!o.team &&
        !(b.dead > 0) &&
        len(o.x - b.x, o.s - b.s) < 1.12 &&
        !(b.h > 1)
      ) {
        gone = true;
        if (b === g) {
          if (!g.shield && g.cd <= 0) {
            hit(g);
            g.x = 0;
            g.s = -11;
            g.vs = 0;
            g.vx = 0;
          }
        } else {
          b.dead = 2;
          b.s = b.ally ? -11 : 11;
          if (o.team) flash(g, "RIVAL DOWN");
        }
      }
    if (gone) g.shots.splice(j, 1);
  }
  if (blue && !red) g.score += d;
  if (red && !blue) g.red += d;
}
export function step(g, a, d) {
  let { m, v, arena } = g,
    car = m === 1;
  g.time += d;
  g.cd -= d;
  g.shake = Math.max(0, g.shake - d);
  let floor = 0,
    surface = m === 0 && [1, 2].includes(v) ? "Snow" : "Concrete",
    ramp = false,
    rail = false,
    prev = g.s;
  for (let n of g.items) {
    let { type: t, x, s, r } = n;
    if (Math.abs(g.s - s) > 10) continue;
    let dx = g.x - x,
      ds = g.s - s,
      u = [dx, ds, -dx, -ds][r],
      w = [ds, -dx, -ds, dx][r];
    if (t === "Spinner") {
      let angle = g.time * (arena ? 1.3 + g.time * 0.036 : 2) + s;
      if (
        Math.abs(dx * Math.cos(angle) + ds * Math.sin(angle)) < 7 &&
        Math.abs(ds * Math.cos(angle) - dx * Math.sin(angle)) < 0.84 &&
        g.h < 1.1 &&
        g.cd <= 0
      ) {
        hit(g);
        g.vx += dx > 0 ? 8 : -8;
        g.vs *= -0.35;
      }
      continue;
    }
    if (
      t === "Rail" &&
      Math.abs(u) < 1.2 &&
      Math.abs(w) < 7 &&
      a.action &&
      g.h < 1.8
    ) {
      floor = 1;
      rail = true;
      surface = "Metal";
      g.score += d * 310;
      continue;
    }
    if (
      t === "Gate" ||
      Math.abs(u) > (t === "Block" ? 2.5 : 3) ||
      Math.abs(w) > (t === "Block" ? 2.5 : 4)
    )
      continue;
    if (t === "Cut" && !n.used) {
      n.used = true;
      g.s += 13;
      flash(g, "SHORTCUT +13 M");
    }
    if (t === "Block" && g.h < 2.1) {
      if (g.cd <= 0) {
        hit(g);
        g.vs *= -0.3;
        g.vx = dx > 0 ? 9 : -9;
      }
      if (Math.abs(dx) > Math.abs(ds)) g.x = x + Math.sign(dx) * 2.51;
      else g.s = s + (Math.sign(ds) || -1) * 2.51;
    }
    if (t === "Ramp") {
      floor = (w + 4) * 0.32;
      ramp = true;
      surface = "Metal";
    }
    if (t === "Deck" || t === "Lift") {
      let y = t === "Deck" ? 1 : 1 + 0.85 * Math.sin(g.time * 2);
      if (g.h >= y - 0.2 || g.ground) floor = y;
      surface = "Metal";
    }
    if (t === "Spring" && g.h < 0.2 && g.vy <= 0) {
      g.vy = 15;
      sound("jump");
    }
    if (t === "Boost" && g.h < 0.3) {
      g.vs = [40, -1, -22, -1][r];
      if (r % 2) g.vx = r === 1 ? 22 : -22;
      surface = "Hover";
    }
    if (t === "Snow" || t === "Ice") surface = t;
  }
  if (g.ramp && !ramp && g.ground && g.h > 1) {
    g.vy = 8 + Math.abs(g.vs) * 0.14;
    sound("jump");
  }
  g.ramp = ramp;
  g.rail = rail;
  g.surface = m === 0 && v === 3 && surface === "Concrete" ? "Hover" : surface;
  let [grip, drag] = {
      Concrete: [9, 0.68],
      Snow: [4, 0.48],
      Ice: [1, 0.15],
      Metal: [6, 0.4],
      Hover: [3, 0.21],
    }[g.surface],
    drift = car && a.alt && g.ground;
  let traction = g.ground ? (drift ? 2.2 : grip) : 2.5;
  let steer = clamp((a.x * data.sensitivity) / 100, -1.5, 1.5);
  g.vx +=
    ((car
      ? Math.min(16, Math.abs(g.vs) * 0.8 + 1)
      : m === 0
        ? [12, 11, 14, 15][v]
        : 12) *
      steer *
      (drift ? 1.5 : 1) -
      g.vx) *
    Math.min(1, traction * d);
  if (arena) g.vs += (a.y * 12 - g.vs) * Math.min(1, traction * d);
  else {
    let max = car ? 34 : m === 0 ? [21, 24, 26, 28][v] : 19;
    g.vs +=
      d *
      ((a.y < 0 && g.vs > 0 ? 32 : car ? 18 : 15) * a.y * (g.ground ? 1 : 0.3) -
        g.vs * (a.y ? 0.21 : drag));
    if (g.vs > max) g.vs = Math.max(max, g.vs - 10 * d);
    g.vs = Math.max(-9, g.vs);
    if (drift && Math.abs(g.vx) > 4) g.score += d * 90;
  }
  if (a.jump && !g.jump && g.ground) {
    g.vy = car ? 7 : 10;
    sound("jump");
  }
  g.jump = a.jump;
  g.x += g.vx * d;
  g.s += g.vs * d;
  if (Math.abs(g.x) > 14) {
    g.x = Math.sign(g.x) * 14;
    g.vx *= -0.35;
    if (!arena) hit(g);
  }
  g.s = clamp(g.s, arena ? -14 : 0, arena ? 14 : g.end + 1);
  g.vy -= 24 * d;
  g.h += g.vy * d;
  let grounded = g.h <= floor + 0.12 && g.vy <= 0;
  if (grounded) {
    if (!g.ground) {
      let turns = Math.round(g.spin / 6.283),
        clean =
          Math.abs(g.spin - turns * 6.283) < 1.25 && Math.abs(g.tilt) < 0.72;
      if (m <= 1 && g.air > 0.25) {
        let pts = Math.round((g.air * 145 + turns * 350) * (clean ? 1 : 0.25));
        g.score += pts;
        flash(
          g,
          `${clean ? "CLEAN" : "ROUGH"} ${turns ? turns * 360 + "°" : ""} +${pts}`,
        );
        if (!clean) g.vs *= 0.65;
      } else sound("land");
    }
    g.spin = g.air = g.tilt = 0;
    g.h = floor;
    g.vy = 0;
  } else {
    g.air = (g.air || 0) + d;
    if (m <= 1 && a.action) g.spin += 7.9 * d;
    g.tilt = clamp(g.tilt + d * (steer * 2 - g.tilt * 1.6), -1, 1);
  }
  g.ground = grounded;
  if (car)
    for (let n of g.items)
      if (n.type === "Gate" && !n.used && prev < n.s && g.s >= n.s) {
        n.used = true;
        if (Math.abs(g.x - n.x) < 5.6) {
          g.gates++;
          g.score += 100;
          flash(g, "GATE +100");
        } else flash(g, "MISSED", "hit");
      }
  if (
    m === 3 &&
    v &&
    Math.max(Math.abs(g.x), Math.abs(g.s)) > 13.7 - 8 * Math.min(1, g.time / 38)
  ) {
    hit(g);
    g.vx = -g.x;
    g.vs = -g.s;
  }
  if (m === 2) rift(g, a, d);
  if (
    g.time >= g.limit ||
    g.life <= 0 ||
    (!arena && g.s >= g.end) ||
    (m === 2 && Math.max(g.score, g.red) >= 20)
  ) {
    g.win = [
      g.score >= 1000,
      v ? g.score >= 2400 : g.gates >= 8 && g.s >= g.end,
      g.score > g.red,
      g.life > 0 && (v || g.s >= g.end),
      g.s >= g.end,
    ][m];
    g.done = true;
    if (m >= 3)
      g.score += Math.floor(
        (arena ? g.time : g.s) * 10 +
          Math.max(0, g.limit - g.time) * (g.win ? 10 : 0),
      );
  }
}
