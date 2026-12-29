import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const cache = new Map(),
  cube = new T.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 2, 0.13),
  ball = new T.SphereGeometry(1, 18, 12),
  wheel = new T.CylinderGeometry(1, 1, 1, 32);
export const dark = 0x101324,
  cyan = "#65faff",
  pink = "#ff365e",
  lime = "#daff45";
export function mat(c) {
  if (!cache.has(c))
    cache.set(
      c,
      typeof c === "string"
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({
            color: c,
            metalness: 0.46,
            roughness: 0.29,
          }),
    );
  return cache.get(c);
}
export function group(p, x = 0, y = 0, z = 0) {
  let o = new T.Group();
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
export function box(p, c, x, y, z, w, h, d, geo = cube) {
  let b = new T.Mesh(geo, mat(c));
  b.position.set(x, y, z);
  b.scale.set(w, h, d);
  b.castShadow = b.receiveShadow = typeof c === "number";
  p.add(b);
  return b;
}
export function orb(p, c, x, y, z, r) {
  return box(p, c, x, y, z, r, r, r, ball);
}
export function car(p, paint) {
  let b = group(p),
    c = paint ? 0x36eabc : 0xff5010;
  const slab = (...args) => box(b, ...args, round);
  slab(dark, 0, 0.35, 0, 2.34, 0.4, 4.9);
  slab(c, 0, 0.62, 0, 2.4, 0.56, 4.74);
  slab(0x142037, 0, 0.97, 0.14, 1.94, 0.74, 2.5);
  slab(c, 0, 1.34, 0.23, 1.78, 0.08, 1.54);
  for (let i of [-1, 1]) {
    slab(c, i * 0.89, 1.13, -0.85, 0.1, 0.09, 1.12).rotation.x = -0.46;
    slab(c, i * 0.88, 1.13, 1.21, 0.21, 0.1, 1.14).rotation.x = 0.53;
    slab(c, i * 1.08, 0.84, 0, 0.29, 0.21, 4.27);
    box(b, cyan, i * 1.19, 0.31, 0, 0.035, 0.04, 4.36);
    box(b, dark, i * 1.21, 0.59, 0.5, 0.06, 0.32, 0.76).rotation.x = 0.2;
    for (let j of [-1, 1]) {
      let w = group(b, i * 1.16, 0.47, j * 1.51);
      for (let [r, l, col] of [
        [0.47, 0.34, 0x080911],
        [0.352, 0.36, 0x62687e],
        [0.314, 0.37, dark],
        [0.108, 0.4, c],
      ])
        box(w, col, 0, 0, 0, r, l, r, wheel).rotation.z = Math.PI / 2;
      for (let k = 0; k < 6; k++)
        box(w, 0x82889a, i * 0.193, 0, 0, 0.02, 0.62, 0.033).rotation.x =
          k * 0.524;
      slab(dark, i * 0.74, 0.687, j * 2.35, 0.84, 0.25, 0.11);
      for (let k = 0; k < 3; k++)
        box(
          b,
          j === 1 ? pink : "#efffff",
          i * (0.52 + 0.2 * k),
          0.71,
          j * 2.415,
          0.15,
          0.083,
          0.04,
        ).rotation.z = i * 0.28;
    }
    box(b, dark, i * 0.73, 1.08, 1.98, 0.07, 0.45, 0.21);
    box(b, c, i * 1.21, 1.3, 2, 0.08, 0.28, 0.57);
    box(b, dark, i * 0.49, 0.4, 2.42, 0.42, 0.19, 0.11);
    box(b, cyan, i * 0.49, 0.4, 2.49, 0.32, 0.083, 0.02);
  }
  slab(dark, 0, 1.31, 2, 2.49, 0.11, 0.41);
  box(b, pink, 0, 0.73, 2.38, 1.83, 0.033, 0.05);
  for (let i = -3; i <= 3; i++)
    box(b, dark, i * 0.1, 0.45, -2.457, 0.06, 0.24, 0.04);
  for (let z of [-1.81, 1.82]) box(b, dark, 0, 0.908, z, 0.47, 0.02, 1.03);
  box(b, dark, 0, 1.39, 0.22, 0.47, 0.02, 1.41);
  return b;
}
export function rider(p, v, color = cyan) {
  let b = group(p);
  for (let i of [-1, 1]) {
    if (v === 2 || i === 1) {
      let x = v === 2 ? i * 0.27 : 0;
      box(b, dark, x, 0.12, 0, v === 2 ? 0.21 : 0.82, 0.16, 2.24, round);
      box(b, color, x, 0.07, 0, v === 2 ? 0.22 : 0.83, 0.055, 2.2, round);
    }
    if (!v)
      for (let j of [-1, 1]) orb(b, 0xff8611, i * 0.29, 0.075, j * 0.72, 0.085);
    box(
      b,
      0x202840,
      0.24 * i,
      0.52,
      0.13 * i,
      0.27,
      0.77,
      0.3,
      round,
    ).rotation.z = -i * 0.19;
    box(b, 0x292948, i * 0.56, 1.17, 0, 0.25, 0.77, 0.26, round).rotation.z =
      i * 0.77;
    orb(b, color, i * 0.84, 0.93, 0, 0.139);
  }
  box(b, 0xe7edf7, 0, 1.09, 0, 0.77, 0.85, 0.47, round).rotation.x = -0.19;
  box(b, dark, 0, 1.17, 0.24, 0.53, 0.59, 0.2, round);
  box(b, color, 0, 1.2, 0.35, 0.31, 0.1, 0.02);
  orb(b, dark, 0, 1.84, -0.16, 0.42);
  box(b, color, 0, 1.85, -0.21, 0.83, 0.16, 0.76, round);
  return b;
}
