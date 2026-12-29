import { data, save, types, valid, persistent } from "./state.js";
export let course = structuredClone(data.course);
let i = -1,
  tool = "Ramp";
export function editor(home, run) {
  ui.innerHTML = `<section class="lab"><div id="map"></div><div class="tools"><small>05 / MAKE & PLAY</small><h2>Course lab</h2><p>Choose a piece and tap the grid. Select a piece to drag it. Drive from bottom to top.</p><select id="piece">${types.map((t) => `<option>${t}</option>`).join("")}</select><div id="actions"></div><p id="notice"></p></div></section>`;
  let map = document.querySelector("#map"),
    sel = document.querySelector("#piece"),
    notice = document.querySelector("#notice");
  sel.value = tool;
  sel.onchange = () => {
    tool = sel.value;
    i = -1;
    paint();
  };
  function paint() {
    map.innerHTML = course
      .map(
        (o, j) =>
          `<div data-j="${j}" class="part ${i === j ? "selected" : ""}" style="left:${50 + (o.x / 30) * 100}%;bottom:${(o.s / 120) * 100}%;transform:translate(-50%,50%) rotate(${o.r * 90}deg)">${o.type} ↑</div>`,
      )
      .join("");
    notice.textContent = `${course.length} / 72 pieces`;
  }
  function place(e) {
    let r = map.getBoundingClientRect();
    Object.assign(course[i], {
      x: Math.max(
        -12,
        Math.min(12, Math.round(((e.clientX - r.left) / r.width) * 30 - 15)),
      ),
      s: Math.max(
        6,
        Math.min(112, Math.round(((r.bottom - e.clientY) / r.height) * 120)),
      ),
    });
    paint();
  }
  map.onpointerdown = (e) => {
    if (e.target === map) {
      if (course.length >= 72) return;
      i = course.push({ type: tool, r: 0 }) - 1;
      place(e);
    } else {
      i = +e.target.dataset.j;
      paint();
    }
    map.setPointerCapture(e.pointerId);
  };
  map.onpointermove = (e) => {
    if (map.hasPointerCapture(e.pointerId)) place(e);
  };
  for (let [label, fn] of Object.entries({
    Rotate: () => {
      if (course[i]) course[i].r = (course[i].r + 1) % 4;
      paint();
    },
    Remove: () => {
      if (i >= 0) course.splice(i, 1);
      i = -1;
      paint();
    },
    Save: () => {
      data.course = structuredClone(course);
      save();
      notice.textContent = persistent ? "Saved locally" : "Storage unavailable";
    },
    Load: () => {
      course = structuredClone(data.course);
      i = -1;
      paint();
    },
    Export: () => {
      let a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(course)], { type: "application/json" }),
      );
      a.download = "overdrive.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    Import: () => {
      let f = document.createElement("input");
      f.type = "file";
      f.accept = ".json";
      f.onchange = async () => {
        try {
          if (f.files[0].size > 30000) throw Error();
          let v = JSON.parse(await f.files[0].text());
          if (!valid(v)) throw Error();
          course = v.map(({ x, s, r, type }) => ({ x, s, r, type }));
          i = -1;
          paint();
        } catch {
          notice.textContent = "Invalid course file";
        }
      };
      f.click();
    },
    "Test run": run,
    Exit: home,
  })) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    document.querySelector("#actions").append(b);
  }
  paint();
}
