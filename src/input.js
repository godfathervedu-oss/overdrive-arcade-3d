export const key = new Set(),
  stick = { x: 0, y: 0 },
  aim = { x: 0, y: 0, active: false };
export function clear() {
  key.clear();
  stick.x = stick.y = 0;
  aim.active = false;
}
export function controls(pause, settings) {
  onkeydown = (e) => {
    if (e.target.tagName === "INPUT") return;
    if (!e.repeat) {
      if (["Escape", "KeyP"].includes(e.code)) pause();
      if (e.code === "KeyO") settings();
    }
    if (e.code === "Space") e.preventDefault();
    key.add(e.code);
  };
  onkeyup = (e) => key.delete(e.code);
  view.onpointermove = (e) => {
    if (e.pointerType === "mouse")
      Object.assign(aim, {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
        active: true,
      });
  };
  view.onpointerdown = (e) => {
    if (e.pointerType === "mouse") key.add("KeyE");
  };
  window.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse") key.delete("KeyE");
  });
  view.onpointerup = view.onpointercancel = () => key.delete("KeyE");
}
export function touch() {
  for (let b of document.querySelectorAll("[data-key]")) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      key.add(b.dataset.key);
    };
    b.onlostpointercapture = () => key.delete(b.dataset.key);
  }
  let pad = document.querySelector("#pad");
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    pad.onpointermove(e);
  };
  pad.onpointermove = (e) => {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    let r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      d = Math.max(r.width * 0.34, Math.hypot(x, y));
    stick.x = x / d;
    stick.y = -y / d;
    pad.firstChild.style.transform = `translate(${stick.x * 32}%,${-stick.y * 32}%)`;
  };
  pad.onlostpointercapture = () => {
    stick.x = stick.y = 0;
    pad.firstChild.style.transform = "";
  };
}
export function read() {
  let p = navigator.getGamepads?.()[0],
    axis = (i) => (Math.abs(p?.axes[i]) > 0.15 ? p.axes[i] : 0),
    down = (a, b) => +(key.has(a) || key.has(b)),
    btn = (i) => p?.buttons[i]?.pressed;
  return {
    x:
      stick.x ||
      axis(0) ||
      down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
    y:
      stick.y ||
      -axis(1) ||
      down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown"),
    jump: key.has("Space") || btn(0),
    action: key.has("KeyE") || btn(2),
    alt: down("ShiftLeft", "ShiftRight") || btn(1),
  };
}
