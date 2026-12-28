import * as THREE from 'three';
import { Geo, hex, mix, shade } from './geo.js';
import { rng, noise, terrain } from '../shared/world.js';

export const NINJA = [0xe23d3d, 0x2f8fe8, 0x3fbf57, 0xf2b72b, 0xa35bea, 0xf07a2a, 0x20c2bd, 0xf06fae];
export const ELEMENT = [0xff6a1e, 0x6fdcff, 0xffe04a, 0x9bd14b];          // fire, ice, storm, earth

/* ---------- dragons ---------- */
const HIDE = {
  fire: { top: 0xb3261b, belly: 0xf3a552, wing: 0xe9591f, wing2: 0x7d1614, horn: 0x35201f, glow: 0xffd23c },
  ice: { top: 0x2f7fb8, belly: 0xd9f3fb, wing: 0x8fdcf5, wing2: 0x2a68a8, horn: 0xeafcff, glow: 0xffffff },
  storm: { top: 0x46338f, belly: 0xb9a6f2, wing: 0x7a5be0, wing2: 0x2a1c66, horn: 0xffe04a, glow: 0xfff27a },
  earth: { top: 0x5d6b2c, belly: 0xc6a874, wing: 0x8c7a3c, wing2: 0x4a3f22, horn: 0x8f7a5c, glow: 0xc8ff5a },
  mega: { top: 0x2b2333, belly: 0xc98a3a, wing: 0xc4342a, wing2: 0x3a1024, horn: 0xe8b84a, glow: 0xff4a2a },
};
export const HEAD = { x: 0, y: 1.16, z: -3.95 };
export function dragonGeo(kind) {
  const g = new Geo(), h = HIDE[kind], top = hex(h.top), belly = hex(h.belly), R = rng(kind.length * 77);
  const heavy = kind === 'earth' || kind === 'mega' ? 1.18 : kind === 'storm' ? 0.88 : 1;
  const spine = [[0, 1.02, -3.45, 0.27], [0, 0.88, -2.8, 0.31], [0, 0.5, -2.05, 0.4], [0, 0.14, -1.35, 0.62], [0, 0, -0.5, 0.8], [0, 0.02, 0.4, 0.74], [0, 0.08, 1.25, 0.5], [0, 0.12, 2.2, 0.33], [0, 0.1, 3.3, 0.21], [0, 0.12, 4.4, 0.12], [0, 0.2, 5.3, 0.03]].map(p => [p[0], p[1], p[2], p[3] * heavy]);
  const at = z => { for (let i = 0; i < spine.length - 1; i++) if (z <= spine[i + 1][2]) { const a = spine[i], b = spine[i + 1], t = Math.max(0, (z - a[2]) / (b[2] - a[2])); return [a[1] + (b[1] - a[1]) * t, a[3] + (b[3] - a[3]) * t]; } return [0.2, 0.03]; };
  const skin = (x, y, z) => { const [cy, r] = at(z), t = (y - cy) / r; const c = t < -0.35 ? belly : mix(shade(top, 0.8), shade(top, 1.25), (t + 0.35) / 1.35); return shade(c, 0.93 + 0.14 * Math.abs(noise(z * 3, x * 3 + y * 3))); };
  g.tube(spine, skin, { seg: 9 });
  // spikes down the back
  for (let z = -3; z < 4.8; z += 0.52) {
    const [cy, r] = at(z), s = (kind === 'ice' ? 0.62 : 0.42) * (0.45 + r) * heavy, w = kind === 'earth' ? 0.13 : 0.05, y = cy + r * 0.92;
    g.quad([-w, y, z - 0.16], [w, y, z - 0.16], [0, y + s, z + 0.2], [0, y + s, z + 0.2], h.horn);
    g.tri([w, y, z - 0.16], [w, y, z + 0.2], [0, y + s, z + 0.2], shade(hex(h.horn), 0.8)); g.tri([-w, y, z + 0.2], [-w, y, z - 0.16], [0, y + s, z + 0.2], shade(hex(h.horn), 0.8));
  }
  // tail blade
  const tail = [[0, 0.16, 4.7], [0.62, 0.16, 5.3], [0, 0.2, 6.2], [-0.62, 0.16, 5.3]];
  g.both(tail[0], tail[1], tail[2], h.wing); g.both(tail[0], tail[2], tail[3], h.wing);
  // head: skull, snout, brow, horns
  const H = HEAD, dark = shade(top, 0.85);
  g.ball(0.42, (x, y) => y < H.y - 0.12 ? belly : top, { at: [0, H.y, -3.7], scale: [1, 0.86, 1.15] });
  const snout = (y0, y1, w0, w1, z0, z1, col, part) => {
    const a = [[-w0, y0, z0], [w0, y0, z0], [w0, y1, z0], [-w0, y1, z0]], b = [[-w1, y0 + 0.03, z1], [w1, y0 + 0.03, z1], [w1, y0 + (y1 - y0) * 0.6, z1], [-w1, y0 + (y1 - y0) * 0.6, z1]];
    g.quad(b[3], b[2], b[1], b[0], col, part); g.quad(a[3], a[2], b[2], b[3], col, part); g.quad(a[1], a[0], b[0], b[1], shade(col, 0.7), part); g.quad(a[2], a[1], b[1], b[2], col, part); g.quad(a[0], a[3], b[3], b[0], col, part);
  };
  snout(H.y - 0.08, H.y + 0.27, 0.33, 0.19, -3.85, -4.85, top, 0);
  snout(H.y - 0.27, H.y - 0.09, 0.28, 0.15, -3.8, -4.7, belly, 2);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const z = -4.72 + i * 0.2, w = 0.185 + i * 0.032; g.add(new THREE.ConeGeometry(0.035, 0.14, 4), 0xfff6e0, { at: [s * w, H.y - 0.12, z], rot: [Math.PI, 0, 0] }); }
    g.add(new THREE.ConeGeometry(0.03, 0.11, 4), 0xfff6e0, { at: [s * 0.15, H.y - 0.04, -4.6], part: 2 });
    g.ball(0.1, h.glow, { at: [s * 0.31, H.y + 0.14, -4.02], scale: [0.6, 0.75, 1.2], part: 3 }, 0);
    g.box(0.12, 0.07, 0.42, dark, { at: [s * 0.29, H.y + 0.25, -4], rot: [0.12, 0, s * -0.4] });
    g.tube([[s * 0.22, H.y + 0.24, -3.55, 0.1], [s * 0.36, H.y + 0.5, -3.2, 0.075], [s * 0.42, H.y + 0.62, -2.8, 0.045], [s * 0.36, H.y + 0.86, -2.5, 0.01]], h.horn, { seg: 5 });
    if (heavy > 1 || kind === 'ice') g.tube([[s * 0.36, H.y, -3.55, 0.08], [s * 0.62, H.y - 0.02, -3.2, 0.05], [s * 0.72, H.y + 0.16, -2.85, 0.01]], h.horn, { seg: 5 });
    if (kind === 'storm' || kind === 'mega') for (let i = 0; i < 3; i++) g.both([s * 0.3, H.y + 0.1 - i * 0.12, -3.6], [s * 0.36, H.y - 0.06 - i * 0.12, -3.45], [s * (0.95 - i * 0.12), H.y + 0.34 - i * 0.3, -3], h.wing);
    g.ball(0.045, 0x1a0d10, { at: [s * 0.12, H.y + 0.15, -4.8] }, 0);
    // legs, tucked back
    for (const [z, k] of [[-0.95, 0.85], [0.7, 1.1]]) {
      g.tube([[s * 0.5, -0.15, z, 0.3 * k * heavy], [s * 0.78, -0.6, z + 0.12, 0.2 * k], [s * 0.74, -0.95, z + 0.5, 0.11 * k], [s * 0.76, -1.12, z + 0.25, 0.13 * k]], skin, { seg: 6 });
      for (let i = -1; i <= 1; i++) g.add(new THREE.ConeGeometry(0.05, 0.24, 4), h.horn, { at: [s * 0.76 + i * 0.1, -1.18, z + 0.08], rot: [-1.9, 0, 0] });
    }
    // wing: arm, three fingers, membrane with scalloped edge. part 1 flaps in the shader.
    const S = (x, y, z) => [s * x, y, z];
    const root = S(0.55, 0.5, -0.9), elbow = S(2.2, 0.95, -1.35), wrist = S(3.5, 0.95, -1.75);
    const tips = [S(6, 0.55, -0.9), S(5.3, 0.35, 0.9), S(4, 0.2, 1.95), S(2.2, 0.15, 1.9), S(0.5, 0.1, 1.35)];
    const notch = [S(4.95, 0.55, -0.1), S(4.15, 0.4, 1), S(3, 0.35, 1.45), S(1.4, 0.25, 1.3)];
    const mem = (x, y, z) => mix(hex(h.wing), hex(h.wing2), Math.min(1, Math.max(0, 0.15 + (1.6 - z) * 0.2 - (Math.abs(x) - 3) * 0.09)));
    const F = (a, b, c) => g.both(a, b, c, mem, 1);
    F(wrist, tips[0], notch[0]); F(wrist, notch[0], tips[1]); F(wrist, tips[1], notch[1]); F(wrist, notch[1], tips[2]);
    F(wrist, tips[2], elbow); F(elbow, tips[2], notch[2]); F(elbow, notch[2], tips[3]); F(elbow, tips[3], notch[3]); F(elbow, notch[3], tips[4]); F(elbow, tips[4], root);
    const bone = (a, b, r0, r1) => g.tube([[...a, r0], [...b, r1]], h.top, { seg: 5, part: 1 });
    bone(root, elbow, 0.17, 0.12); bone(elbow, wrist, 0.12, 0.08); bone(wrist, tips[0], 0.07, 0.015); bone(wrist, tips[1], 0.06, 0.015); bone(wrist, tips[2], 0.06, 0.015); bone(elbow, tips[3], 0.06, 0.015);
    g.add(new THREE.ConeGeometry(0.07, 0.45, 5), h.horn, { at: S(3.55, 1.1, -2), rot: [-1.1, 0, 0], part: 1 });
  }
  if (kind === 'earth') for (let i = 0; i < 16; i++) { const z = -1.4 + R() * 2.6, a = 0.5 + R() * 2.1, [cy, r] = at(z); g.box(0.36, 0.2, 0.42, mix(hex(0x8f7a5c), hex(0x6d5b45), R()), { at: [Math.cos(a) * r, cy + Math.sin(a) * r, z], rot: [R(), R(), a - 1.57] }); }
  if (kind === 'mega') for (let i = 0; i < 22; i++) { const z = -2.6 + R() * 4.4, a = 0.35 + R() * 2.4, [cy, r] = at(z); g.box(0.25, 0.08, 0.32, 0xd49a34, { at: [Math.cos(a) * r, cy + Math.sin(a) * r, z], rot: [0.3, 0, a - 1.57] }); }
  // throat glow, only lit while it charges an attack (part 4)
  g.ball(0.2, h.glow, { at: [0, H.y - 0.09, -4.2], scale: [1, 0.6, 1.8], part: 4 }, 1);
  return g.build();
}

