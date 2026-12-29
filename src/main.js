import "@fontsource/orbitron/latin-900.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "./style.css";
import { modes, data, save, persistent } from "./state.js";
import { controls, read, clear, touch, aim } from "./input.js";
import { create, step } from "./game.js";
import {
  draw,
  build,
  init,
  adapt,
  renderer,
  resize,
  quality,
  target,
} from "./world.js";
import { editor, course } from "./editor.js";
import { motor, sound } from "./sound.js";
let m = 1,
  v = 0,
  g = null,
  state = "boot",
  clock = 0,
  frames = 0,
  time = 0,
  prev = 0,
  hud = "",
  active = false;
const $ = (s) => document.querySelector(s),
  bind = (s, f) => ($(s).onclick = f),
  icon = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`,
  icons = [
    "M2 17Q12 23 22 12M5 14L10 8L15 10L20 4M3 10L6 6",
    "M2 17V12L5 10L8 5H16L19 10L22 12V17ZM5 10H19M5 14H8M16 14H19M5 17V20M19 17V20",
    "M12 2V7M12 17V22M2 12H7M17 12H22M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M11 12H13",
    "M13 2L4 14H11L10 22L20 9H13Z",
    "M12 2L22 7V17L12 22L2 17V7ZM2 7L12 12L22 7M12 12V22",
  ],
  gear =
    "M3 6H9M13 6H21M3 12H14M18 12H21M3 18H6M10 18H21M9 4V8H13V4ZM14 10V14H18V10ZM6 16V20H10V16Z",
  full = "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15";
function screen(s, html) {
  state = s;
  clear();
  ui.className = s;
  ui.innerHTML = html;
  motor(null);
}
function home() {
  g = null;
  build(null);
  menu();
}
function menu() {
  let [name, tag, desc, variants] = modes[m];
  screen(
    "menu",
    `<header><strong><i>///</i> OVERDRIVE</strong><div><button id="profile"></button><button aria-label="Fullscreen" id="full">${icon(full)}</button><button id="settings" aria-label="Settings">${icon(gear)}</button></div></header><article><small>0${m + 1} &nbsp; / &nbsp; ${tag}</small><h1>${name}</h1><p>${desc}</p><div class="tabs">${variants.map((n, i) => `<button class="${i === v ? "on" : ""}">${n}</button>`).join("")}</div><button class="primary" id="play">${m === 4 ? "Build course" : "Play now"} <span>❯❯</span></button></article><footer><small>SELECT MODE</small><nav>${modes.map(([n], i) => `<button class="${m === i ? "on" : ""}">${icon(icons[i])}${n}</button>`).join("")}</nav></footer>`,
  );
  $("#profile").textContent =
    `${data.name}  /  LV ${1 + Math.floor(data.runs / 3)}`;
  bind("#profile", profile);
  bind("#settings", settings);
  bind("#full", fullscreen);
  bind("#play", m === 4 ? lab : run);
  document.querySelectorAll("nav button").forEach(
    (b, i) =>
      (b.onclick = () => {
        m = i;
        v = 0;
        menu();
      }),
  );
  document.querySelectorAll(".tabs button").forEach(
    (b, i) =>
      (b.onclick = () => {
        v = i;
        menu();
      }),
  );
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    alert("Fullscreen unavailable in this browser.");
  }
}
function panel(s, title, body) {
  screen(
    s,
    `<section class="dialog"><small>/// OVERDRIVE</small><h2>${title}</h2>${body}</section>`,
  );
}
function profile() {
  panel(
    "profile",
    "Pilot record",
    `<label>Call sign<input id="name" maxlength="14"></label><p>${data.runs} sessions completed · Best scores</p>${modes
      .map(
        ([n], i) =>
          `<label>${n}<b>${Math.max(
            0,
            ...Object.entries(data.best)
              .filter(([k]) => k.startsWith(i + "-"))
              .map(([, v]) => Number(v) || 0),
          )}</b></label>`,
      )
      .join(
        "",
      )}<button id="paint" ${data.runs < 3 ? "disabled" : ""}>${data.runs < 3 ? "Mint paint · unlock after 3 runs" : "Swap car paint"}</button><button class="primary" id="back">Done</button>`,
  );
  $("#name").value = data.name;
  bind("#paint", () => {
    data.paint = !data.paint;
    save();
    build(null);
  });
  bind("#back", () => {
    data.name = $("#name").value.trim() || "Pilot";
    save();
    menu();
  });
}
function settings() {
  if (!["play", "menu", "pause"].includes(state)) return;
  panel(
    "settings",
    "Settings",
    `<label>Graphics<select>${["Low", "Medium", "High", "Ultra"].map((n) => `<option ${data.preset === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>${Object.entries(
      {
        adaptive: "Adaptive resolution",
        stats: "Performance overlay",
        camera: "Chase distance",
        sensitivity: "Steering",
        left: "Left-handed layout",
        offset: "Touch inset",
        music: "Music",
        effects: "Effects",
        ambience: "Ambience",
      },
    )
      .map(
        ([k, n]) =>
          `<label>${n}<input id="${k === "stats" ? "perf" : k}" data-setting="${k}" ${typeof data[k] === "boolean" ? `type="checkbox" ${data[k] ? "checked" : ""}` : `type="range" value="${data[k]}" ${["camera", "sensitivity"].includes(k) ? 'min="50" max="150"' : k === "offset" ? 'max="60"' : ""}`}></label>`,
      )
      .join("")}<button class="primary" id="back">Done</button>`,
  );
  $("select").onchange = (e) => {
    data.preset = e.target.value;
    quality();
    save();
  };
  document.querySelectorAll("[data-setting]").forEach(
    (b) =>
      (b.oninput = () => {
        data[b.dataset.setting] = b.type === "checkbox" ? b.checked : +b.value;
        save();
      }),
  );
  bind("#back", () => (g ? paused() : menu()));
}
function lab() {
  g = null;
  screen("editor", "");
  editor(home, run);
}
function run() {
  g = create(m, v, course);
  build(g);
  play();
}
function play() {
  screen(
    "play",
    `<div id="hud"></div><button id="pause" aria-label="Pause">Ⅱ</button><div id="flash"></div><div id="hint"></div><div class="touch ${data.left ? "flip" : ""}" style="--in:${data.offset + 10}px"><div id="pad"><div></div></div><div class="buttons">${m <= 2 ? `<button data-key="KeyE">${m === 2 ? "Fire" : m ? "Spin" : "Trick"}</button>` : ""}${m === 1 || m === 2 ? `<button data-key="ShiftLeft">${m === 1 ? "Drift" : "Shield"}</button>` : ""}<button data-key="Space">Jump</button></div></div><div id="rotate">Landscape recommended</div>`,
  );
  touch();
  bind("#pause", pause);
  hud = "";
  active = false;
  $("#hint").textContent =
    [
      `1,000 PTS · E / Trick to spin or grind`,
      v
        ? "2,400 PTS · E spin · Shift drift"
        : "8 GATES + FINISH · Shift to drift",
      "Hold center · E fire · Shift shield",
      v
        ? "40s · Stay inside the red lines"
        : "Reach the finish with lives left",
      "Test course · Reach the finish",
    ][m] +
    "  /  " +
    (matchMedia("(pointer: coarse)").matches
      ? "Move joystick to start"
      : "WASD to start · Space jumps");
}
function pause() {
  if (state === "play") paused();
  else if (state === "pause") play();
  else if ($("#back")) $("#back").click();
}
function paused() {
  panel(
    "pause",
    "Paused",
    `<button class="primary" id="resume">Resume</button><button id="restart">Restart</button><button id="settings">Settings</button><button id="exit">${m === 4 ? "Editor" : "Main menu"}</button>`,
  );
  bind("#resume", play);
  bind("#settings", settings);
  exits();
}
function exits() {
  bind("#restart", run);
  bind("#exit", m === 4 ? lab : home);
}
function result() {
  let k = m + "-" + v,
    score = Math.floor(g.score);
  data.runs++;
  data.best[k] = Math.max(Number(data.best[k]) || 0, score);
  save();
  sound(g.win ? "ding" : "hit");
  panel(
    "result",
    g.win ? "Cleared" : "Try again",
    `<p>${modes[m][0]} · ${modes[m][3][v]} · ${g.time.toFixed(1)}s</p><label>Score <b>${score}</b></label><label>Personal best <b>${data.best[k]}</b></label>${data.runs === 3 ? "<p>Mint paint unlocked in profile</p>" : ""}${persistent ? "" : "<p>Storage unavailable</p>"}<button class="primary" id="restart">Retry</button><button id="exit">${m === 4 ? "Editor" : "Main menu"}</button>`,
  );
  exits();
}
function update(dt) {
  let a = read();
  if (m === 2 && aim.active && a.action) a.aim = target(aim);
  if (a.x || a.y || a.jump || a.action) active = true;
  if (active) {
    for (let left = dt; left > 0 && !g.done; left -= 1 / 120)
      step(g, a, Math.min(left, 1 / 120));
    motor(g);
  }
  let s =
    `${Math.ceil(g.limit - g.time)}s  •  ` +
    [
      `${Math.floor(g.score)} PTS  /  ${g.rail ? "GRIND" : g.ground ? g.surface : Math.floor(g.spin * 57.3) + "°"}`,
      `${Math.round(Math.abs(g.vs) * 3.6)} KM/H  /  ${v ? Math.floor(g.score) + " PTS" : g.gates + " GATES"}`,
      `${Math.floor(g.score)} : ${Math.floor(g.red)}  /  SHIELD ${Math.round(g.energy * 100)}%`,
      `${g.life} HP  /  ${v ? "SURVIVE" : Math.floor(g.s) + " M"}`,
      `${Math.floor(g.s)} / 120 M`,
    ][m];
  if (s !== hud) $("#hud").textContent = hud = s;
  $("#flash").textContent = g.time < g.until ? g.msg : "";
  $("#hint").hidden = active && g.time > 2;
  $("#rotate").hidden = active;
  if (g.done) result();
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.12, (now - prev) / 1000);
  prev = now;
  if (document.hidden || !["menu", "play"].includes(state)) return;
  clock += dt;
  if (state === "play") update(dt);
  draw(g, clock, dt);
  frames++;
  if (now - time > 1500) {
    let fps = (frames * 1000) / (now - time);
    if (state === "play" && time) adapt(fps);
    stats.textContent = data.stats
      ? `${fps.toFixed(0)} FPS · ${(1000 / fps).toFixed(1)} ms · ${data.preset} · ${renderer.info.render.calls} draws · ${renderer.info.render.triangles} tris`
      : "";
    frames = 0;
    time = now;
  }
}
controls(pause, settings);
onresize = resize;
onblur = () => {
  clear();
  if (state === "play") paused();
};
document.onvisibilitychange = () => {
  if (document.hidden) onblur();
};
init().then(() => {
  home();
  requestAnimationFrame(frame);
});
