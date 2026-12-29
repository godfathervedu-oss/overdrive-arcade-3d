import * as T from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { data } from "./state.js";
import {
  box,
  orb,
  group,
  car,
  rider,
  dark,
  cyan,
  pink,
  lime,
  mat,
} from "./models.js";
export const renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: true,
    powerPreference: "high-performance",
  }),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(58, 1, 0.08, 500);
let bounds,
  q,
  ratio,
  level,
  actor,
  follow = 0,
  skyline = group(scene),
  sun = new T.DirectionalLight(0xffdec7, 3),
  temp = new T.Vector3(),
  ray = new T.Raycaster(),
  plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
scene.add(new T.HemisphereLight(0xffeeff, 0x8474ff, 1.65), sun, sun.target);
scene.fog = new T.FogExp2(0x905290, 0.009);
Object.assign(sun.shadow.camera, {
  left: -24,
  right: 24,
  top: 24,
  bottom: -24,
  far: 100,
});
sun.shadow.normalBias = 0.03;
export async function init() {
  try {
    let hdr = await new HDRLoader().loadAsync(
      "./assets/sunset.hdr",
      (e) =>
        (loading.textContent = `LOADING SKY  ${Math.min(99, Math.floor(e.loaded / 14404))}%`),
    );
    hdr.mapping = T.EquirectangularReflectionMapping;
    scene.environment = hdr;
    scene.environmentIntensity = 1.6;
  } catch {}
  quality();
}
export function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
}
export function quality() {
  q = ["Low", "Medium", "High", "Ultra"].indexOf(data.preset);
  ratio = Math.min(devicePixelRatio, [0.85, 1.25, 1.65, 2][q]);
  sun.castShadow = renderer.shadowMap.enabled = q > 0;
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  sun.shadow.mapSize.setScalar([256, 512, 1024, 2048][q]);
  resize();
}
export function adapt(fps) {
  if (data.adaptive) {
    let r = ratio;
    if (fps < 40) ratio = Math.max(0.6, ratio - 0.1);
    if (fps > 57)
      ratio = Math.min(
        devicePixelRatio,
        [0.85, 1.25, 1.65, 2][q],
        ratio + 0.04,
      );
    if (r !== ratio) resize();
  }
}
const sky = new T.Mesh(
  new T.SphereGeometry(360, 40, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;void main(){vec3 n=normalize(dir);float h=max(0.,n.y);vec3 c=mix(vec3(1.,.31,.23),vec3(.47,.105,.44),smoothstep(.0,.24,h));c=mix(c,vec3(.035,.04,.15),smoothstep(.11,.53,h));float d=length(n.xy-vec2(.30,.171));c+=vec3(.65,.21,.035)*exp(-8.*d);if(d<.126&&(h>.17||fract(h*71.)>.32-h))c=mix(vec3(1.,.3,.16),vec3(1.,1.,.69),smoothstep(.04,.27,h));gl_FragColor=vec4(c,1.);}`,
  }),
);
scene.add(sky);
function batch(g) {
  g.updateMatrixWorld();
  let map = new Map();
  for (let o of g.children) {
    let a = map.get(o.material) || [];
    a.push(o);
    map.set(o.material, a);
  }
  g.clear();
  for (let [m, a] of map) {
    let b = new T.InstancedMesh(a[0].geometry, m, a.length);
    a.forEach((o, i) => b.setMatrixAt(i, o.matrix));
    g.add(b);
  }
}
let seed = 42;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 142; i++) {
  let x = (i % 2 ? 1 : -1) * (20 + rand() * 92),
    z = 14 - rand() * 160,
    h = 3 + rand() ** 2 * 53,
    w = 3 + rand() * 9,
    col = [cyan, pink, "#ad8aff", "#ffb65a"][i % 4];
  if (x > 0 && x < -z * 0.49) h *= 0.27;
  box(skyline, i % 2 ? 0x191936 : 0x282443, x, h / 2 - 4, z, w, h, 6);
  box(skyline, col, x - w / 2, h / 2 - 4, z + 3, 0.12, h, 0.1);
  for (let j = 0; j < h - 5; j += 1.4)
    if (rand() > 0.36) box(skyline, col, x, j, z + 3.02, w * 0.7, 0.08, 0.03);
  box(skyline, dark, x, h - 3, z, 0.22, 5, 0.2);
  orb(skyline, pink, x, h - 0.5, z, 0.19);
}
batch(skyline);
const haze = document.createElement("canvas");
haze.width = haze.height = 64;
let brush = haze.getContext("2d"),
  gradient = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, "white");
gradient.addColorStop(0.58, "#ffffff90");
gradient.addColorStop(1, "#ffffff00");
brush.fillStyle = gradient;
brush.fillRect(0, 0, 64, 64);
const map = new T.CanvasTexture(haze),
  contact = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      color: 0x030315,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
contact.rotation.x = -Math.PI / 2;
scene.add(contact);
const glows = [cyan, pink].map(
  (color) =>
    new T.SpriteMaterial({
      map,
      color,
      blending: T.AdditiveBlending,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
);
function glow(p, x, y, z, k, size) {
  let o = new T.Sprite(glows[k]);
  o.scale.set(size, size * 0.44, 1);
  o.position.set(x, y, z);
  p.add(o);
}
let shield = orb(scene, cyan, 0, 0, 0, 1.52);
shield.material = new T.MeshBasicMaterial({
  color: 0x77ffff,
  wireframe: true,
  transparent: true,
  opacity: 0.32,
});
const ring = new T.RingGeometry(3.85, 4, 64),
  disc = new T.CircleGeometry(4, 48),
  shots = Array.from({ length: 32 }, () => orb(scene, cyan, 0, 0, 0, 0.28)),
  dust = Array.from({ length: 38 }, () =>
    box(scene, lime, 0, 0, 0, 0.055, 0.055, 0.52),
  );
let cursor = 0;
export function build(g) {
  if (level) {
    scene.remove(level);
    level.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
  }
  level = group(scene);
  follow = g?.x || 0;
  actor =
    !g || g.m === 1
      ? car(level, data.paint)
      : rider(level, g.v, g.m === 3 ? lime : cyan);
  if (!g || g.m === 1)
    for (let i of [-1, 1]) {
      glow(actor, i * 0.73, 0.71, 2.46, 1, 1.5);
      glow(actor, i * 0.73, 0.71, -2.46, 0, 1.35);
    }
  let len = g?.arena ? 30 : (g?.end || 210) + 38,
    z = g?.arena ? 0 : 16 - len / 2,
    road = group(level);
  box(road, 0x232539, 0, -0.21, z, 30, 0.4, len).receiveShadow = true;
  for (let i of [-1, 1]) {
    box(road, dark, i * 15, 0.4, z, 0.5, 0.95, len);
    box(road, i === 1 ? pink : cyan, i * 14.69, 0.7, z, 0.13, 0.15, len);
    for (let x of [7, 13.8])
      box(road, 0x8793ba, i * x, 0.005, z, 0.085, 0.01, len);
  }
  for (let s = -14; s < len - 16; s += 6) {
    box(road, 0x101222, 0, 0.002, -s, 30, 0.01, 0.04);
    if (!g?.arena) box(road, "#bcbadd", 0, 0.01, -s, 0.095, 0.01, 2.2);
    for (let i of [-1, 1]) {
      box(road, i === 1 ? pink : cyan, i * 14.19, 0.02, -s, 0.32, 0.02, 2);
      if (s % 24 === 10) {
        let k = box(road, dark, 16 * i, 4, -s, 0.58, 11, 0.72);
        k.rotation.z = -i * 0.29;
        box(road, cyan, 16 * i, 4, -s + 0.4, 0.12, 10, 0.05).rotation.z =
          -i * 0.29;
      }
    }
  }
  if (g && !g.arena)
    for (let i = 0; i < 30; i++)
      for (let j = 0; j < 2; j++)
        box(
          road,
          (i + j) % 2 ? dark : "#ffffff",
          i - 14.5,
          0.03,
          -g.end + j,
          1,
          0.04,
          1,
        );
  batch(road);
  road.children.forEach((o) => (o.receiveShadow = true));
  if (g?.arena && g.m === 3) {
    bounds = group(level);
    for (let i of [-1, 1]) {
      box(bounds, pink, i, 0.11, 0, 0.018, 0.14, 2);
      box(bounds, pink, 0, 0.11, i, 2, 0.14, 0.018);
    }
  }
  if (g?.arena) {
    box(level, 0x090d21, 0, -3, 0, 220, 0.3, 220);
    for (let i = -8; i <= 8; i++) {
      box(level, 0x29375a, i * 5, -2.8, 0, 0.13, 0.12, 85);
      box(level, 0x29375a, 0, -2.8, i * 5, 85, 0.12, 0.13);
    }
    for (let i of [-1, 1]) box(level, cyan, 0, 0.35, i * 15, 30, 0.7, 0.2);
    if (g.m === 2) {
      box(level, 0x183e71, 0, 0.04, 0, 1, 1, 1, disc).rotation.x = -Math.PI / 2;
      box(level, cyan, 0, 0.06, 0, 1, 1, 1, ring).rotation.x = -Math.PI / 2;
    }
    for (let b of g.bots) b.mesh = rider(level, 3, b.ally ? cyan : pink);
  }
  for (let n of g?.items || []) {
    let b = (n.mesh = group(level, n.x, 0, -n.s)),
      t = n.type;
    b.rotation.y = (n.r * Math.PI) / 2;
    if (t === "Gate") {
      for (let i of [-1, 1]) {
        glow(b, i * 5.7, 6, 0.46, 0, 3);
        box(b, dark, i * 5.7, 3, 0, 0.58, 6, 0.6);
        box(b, lime, i * 5.7, 3, 0.33, 0.23, 6, 0.08);
      }
      box(b, lime, 0, 6, 0, 12, 0.24, 0.55);
    } else if (t === "Spinner") {
      box(b, pink, 0, 0.62, 0, 14, 0.4, 0.69);
      box(b, dark, 0, 0.6, 0, 1.2, 1.7, 1.2);
    } else if (t === "Rail") {
      box(b, cyan, 0, 1, 0, 0.38, 0.23, 14);
      for (let i of [-5, 5]) box(b, dark, 0, 0.48, i, 0.29, 1, 0.3);
    } else if (t === "Block") {
      box(b, 0x9b213d, 0, 1, 0, 4, 2, 4);
      for (let i of [-1, 1])
        box(b, pink, 0, 1, i * 2.01, 3.9, 0.26, 0.05).rotation.z = i * 0.3;
    } else if (t === "Ramp") {
      box(b, 0x565379, 0, 1.16, 0, 6, 0.25, 8.4).rotation.x = 0.31;
      for (let i of [-1, 1])
        box(b, lime, i * 2.86, 1.33, 0, 0.17, 0.1, 8.4).rotation.x = 0.31;
    } else if (["Deck", "Lift"].includes(t)) {
      box(b, 0x6172ad, 0, 0.48, 0, 6, 1, 8);
      box(b, cyan, 0, 0.91, 4, 6, 0.12, 0.09);
    } else {
      box(
        b,
        {
          Ice: 0x52bced,
          Snow: 0xf3efff,
          Spring: 0xbe2461,
          Boost: 0x336712,
          Cut: 0x6c1eff,
        }[t],
        0,
        0.025,
        0,
        6,
        0.05,
        8,
      );
      for (let z of [-2, 0, 2])
        for (let i of [-1, 1])
          box(b, "#ffffff", i, 0.067, z, 2.3, 0.02, 0.19).rotation.y =
            -i * 0.52;
    }
  }
  for (let o of [...shots, ...dust]) o.visible = false;
}
export function target(a) {
  ray.setFromCamera(a, cam);
  return ray.ray.intersectPlane(plane, temp) ? { x: temp.x, s: -temp.z } : null;
}
export function draw(g, t, dt) {
  let z = -(g?.s || 0),
    x = g?.x || 0;
  skyline.position.z = z;
  sun.position.set(x - 12, 24, z + 8);
  sun.target.position.set(x, 0, z);
  if (!g) {
    let narrow = cam.aspect < 1;
    actor.rotation.y = -2.62 + 0.12 * Math.sin(t * 0.4);
    actor.position.set(narrow ? 0.3 : 2, 0.02, 0);
    cam.position.set(0, 1.65, narrow ? 10.9 : 6.15);
    cam.lookAt(0, narrow ? 0.19 : 0.65, 0);
  } else {
    if (g.arena && g.m === 3) {
      let size = 13.7 - 8 * Math.min(1, g.time / 38);
      bounds.scale.set(size, 1, size);
    }
    actor.position.set(x, g.h, z);
    actor.rotation.set(
      g.ramp ? 0.29 : 0,
      g.spin - Math.atan2(g.vx, Math.max(8, g.vs)) * 0.65,
      g.tilt * 0.56 - g.vx * 0.009,
    );
    follow += (x - follow) * (1 - Math.exp(-dt * 10));
    if (g.arena) {
      cam.position.set(0, Math.max(32, 31 / cam.aspect), 12);
      cam.lookAt(0, 0, 0);
    } else {
      let dist =
        ((g.m === 1 ? 9 : 7) * data.camera) / 100 +
        Math.max(0, 1 - cam.aspect) * 8;
      cam.position.set(
        follow,
        4.4 + g.h * 0.6 + g.shake * Math.sin(t * 94),
        z + dist,
      );
      cam.lookAt(follow + g.vx * 0.12, 1 + g.h * 0.44, z - 6);
    }
    for (let n of g.items) {
      n.mesh.visible = Math.abs(n.s - g.s) < [66, 90, 130, 175][q];
      if (n.type === "Spinner")
        n.mesh.rotation.y = g.time * (g.arena ? 1.3 + g.time * 0.036 : 2) + n.s;
      if (n.type === "Lift") n.mesh.position.y = 0.85 * Math.sin(g.time * 2);
    }
    for (let b of g.bots) {
      b.mesh.visible = b.dead <= 0;
      b.mesh.position.set(b.x, 0, -b.s);
    }
    shots.forEach((b, i) => {
      let o = g.shots[i];
      b.visible = !!o;
      if (o) {
        b.material = mat(o.team ? cyan : pink);
        b.position.set(o.x, 1, -o.s);
      }
    });
    if (g.vs > 9 || g.shake) {
      let b = dust[cursor++ % dust.length];
      b.visible = true;
      b.position.set(x + (rand() - 0.5) * 2, 0.22 + g.h, z + 1);
      b.material = mat(g.shake ? pink : cyan);
    }
    for (let b of dust)
      if (b.visible) {
        b.position.y += dt * 0.7;
        if (b.position.z - z > 12 || b.position.y > 6) b.visible = false;
      }
  }
  contact.position.set(actor.position.x, 0.09, z);
  contact.rotation.z = actor.rotation.y;
  contact.scale.set(!g || g.m === 1 ? 4 : 2, !g || g.m === 1 ? 6.8 : 3, 1);
  shield.visible = !!g?.shield;
  shield.position.set(x, 1, z);
  sky.position.copy(cam.position);
  renderer.render(scene, cam);
}