/* ---------- snakes: instanced beads plus a head ---------- */
export function beadGeo() { const g = new Geo(); g.ball(1, (x, y) => y < -0.35 ? [1.15, 1.1, 0.95] : Math.abs(x) < 0.3 && y > 0 ? [0.55, 0.5, 0.5] : [1, 1, 1], {}, 1); return g.build(true); }
export function snakeHeadGeo() {
  const g = new Geo();
  g.ball(1, (x, y) => y < -0.2 ? [1.15, 1.1, 0.95] : [1, 1, 1], { scale: [1.05, 0.62, 1.3], at: [0, 0, -0.25] });
  g.ball(0.62, (x, y) => y < -0.1 ? [1.15, 1.1, 0.95] : [0.9, 0.9, 0.9], { scale: [1.05, 0.6, 1.3], at: [0, -0.05, -1.25] });
  for (const s of [-1, 1]) {
    g.ball(0.24, [3, 2.6, 0.4], { at: [s * 0.72, 0.33, -0.85] }); g.ball(0.13, [0.05, 0.02, 0.02], { at: [s * 0.82, 0.36, -1.03], scale: [0.5, 1.4, 0.7] }, 0);
    g.add(new THREE.ConeGeometry(0.09, 0.55, 4), [2.2, 2.1, 1.9], { at: [s * 0.32, -0.5, -1.65], rot: [Math.PI, 0, 0] });
  }
  g.both([-0.07, -0.2, -1.9], [0.07, -0.2, -1.9], [0, -0.3, -2.7], [2, 0.2, 0.3]);
  return g.build();
}
export function hoodGeo() {
  const g = new Geo(), n = 9, pt = k => { const a = k / n * Math.PI * 2; return [Math.cos(a) * 1, Math.sin(a) * 1.35 - 0.2, Math.abs(Math.cos(a)) * -0.35]; };
  for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1); g.tri([0, 0, 0.12], a, b, [0.85, 0.85, 0.85]); g.tri([0, 0, -0.1], b, a, i % 2 ? [1.7, 1.5, 0.8] : [1.3, 1.1, 0.6]); }
  return g.build();
}

