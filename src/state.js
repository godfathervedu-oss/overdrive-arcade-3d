export const modes = [
  [
    "Flowstate",
    "Freestyle",
    "Land tricks and ride the rails. Bank 1,000 points before time runs out.",
    ["Skate", "Snowboard", "Skis", "Hover"],
  ],
  [
    "Overdrive",
    "Motor sport",
    "Thread the gates at speed. Hit the ramps and drift for bonus points.",
    ["Checkpoint", "Stunt"],
  ],
  [
    "Rift Arena",
    "Energy sport",
    "Hold the lit zone. Fire at rivals to knock them out of play. First to 20 wins.",
    ["Solo", "Duo"],
  ],
  [
    "Mayhem",
    "Obstacle run",
    "Dodge the sweepers and hit the launch pads. Keep your momentum.",
    ["Sprint", "Survival"],
  ],
  [
    "Make & Play",
    "Course lab",
    "Build your own line. Place obstacles, tune the layout and take a test run.",
    ["Editor"],
  ],
];
const defaults = {
  preset:
    (navigator.hardwareConcurrency || 4) <= 4
      ? "Low"
      : matchMedia("(pointer:coarse)").matches
        ? "Medium"
        : "High",
  adaptive: true,
  stats: false,
  sensitivity: 100,
  camera: 100,
  left: false,
  offset: 10,
  music: 22,
  effects: 50,
  ambience: 25,
  name: "Pilot",
  runs: 0,
  best: {},
  course: [],
  paint: false,
};
export let data = { ...defaults },
  persistent = true;
try {
  let v = JSON.parse(localStorage.getItem("od1")) || {};
  for (let k in defaults)
    if (typeof v[k] == typeof defaults[k] && v[k] != null) data[k] = v[k];
  if (!valid(data.course)) data.course = [];
  if (!["Low", "Medium", "High", "Ultra"].includes(data.preset))
    data.preset = "Medium";
  for (let k of ["camera", "sensitivity"])
    data[k] = Math.min(150, Math.max(50, data[k]));
} catch {
  persistent = false;
}
export function save() {
  try {
    localStorage.setItem("od1", JSON.stringify(data));
    persistent = true;
  } catch {
    persistent = false;
  }
}
export const types = [
  "Ramp",
  "Block",
  "Deck",
  "Boost",
  "Spring",
  "Ice",
  "Rail",
  "Spinner",
];
export function valid(a) {
  return (
    Array.isArray(a) &&
    a.length <= 72 &&
    a.every(
      (o) =>
        o &&
        ["x", "s", "r"].every((k) => Number.isInteger(o[k])) &&
        Math.abs(o.x) <= 12 &&
        o.s >= 6 &&
        o.s <= 112 &&
        o.r >= 0 &&
        o.r <= 3 &&
        [
          "Ramp",
          "Block",
          "Deck",
          "Boost",
          "Spring",
          "Ice",
          "Rail",
          "Spinner",
        ].includes(o.type),
    )
  );
}