/* ---------- ninjas ---------- */
export function ninjaGeo(ci) {
  const c = hex(NINJA[ci]), cloth = 0x23253a, cloth2 = 0x30344f, skin = 0xe0a87c;
  const body = new Geo();
  body.box(0.46, 0.56, 0.27, (x, y) => mix(hex(cloth), hex(cloth2), y - 0.7), { at: [0, 1.12, 0] });
  body.box(0.5, 0.1, 0.3, c, { at: [0, 0.86, 0] }); body.box(0.1, 0.3, 0.03, c, { at: [0.14, 0.72, -0.16] });
  body.box(0.08, 0.6, 0.02, c, { at: [0, 1.13, -0.145], rot: [0, 0, 0.6] });
  body.ball(0.17, cloth, { at: [0, 1.56, 0], scale: [1, 1.12, 1.05] });
  body.box(0.25, 0.075, 0.1, skin, { at: [0, 1.57, -0.125] });
  for (const s of [-1, 1]) body.box(0.045, 0.035, 0.02, 0x111111, { at: [s * 0.06, 1.57, -0.18] });
  body.box(0.36, 0.06, 0.37, c, { at: [0, 1.65, 0] });
  body.both([0.02, 1.68, 0.18], [0.02, 1.61, 0.18], [0.2, 1.42, 0.62], c); body.both([-0.04, 1.68, 0.18], [-0.04, 1.61, 0.18], [-0.1, 1.52, 0.7], shade(c, 0.8));
  body.box(0.05, 0.85, 0.04, 0x181820, { at: [0.05, 1.2, 0.19], rot: [0, 0, 0.65] }); body.box(0.06, 0.2, 0.05, c, { at: [-0.27, 1.63, 0.19], rot: [0, 0, 0.65] });
  const leg = new Geo();
  leg.box(0.18, 0.44, 0.2, cloth, { at: [0, -0.2, 0] }); leg.box(0.15, 0.36, 0.17, cloth2, { at: [0, -0.56, 0.01] }); leg.box(0.16, 0.12, 0.17, c, { at: [0, -0.48, 0] }); leg.box(0.16, 0.1, 0.27, 0x14151f, { at: [0, -0.77, -0.04] });
  const arms = new Geo();
  arms.tube([[0.28, 0.02, 0.02, 0.085], [0.3, -0.2, -0.12, 0.07], [0.12, -0.12, -0.32, 0.055]], cloth); arms.tube([[-0.28, 0.02, 0.02, 0.085], [-0.22, -0.2, -0.25, 0.07], [0.04, -0.08, -0.55, 0.055]], cloth);
  arms.ball(0.065, skin, { at: [0.12, -0.12, -0.33] }, 0); arms.ball(0.065, skin, { at: [0.05, -0.08, -0.56] }, 0);
  return { body: body.build(), leg: leg.build(), arms: arms.build() };
}

/* ---------- guns. -z is forward, y=0 is the bore ---------- */
const STEEL = 0x2b2f36, DARK = 0x16181d, GOLD = 0xd6a441, LACQ = 0xa32222;
export function rifleGeo() {
  const g = new Geo();
  g.box(0.046, 0.062, 0.25, STEEL, { at: [0, 0.004, 0.02] }); g.box(0.04, 0.05, 0.16, DARK, { at: [0, -0.04, 0.03] });
  g.cyl(0.031, 0.029, 0.25, (x, y, z) => (Math.floor(z * 32) & 1 ? hex(0x3b4049) : hex(DARK)), { at: [0, 0.004, -0.23], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.box(0.004, 0.014, 0.034, GOLD, { at: [s * 0.03, 0.004, -0.15 - i * 0.052] });
  g.cyl(0.0095, 0.0095, 0.13, DARK, { at: [0, 0.004, -0.41], rot: [Math.PI / 2, 0, 0] }); g.cyl(0.015, 0.015, 0.055, STEEL, { at: [0, 0.004, -0.485], rot: [Math.PI / 2, 0, 0] });
  g.box(0.018, 0.008, 0.36, DARK, { at: [0, 0.039, -0.09] });
  g.box(0.028, 0.085, 0.04, DARK, { at: [0, -0.095, 0.1], rot: [0.32, 0, 0] });
  g.box(0.03, 0.045, 0.17, STEEL, { at: [0, -0.008, 0.21] }); g.box(0.034, 0.105, 0.05, LACQ, { at: [0, -0.025, 0.295] });
  g.box(0.002, 0.02, 0.1, LACQ, { at: [0.024, 0.008, 0.02] }); g.box(0.002, 0.02, 0.1, LACQ, { at: [-0.024, 0.008, 0.02] });
  // red-dot sight, line of sight at y = SIGHT
  g.box(0.03, 0.014, 0.05, DARK, { at: [0, 0.048, -0.02] });
  for (const s of [-1, 1]) g.box(0.005, 0.05, 0.03, DARK, { at: [s * 0.025, 0.08, -0.03] });
  g.box(0.055, 0.005, 0.03, DARK, { at: [0, 0.106, -0.03] }); g.box(0.05, 0.005, 0.03, DARK, { at: [0, 0.056, -0.03] });
  const mag = new Geo();
  for (let i = 0; i < 3; i++) mag.box(0.026, 0.052, 0.058, i === 2 ? GOLD : STEEL, { at: [0, -0.085 - i * 0.046, -0.045 - i * i * 0.007], rot: [-0.12 * i, 0, 0] });
  return { gun: g.build(), mag: mag.build(), bolt: new Geo().box(0.012, 0.012, 0.03, GOLD, { at: [0.028, 0.02, 0.02] }).build(), sight: 0.081, muzzle: [0, 0.004, -0.52], left: [0.005, -0.045, -0.24], right: [0.004, -0.1, 0.11] };
}
export function sniperGeo() {
  const g = new Geo();
  g.box(0.046, 0.05, 0.34, LACQ, { at: [0, -0.024, 0] }); g.box(0.042, 0.03, 0.3, STEEL, { at: [0, 0.014, 0.02] });
  g.box(0.042, 0.042, 0.28, (x, y, z) => shade(hex(LACQ), 0.85 + 0.25 * Math.abs(Math.sin(z * 40))), { at: [0, -0.022, -0.3] });
  g.cyl(0.014, 0.0105, 0.62, DARK, { at: [0, 0.012, -0.55], rot: [-Math.PI / 2, 0, 0] }); g.box(0.034, 0.026, 0.07, STEEL, { at: [0, 0.012, -0.88] });
  for (const z of [-0.2, -0.42]) g.box(0.048, 0.05, 0.02, GOLD, { at: [0, -0.02, z] });
  g.box(0.03, 0.09, 0.045, LACQ, { at: [0, -0.08, 0.14], rot: [0.4, 0, 0] });
  g.box(0.034, 0.06, 0.2, LACQ, { at: [0, -0.03, 0.27] }); g.box(0.036, 0.11, 0.06, DARK, { at: [0, -0.035, 0.38] }); g.box(0.03, 0.03, 0.1, DARK, { at: [0, 0.012, 0.28] });
  g.cyl(0.018, 0.018, 0.28, DARK, { at: [0, 0.078, 0], rot: [Math.PI / 2, 0, 0] }, 10); g.cyl(0.02, 0.028, 0.08, STEEL, { at: [0, 0.078, -0.17], rot: [-Math.PI / 2, 0, 0] }, 10); g.cyl(0.024, 0.02, 0.06, STEEL, { at: [0, 0.078, 0.15], rot: [-Math.PI / 2, 0, 0] }, 10);
  g.cyl(0.024, 0.024, 0.004, 0x5fb7e8, { at: [0, 0.078, -0.211], rot: [Math.PI / 2, 0, 0] }, 10); g.cyl(0.012, 0.012, 0.03, GOLD, { at: [0, 0.105, 0] });
  for (const z of [-0.06, 0.08]) g.box(0.02, 0.04, 0.02, STEEL, { at: [0, 0.045, z] });
  for (const s of [-1, 1]) g.box(0.01, 0.01, 0.2, DARK, { at: [s * 0.018, -0.05, -0.36] });
  const bolt = new Geo(); bolt.cyl(0.006, 0.006, 0.05, GOLD, { at: [0.045, 0.01, 0.1], rot: [0, 0, 1.2] }); bolt.ball(0.012, GOLD, { at: [0.07, 0, 0.1] }, 0);
  return { gun: g.build(), mag: new Geo().box(0.03, 0.055, 0.09, STEEL, { at: [0, -0.075, -0.03] }).build(), bolt: bolt.build(), sight: 0.078, muzzle: [0, 0.012, -0.93], left: [0.004, -0.05, -0.3], right: [0.004, -0.085, 0.15] };
}
export function handGeo(ci, left) {
  const g = new Geo(), c = NINJA[ci], s = left ? -1 : 1, cloth = 0x23253a;
  g.box(0.052, 0.042, 0.062, 0x1b1c26, { at: [0, 0, 0] });
  for (let i = 0; i < 4; i++) g.box(0.03, 0.013, 0.014, 0xd99f74, { at: [-s * 0.026, 0.012 + (left ? 0.01 : 0), -0.024 + i * 0.0155], rot: [0, 0, s * 0.5] });
  g.box(0.014, 0.014, 0.045, 0xd99f74, { at: [s * 0.028, 0.02, -0.01] });
  const e = left ? [-0.16, -0.2, 0.3] : [0.13, -0.16, 0.34];
  g.tube([[0, -0.01, 0.02, 0.03], [e[0] * 0.3, e[1] * 0.3, e[2] * 0.3, 0.036], [...e, 0.055]], cloth, { seg: 7 });
  g.tube([[e[0] * 0.13, e[1] * 0.13, e[2] * 0.15, 0.038], [e[0] * 0.22, e[1] * 0.22, e[2] * 0.24, 0.04]], c, { seg: 7 });
  g.tube([[e[0] * 0.3, e[1] * 0.3, e[2] * 0.32, 0.041], [e[0] * 0.35, e[1] * 0.35, e[2] * 0.37, 0.042]], c, { seg: 7 });
  return g.build();
}

/* ---------- scenery, merged into a few big meshes ---------- */
const STRATA = [0xb5532f, 0xcd7340, 0xa3452b, 0xdd9355, 0xbb5d35, 0x934028].map(hex);
export function mesa(g, x, y, z, r, h, R, seg, levels, taper = 0.12) {
  const off = R() * 50, rings = [];
  for (let l = 0; l <= levels; l++) {
    const t = l / levels, ring = [], bulge = 1 - taper * t + (l % 2 ? 0.05 : -0.03);
    for (let k = 0; k < seg; k++) { const a = k / seg * 6.283, w = r * bulge * (1 + 0.16 * noise(Math.cos(a) * 1.4 + off, Math.sin(a) * 1.4 + t)); ring.push([x + Math.cos(a) * w, y + h * t + (l && l < levels ? (R() - 0.5) * h * 0.06 : 0), z + Math.sin(a) * w]); }
    rings.push(ring);
  }
  for (let l = 0; l < levels; l++) { const c = STRATA[(l + (off | 0)) % 6]; for (let k = 0; k < seg; k++) { const n = (k + 1) % seg; g.quad(rings[l][n], rings[l][k], rings[l + 1][k], rings[l + 1][n], shade(c, 0.9 + R() * 0.2)); } }
  const T = rings[levels]; for (let k = 0; k < seg; k++) g.tri([x, y + h, z], T[(k + 1) % seg], T[k], shade(hex(0xe5a766), 0.95 + R() * 0.1));
}
const GREEN = 0x4d8a45;
export function buildProp(g, p) {
  const R = rng((p.seed || 7) + 3), at = new THREE.Matrix4().makeRotationY(p.rot || 0).setPosition(p.x, p.y, p.z);
  g.xf = at;
  if (p.k === 'rock') { g.xf = null; mesa(g, p.x, p.y - 1, p.z, p.r, p.h + 1, R, 9, Math.max(3, Math.round(p.h * 1.4)), 0.08); }
  else if (p.k === 'cactus') {
    const h = p.h, col = (x, y, z) => shade(hex(GREEN), 0.72 + 0.5 * Math.abs(Math.sin(Math.atan2(z, x) * 4)) * 0.6 + y * 0.03);
    g.tube([[0, -0.4, 0, 0.3], [0, h * 0.5, 0, 0.34], [0, h - 0.3, 0, 0.3], [0, h, 0, 0.1]], col, { seg: 8 });
    const n = 1 + (R() * 2.9 | 0), a0 = R() * 6;
    for (let i = 0; i < n; i++) { const a = a0 + i * 2.4, c = Math.cos(a), s = Math.sin(a), y = h * (0.35 + R() * 0.2), u = h * (0.25 + R() * 0.2), d = 0.75; g.tube([[c * 0.2, y, s * 0.2, 0.17], [c * d, y + 0.05, s * d, 0.2], [c * (d + 0.08), y + u * 0.5, s * (d + 0.08), 0.2], [c * (d + 0.08), y + u, s * (d + 0.08), 0.06]], shade(hex(GREEN), 0.95), { seg: 7 }); }
    for (let i = 0; i < 3; i++) g.ball(0.09, 0xff5d8a, { at: [Math.cos(i * 2.1) * 0.12, h + 0.02, Math.sin(i * 2.1) * 0.12] }, 0);
  } else if (p.k === 'barrel') { const s = 0.28 + R() * 0.25; g.ball(s, (x, y, z) => shade(hex(0x5f9a48), 0.7 + 0.5 * Math.abs(Math.sin(Math.atan2(z, x) * 5))), { at: [0, s * 0.7, 0] }, 2); g.ball(s * 0.25, 0xffc531, { at: [0, s * 1.65, 0] }, 0); }
  else if (p.k === 'prickly') for (let i = 0; i < 6; i++) { const a = R() * 6.3, l = i < 3 ? 0 : 0.42; g.ball(0.26, shade(hex(0x5b9656), 0.85 + R() * 0.3), { at: [Math.cos(a) * 0.25, 0.24 + l, Math.sin(a) * 0.25], scale: [1, 1.2, 0.32], rot: [0, a, 0] }); if (l) g.ball(0.06, 0xe83e6d, { at: [Math.cos(a) * 0.25, 0.62 + l, Math.sin(a) * 0.25] }, 0); }
  else if (p.k === 'bush') for (let i = 0; i < 9; i++) { const a = i * 0.7 + R(), h = 0.4 + R() * 0.5, r = 0.35 + R() * 0.3; g.both([Math.cos(a + 0.12) * 0.05, 0, Math.sin(a + 0.12) * 0.05], [Math.cos(a - 0.12) * 0.09, 0, Math.sin(a - 0.12) * 0.09], [Math.cos(a) * r, h, Math.sin(a) * r], mix(hex(0xb99a4b), hex(0x8f7a3a), R())); }
  else if (p.k === 'pebble') for (let i = 0; i < 3; i++) g.ball(0.12 + R() * 0.22, STRATA[(R() * 6) | 0], { at: [R() * 1.2 - 0.6, 0.05, R() * 1.2 - 0.6], scale: [1.2, 0.7, 1], rot: [R(), R() * 3, 0] }, 0);
  else if (p.k === 'crate') { const s = p.s; g.box(s, s, s, 0xa06a35, { at: [0, s / 2, 0] }); const e = 0.1 * s; for (const a of [-1, 1]) { for (const b of [-1, 1]) { g.box(e, s * 1.03, e, 0x6d4420, { at: [a * (s - e) / 2 * 1.03, s / 2, b * (s - e) / 2 * 1.03] }); g.box(s * 1.03, e, e, 0x7d5029, { at: [0, s / 2 + a * (s - e) / 2 * 1.03, b * (s - e) / 2 * 1.03] }); g.box(e, e, s * 1.03, 0x7d5029, { at: [b * (s - e) / 2 * 1.03, s / 2 + a * (s - e) / 2 * 1.03, 0] }); } g.box(0.02, s * 0.35, s * 0.35, LACQ, { at: [a * s * 0.505, s / 2, 0], rot: [0.785, 0, 0] }); } }
  else if (p.k === 'wall') { const n = Math.round(p.len / 0.42); for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) { if (row === 2 && R() < 0.35) continue; const w = p.len * 2 / n; g.box(w * 0.97, 0.47, 0.74 + R() * 0.12, mix(hex(0xcfa271), hex(0xa5734a), R()), { at: [-p.len + w * (i + 0.5 + (row % 2) * 0.2 - 0.1), 0.2 + row * 0.46, 0], rot: [0, (R() - 0.5) * 0.08, 0] }); } }
  else if (p.k === 'lantern') { const c = 0x9a9086; g.box(0.7, 0.2, 0.7, c, { at: [0, 0.1, 0] }); g.cyl(0.17, 0.13, 0.75, c, { at: [0, 0.55, 0] }, 6); g.box(0.6, 0.12, 0.6, c, { at: [0, 0.96, 0] }); g.box(0.36, 0.34, 0.36, [2.2, 1.5, 0.6], { at: [0, 1.18, 0] }); for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(0.08, 0.36, 0.08, c, { at: [a * 0.19, 1.19, b * 0.19] }); g.cyl(0.62, 0.08, 0.34, 0x7d746c, { at: [0, 1.53, 0], rot: [0, 0.785, 0] }, 4); g.ball(0.09, c, { at: [0, 1.76, 0] }, 0); }
  else if (p.k === 'torii') {
    const red = 0xc8321f; for (const s of [-1, 1]) { g.cyl(0.36, 0.28, 5.3, red, { at: [s * 3, 2.65, 0], rot: [0, 0, s * 0.03] }, 10); g.cyl(0.46, 0.44, 0.6, 0x2a2426, { at: [s * 3.05, 0.2, 0] }, 10); }
    g.box(7.4, 0.36, 0.3, red, { at: [0, 4.2, 0] }); g.box(0.5, 0.75, 0.2, 0x2a2426, { at: [0, 4.75, 0] }); g.box(0.36, 0.55, 0.24, GOLD, { at: [0, 4.75, 0] });
    for (let i = -4; i < 4; i++) { const y = u => 5.35 + u * u * 0.028, a = i * 1.08, b = a + 1.08, q = (yy, hh, d, col) => { const A = [[a, y(a) + yy, -d], [b, y(b) + yy, -d], [b, y(b) + yy + hh, -d], [a, y(a) + yy + hh, -d]], B = A.map(v => [v[0], v[1], d]); g.quad(A[3], A[2], A[1], A[0], col); g.quad(B[0], B[1], B[2], B[3], col); g.quad(B[3], B[2], A[2], A[3], col); g.quad(A[0], A[1], B[1], B[0], col); if (i === -4) g.quad(B[0], B[3], A[3], A[0], col); if (i === 3) g.quad(A[1], A[2], B[2], B[1], col); }; q(0, 0.34, 0.24, red); q(0.34, 0.2, 0.36, 0x2a2426); }
  } else if (p.k === 'tower') {
    const st = () => mix(hex(0xc79a6b), hex(0x9c7048), R());
    for (let l = 0; l < 6; l++) for (let i = 0; i < 6; i++) for (let s = 0; s < 4; s++) { const o = -4 + (i + 0.5) * 8 / 6, a = s * Math.PI / 2, c = Math.cos(a), n = Math.sin(a); g.box(1.31, 0.645, 0.3, st(), { at: [o * c + 3.87 * n, l * 0.66 + 0.33, -o * n + 3.87 * c], rot: [0, a, 0] }); }
    g.box(8.3, 0.12, 8.3, 0x8a5a30, { at: [0, 3.95, 0] }); for (let i = 0; i < 8; i++) g.box(0.96, 0.04, 7.9, shade(hex(0xb07a45), 0.85 + R() * 0.3), { at: [-3.5 + i, 3.995, 0] });
    for (let i = 0; i < 10; i++) g.box(0.8, (i + 1) * 0.4, 2.8, st(), { at: [-4 - (10 - i) * 0.8 + 0.4, (i + 1) * 0.2, 0] });
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(0.36, 3.3, 0.36, 0xa32a1c, { at: [a * 3.6, 5.6, b * 3.6] });
    g.box(7.6, 0.24, 7.6, 0x7d1f17, { at: [0, 7.1, 0] });
    const e = 6, w = 0.6, eave = [[-e, 7.5, -e], [e, 7.5, -e], [e, 7.5, e], [-e, 7.5, e]], dip = [[0, 7.2, -5], [5, 7.2, 0], [0, 7.2, 5], [-5, 7.2, 0]], top = [[-w, 10, -w], [w, 10, -w], [w, 10, w], [-w, 10, w]];
    for (let i = 0; i < 4; i++) { const n = (i + 1) % 4, m = [(top[i][0] + top[n][0]) / 2, 10, (top[i][2] + top[n][2]) / 2], c = 0x33555c; g.tri(eave[i], top[i], dip[i], c); g.tri(dip[i], top[n], eave[n], shade(hex(c), 1.12)); g.tri(dip[i], top[i], top[n], shade(hex(c), 1.06)); g.tri(eave[i], dip[i], [0, 7.3, 0], 0x5b1a14); g.tri(dip[i], eave[n], [0, 7.3, 0], 0x5b1a14); void m; }
    g.box(1.5, 0.3, 1.5, 0x203a40, { at: [0, 10.05, 0] }); g.cyl(0.16, 0.03, 1.5, GOLD, { at: [0, 10.9, 0] }, 6);
    for (const s of [-1, 1]) { const x = s * 2.2; g.box(0.9, 2.2, 0.05, NINJA[s < 0 ? 0 : 1], { at: [x, 2.7, 4.1] }); g.box(1, 0.08, 0.08, GOLD, { at: [x, 3.82, 4.12] }); g.cyl(0.24, 0.24, 0.02, 0xf4ead2, { at: [x, 2.9, 4.14], rot: [Math.PI / 2, 0, 0] }, 10); }
  } else if (p.k === 'shrine') {
    g.box(6.8, 0.4, 5.2, 0x8c8278, { at: [0, 0.2, 0] }); g.box(6.2, 2.5, 4.6, 0xe6d3ae, { at: [0, 1.6, 0] });
    for (const a of [-1, 0, 1]) for (const b of [-1, 1]) g.box(0.26, 2.7, 0.26, LACQ, { at: [a * 3.05, 1.6, b * 2.3] });
    for (const b of [-1, 1]) { for (const a of [-1, 1]) { g.box(1.9, 1.7, 0.06, [1.5, 1.25, 0.85], { at: [a * 1.5, 1.6, b * 2.32] }); for (let i = -1; i <= 1; i++) g.box(0.06, 1.7, 0.1, 0x5a3520, { at: [a * 1.5 + i * 0.6, 1.6, b * 2.33] }); g.box(1.9, 0.06, 0.1, 0x5a3520, { at: [a * 1.5, 1.6, b * 2.33] }); } }
    g.box(7.6, 0.24, 6, 0x33555c, { at: [0, 2.98, 0] }); g.box(6.8, 0.12, 5.2, 0x46707a, { at: [0, 3.14, 0] }); for (const b of [-1, 1]) g.box(7.8, 0.1, 0.16, GOLD, { at: [0, 2.9, b * 3] });
  } else if (p.k === 'bones') {
    const b = 0xf0e4c6; g.tube(Array.from({ length: 9 }, (_, i) => [Math.sin(i * 0.5) * 0.8, 0.2 + Math.sin(i / 8 * Math.PI) * 0.9, -8 + i * 2, 0.32 - i * 0.025]), b, { seg: 6 });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = -5 + i * 1.7, w = 2.3 - Math.abs(i - 2) * 0.3; g.tube([[0, 0.9, z, 0.15], [s * w * 0.7, 2.5, z, 0.14], [s * w * 1.1, 1.6, z - 0.2, 0.11], [s * w * 0.95, -0.4, z - 0.3, 0.06]], shade(hex(b), 0.9 + R() * 0.15), { seg: 5 }); }
    g.ball(1, b, { at: [0, 0.7, -9.3], scale: [0.9, 0.8, 1.1] }); g.box(1, 0.55, 1.7, b, { at: [0, 0.45, -10.6] }); for (const s of [-1, 1]) { g.ball(0.26, 0x2a1a14, { at: [s * 0.62, 0.95, -9.9] }, 0); g.tube([[s * 0.5, 1.2, -9, 0.2], [s * 1.1, 2, -8.3, 0.14], [s * 1.2, 2.8, -7.4, 0.02]], 0xcdbb94, { seg: 5 }); for (let i = 0; i < 3; i++) g.add(new THREE.ConeGeometry(0.08, 0.35, 4), b, { at: [s * 0.42, 0.1, -11.2 + i * 0.4], rot: [Math.PI, 0, 0] }); }
  }
  g.xf = null;
}
// Mountains ringing the arena: scenery only.
export function rimGeo() {
  const g = new Geo(), R = rng(4242);
  for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + R() * 0.12, d = 92 + R() * 40, r = 8 + R() * 13, x = Math.cos(a) * d, z = Math.sin(a) * d; mesa(g, x, terrain(x, z) - 6, z, r, 24 + R() * 36, R, 9, 6, 0.3); }
  return g.build();
}
