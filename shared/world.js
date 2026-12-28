// The arena. Pure data + maths, no rendering, so the server and every phone
// build exactly the same desert from the same seed.

import { CLIFFS, CORES } from './cliffs.js';
export const ARENA = 60;          // hard outer limit
export const GRID = 112;          // terrain cells per side
export const SIZE = 200;          // terrain width in metres
export const STEP = 0.55;         // height a player walks up without jumping
export const BODY_R = 0.4;
export const BODY_H = 1.75;
export const EYE = 1.6;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, z) => {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, z) {     // smooth value noise, -1..1
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return (a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz) * 2 - 1;
}
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

function rawHeight(x, z) {
  const R = Math.hypot(x, z);
  let h = (1.7 * noise(x * 0.035 + 9, z * 0.035) + 0.5 * noise(x * 0.09, z * 0.09 + 4)) * smooth(42, 56, R);
  const t = smooth(52, 82, R + noise(x * 0.05, z * 0.05) * 5);
  const rise = t * (17 + 11 * noise(x * 0.022 + 3, z * 0.022));
  const shelf = Math.floor(rise / 4.5) * 4.5 + 4.5 * smooth(0.55, 1, (rise / 4.5) % 1);
  return h + lerp(rise, shelf, 0.75);
}

// Heights are baked to a grid once; collision reads the very same triangles that are drawn.
export const CELL = SIZE / GRID;
const N1 = GRID + 1;
export const heights = new Float32Array(N1 * N1);
for (let j = 0; j < N1; j++) for (let i = 0; i < N1; i++) heights[j * N1 + i] = rawHeight(i * CELL - SIZE / 2, j * CELL - SIZE / 2);

export function terrain(x, z) {
  const gx = clamp((x + SIZE / 2) / CELL, 0, GRID - 0.001), gz = clamp((z + SIZE / 2) / CELL, 0, GRID - 0.001);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * N1 + i;
  const a = heights[k], b = heights[k + 1], c = heights[k + N1], d = heights[k + N1 + 1];
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}

// ---------- the compound ----------
// Zone 0 is the bunker you start in. Zone 1 is the tower courtyard, zone 2 the bone canyon.
// `open` says what stands where right now: bits 0 to 2 are the gates that are open, the bits above
// are 1 + the spot the mystery box is at (0: nowhere). A collider can belong to a gate, to a box
// spot, or be a window blocker that stops bodies but not bullets.
export const props = [];
export const colliders = [], ridges = [];
export const solids = (open, box) => (open & 7) | (box + 1) << 3;
export const DOORS = [
  { x: 0, z: 8, axis: 'x', cost: 750, zones: [0, 1], name: 'the courtyard' },
  { x: 8, z: 14, axis: 'z', cost: 1000, zones: [0, 2], name: 'the bone canyon' },
  { x: 14, z: -14, axis: 'z', cost: 1250, zones: [1, 2], name: 'the canyon gate' },
];
// n points into the room. Skeletons appear at `out`, tear the boards off, climb through to `inn`.
export const WINDOWS = [
  { x: -8, z: 11.2, nx: 1, nz: 0 }, { x: -8, z: 16.8, nx: 1, nz: 0 }, { x: -4, z: 20, nx: 0, nz: -1 }, { x: 4, z: 20, nx: 0, nz: -1 },
].map(w => ({ ...w, out: [w.x - w.nx * 1.1, w.z - w.nz * 1.1], from: [w.x - w.nx * 3.1, w.z - w.nz * 3.1], inn: [w.x + w.nx * 1.1, w.z + w.nz * 1.1] }));
export const BOARDS = 5;
export const BURROWS = [
  [1, -16, -20], [1, -16.5, -1], [1, 9.5, -20.5], [1, 9, 3], [1, -17, -11], [1, -9, 4],
  [2, 30, -20], [2, 31, -4], [2, 18.5, -21], [2, 30.5, 19], [2, 15, 21], [2, 19, 0.5],
];
export const WALLBUYS = [
  { gun: 'shotgun', x: -1.6, z: 19.72, y: 1.6, rot: Math.PI, zone: 0 }, { gun: 'ar', x: 13.45, z: -5, y: 1.6, rot: -Math.PI / 2, zone: 1 },
  { gun: 'smg', x: 14.55, z: -8.5, y: 1.6, rot: Math.PI / 2, zone: 2 }, { gun: 'sniper', x: 0, z: -4.9, y: 1.6, rot: 0, zone: 1 },
];
export const SHRINES = [
  { perk: 3, x: 6.9, z: 9.3, rot: -Math.PI / 2, zone: 0 }, { perk: 0, x: -17.6, z: -16, rot: Math.PI / 2, zone: 1 }, { perk: 1, x: 32, z: -12, rot: -Math.PI / 2, zone: 2 }, { perk: 2, x: 11.2, z: -22.6, rot: 0, zone: 1 },
];
export const BOXES = [{ x: -15.6, z: -6, rot: Math.PI / 2 }, { x: 31.4, z: 9, rot: -Math.PI / 2 }, { x: 24, z: -22, rot: 0 }];
export const FORGE_AT = { x: 23.5, z: 11.6 };
export const TURRET_AT = { x: 0, y: 4, z: -6.6 };
export const SPAWN = { x: 0, z: 14 };

// Every shape has the same fields in the same order: rays ask hundreds of them at a time, and mixed shapes cost a phone five times the memory
const solid = (cyl, x, z, r, hx, hz, y0, y1, rot, o = {}) => colliders.push({ cyl, x, z, r, hx, hz, y0, y1, c: Math.cos(rot), s: Math.sin(rot), br: cyl ? r : Math.hypot(hx, hz), win: o.win, door: o.door, box: o.box, stair: o.stair, cliff: o.cliff });
const cyl = (x, z, r, y0, y1, o) => solid(true, x, z, r, r, r, y0, y1, 0, o);
const box = (x, z, hx, hz, y0, y1, rot = 0, o) => solid(false, x, z, 0, hx, hz, y0, y1, rot, o);
export const WALL_H = 3.3;
export const ROOF = [[-8.4, 2.6, 7.6, 20.4], [5.4, 8.4, 7.6, 20.4], [2.6, 5.4, 7.6, 14.6], [2.6, 5.4, 17.6, 20.4]];

(function layout() {
  const R = rng(77031), taken = [];
  const free = (x, z, r) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r), claim = (x, z, r) => taken.push([x, z, r]);
  // A straight wall along x or z with gaps. Gaps with a sill are windows, the rest are doorways.
  const wall = (axis, at, a, b, gaps, h, th, mat) => {
    const put = (u0, u1, y0, y1) => { if (u1 - u0 < 0.02) return; const m = (u0 + u1) / 2, l = (u1 - u0) / 2; axis === 'x' ? box(m, at, l, th, y0, y1) : box(at, m, th, l, y0, y1); props.push({ k: 'slab', mat, x: axis === 'x' ? m : at, z: axis === 'x' ? at : m, hx: axis === 'x' ? l : th, hz: axis === 'x' ? th : l, y0, y1, top: y1 >= h }); };
    let u = a;
    for (const [c, w, sill, lintel] of [...gaps].sort((p, q) => p[0] - q[0])) { put(u, c - w, -1, h); if (sill) put(c - w, c + w, -1, sill); put(c - w, c + w, lintel, h); u = c + w; }
    put(u, b, -1, h);
  };
  // Bunker
  const win = c => [c, 0.95, 0.95, 2.35], door = c => [c, 1.25, 0, 2.6];
  wall('x', 8, -8.25, 8.25, [door(0)], WALL_H, 0.25, 'plaster'); wall('x', 20, -8.25, 8.25, [win(-4), win(4)], WALL_H, 0.25, 'plaster');
  wall('z', -8, 8.25, 19.75, [win(11.2), win(16.8)], WALL_H, 0.25, 'plaster'); wall('z', 8, 8.25, 19.75, [door(14)], WALL_H, 0.25, 'plaster');
  wall('z', 14, -24, 7, [[-14, 1.5, 0, 3.2]], 4.2, 0.4, 'stone');
  for (const w of WINDOWS) box(w.x, w.z, w.nx ? 0.25 : 0.95, w.nx ? 0.95 : 0.25, 0.9, 2.4, 0, { win: true });
  DOORS.forEach((d, i) => box(d.x, d.z, d.axis === 'x' ? 1.5 : 0.45, d.axis === 'x' ? 0.45 : 1.5, -1, 3, 0, { door: i }));
  props.push({ k: 'bunker', x: 0, z: 14, y: 0 });
  // Roof slabs, with a hole blown through the south east corner
  for (const [x0, x1, z0, z1] of ROOF) box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, WALL_H, WALL_H + 0.28);
  // Canyon walls: overlapping rock stacks, so there is no gap to slip through
  const ridge = (x0, z0, x1, z1, r0 = 2.5) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3.1)); for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + R() * 0.7, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, h = 5 + R() * 5; ridges.push({ x, z, r }); cyl(x, z, CORES[ridges.length - 1] ?? r, -2, h); props.push({ k: 'rock', big: true, x, z, y: 0, r: r * 1.05, h, seed: (R() * 1e6) | 0 }); claim(x, z, r); } };
  ridge(-21, 8.6, -21, -25); ridge(-21, -26.6, 36, -26.6); ridge(36.6, -26, 36.6, 26); ridge(36, 26.6, 11, 26.6);
  ridge(-20.6, 9.6, -11.4, 9.6, 1.6); ridge(-15.2, 13, -15.2, 27); ridge(-13, 27, 9, 27); ridge(9.6, 6, 12.6, 6, 1.5);
  // The rock face itself, traced from what is drawn. The stacks above are only what is behind it.
  for (const [x0, z0, x1, z1] of CLIFFS) { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = -dz / l * 0.3, nz = dx / l * 0.3; box((x0 + x1) / 2 + nx, (z0 + z1) / 2 + nz, l / 2, 0.3, -2, 7, -Math.atan2(dz, dx), { cliff: true }); }
  // Watchtower
  props.push({ k: 'tower', x: 0, z: -9, y: 0 });
  box(0, -9, 4, 4, -1, 4, 0, { stair: true });
  for (let i = 0; i < 10; i++) box(-4 - (10 - i) * 0.8 + 0.4, -9, 0.4, 1.4, -1, (i + 1) * 0.4, 0, { stair: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 3.6, -9 + sz * 3.6, 0.2, 0.2, 4, 7.2);
  box(0, -9, 5, 5, 7.2, 7.7); claim(-4, -9, 9.5); for (const [r, h] of [[4.5, 8.2], [3.6, 8.8], [2.6, 9.4], [1.5, 10.2], [0.5, 11.4]]) box(0, -9, r, r, 7.6, h);      // the roof rises to a point
  props.push({ k: 'torii', x: 0, z: 2.6, y: 0 }); cyl(-3, 2.6, 0.38, -1, 5.6); cyl(3, 2.6, 0.38, -1, 5.6); claim(-3, 2.6, 1.4); claim(3, 2.6, 1.4); claim(0, 5, 3.4);
  // Shrine building and the skeleton in the canyon
  props.push({ k: 'shrine', x: 25.5, z: -9, y: 0, rot: 0.2 }); box(25.5, -9, 3.4, 2.6, -1, 3.2, 0.2); box(25.5, -9, 3.4, 1.4, 3, 4, 0.2); box(25.5, -9, 3.4, 0.4, 3.9, 4.5, 0.2); claim(25.5, -9, 5.2);
  props.push({ k: 'bones', x: 23.5, z: 21.5, y: 0, rot: 0 }); claim(23.5, 16, 8); cyl(23.5, 11.4, 1.1, -1, 1.7); cyl(23.5, 12.2, 0.95, -1, 1.5);
  for (let i = 0; i < 8; i++) { const c = 23.5 + Math.sin((i + 0.5) * 0.6) * 0.5; box(c, 15.75 + i * 1.5, 0.3, 0.76, -1, 0.75); }
  for (const s of SHRINES) { box(s.x, s.z, Math.abs(Math.sin(s.rot)) > 0.5 ? 0.4 : 0.55, Math.abs(Math.sin(s.rot)) > 0.5 ? 0.55 : 0.4, -1, 2.1); props.push({ k: 'perk', ...s, y: 0 }); claim(s.x, s.z, 2.4); }
  BOXES.forEach((b, i) => { const q = Math.abs(Math.sin(b.rot)) > 0.5; box(b.x, b.z, q ? 0.5 : 0.95, q ? 0.95 : 0.5, -1, 0.85, 0, { box: i }); claim(b.x, b.z, 2.6); });
  for (const w of WALLBUYS) claim(w.x, w.z, 1.8);
  for (const d of DOORS) claim(d.x, d.z, 3.2);
  for (const b of BURROWS) claim(b[1], b[2], 1.8);
  for (const [x, z] of [[-5.6, 5.4], [5.6, 5.4], [18, 5.5]]) { props.push({ k: 'lantern', x, z, y: 0 }); cyl(x, z, 0.4, -1, 1.7); claim(x, z, 1.5); }
  // Bunker clutter, cover outside
  for (const [k, x, z, s, rot] of [['crate', -6.9, 9.2, 1.1, 0.1], ['crate', -6.8, 14, 0.8, 0.5], ['barrel', 7.1, 18.9, 0, 0], ['barrel', 6.2, 19.2, 0, 1], ['crate', 1.6, 19, 0.9, 0.2], ['crate', 9, -3, 1.2, 0.3], ['crate', 10.2, -2.2, 0.8, 0.9], ['barrel', 11.6, 0.2, 0, 0], ['crate', 19, 12, 1.2, 0.5], ['barrel', 17.6, 11.4, 0, 2], ['crate', 32.6, 2, 1.1, 0.2]]) {
    props.push({ k, x, z, y: 0, s, rot }); k === 'crate' ? box(x, z, s / 2, s / 2, -1, s, rot) : cyl(x, z, 0.34, -1, 0.95); claim(x, z, 1.2);
  }
  for (const [x, z, rot, len] of [[-13, 1.5, 0.4, 1.8], [7.5, -16, -0.3, 2.2], [-10, -20, 0.1, 2.2], [20, -15.5, 0.8, 2], [28, 3, -0.4, 2.2], [15.5, 15.8, 1.4, 1.5]]) { props.push({ k: 'wall', x, z, y: 0, rot, len }); box(x, z, len, 0.4, -1, 1.25, rot); claim(x, z, len + 0.8); }
  const inside = (x, z) => (x > -17.5 && x < 11.5 && z < 5 && z > -23) || (x > 17 && x < 33 && z > -23 && z < 23);
  let n = 0;
  for (let i = 0; i < 500 && n < 9; i++) { const x = -18 + R() * 52, z = -23 + R() * 46, r = 0.7 + R() * 0.8; if (!inside(x, z) || !free(x, z, r + 1.5)) continue; const h = 0.8 + R() * 1.2; props.push({ k: 'rock', x, z, y: 0, r, h, seed: (R() * 1e6) | 0 }); cyl(x, z, r * 0.96, -2, h); claim(x, z, r); n++; }
  n = 0;
  for (let i = 0; i < 700 && n < 12; i++) { const x = -18 + R() * 52, z = -23 + R() * 46; if (!inside(x, z) || !free(x, z, 1.7)) continue; const h = 2.6 + R() * 2.2; props.push({ k: 'cactus', x, z, y: 0, h, seed: (R() * 1e6) | 0 }); cyl(x, z, 0.42, -1, h); claim(x, z, 1); n++; }
  for (let i = 0; i < 26; i++) { const a = R() * 6.283, d = 47 + R() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d; props.push({ k: 'cactus', far: true, x, z, y: terrain(x, z), h: 3 + R() * 3, seed: (R() * 1e6) | 0 }); }
  for (let i = 0; i < 130; i++) { const x = -19 + R() * 54, z = -24 + R() * 49; if (!inside(x, z) || !free(x, z, 0.5)) continue; props.push({ k: ['bush', 'pebble', 'pebble', 'prickly'][(R() * 4) | 0], x, z, y: 0, seed: (R() * 1e6) | 0 }); }
})();

// Which colliders can matter at a spot, by 4 m square, filled in when first asked. Bodies ask thousands of times a second.
const squares = new Map(), NONE = [];
function around(x, z) {
  if (!(Math.abs(x) < 120 && Math.abs(z) < 120)) return NONE; const i = Math.floor(x / 4), j = Math.floor(z / 4), k = i * 100 + j; let l = squares.get(k); if (l) return l;
  l = colliders.filter(c => { const r = c.br + 5; return Math.max(0, i * 4 - c.x, c.x - i * 4 - 4) < r && Math.max(0, j * 4 - c.z, c.z - j * 4 - 4) < r; }); squares.set(k, l); return l;
}
const gone = (c, open) => c.door !== undefined ? (open >> c.door & 1) === 1 : c.box !== undefined && open >> 3 !== c.box + 1;
function insideTop(c, x, z, pad) {
  const dx = x - c.x, dz = z - c.z;
  if (c.cyl) return dx * dx + dz * dz < (c.r + pad) * (c.r + pad);
  return Math.abs(dx * c.c - dz * c.s) < c.hx + pad && Math.abs(dx * c.s + dz * c.c) < c.hz + pad;
}
// Highest thing underfoot that a body at height y can stand on.
export function ground(x, z, y, open = 0) {
  let g = terrain(x, z);
  for (const c of around(x, z)) if (c.y1 > g && c.y1 <= y + STEP && !c.win && c.door === undefined && insideTop(c, x, z, 0.15) && !gone(c, open)) g = c.y1;
  return g;
}
export function ceiling(x, z, y) {
  // The hole in the bunker roof lets light and bullets through, not ninjas: climbing out would skip the gates
  let top = y <= WALL_H && x > -8.4 && x < 8.4 && z > 7.6 && z < 20.4 ? WALL_H : Infinity;
  for (const c of around(x, z)) if (c.y0 < top && c.y0 >= y && insideTop(c, x, z, 0)) top = c.y0;
  return top;
}
// Slide a standing body out of walls. b = {x, y, z}
// The body is round and the deepest contact goes first. Taken one by one in list order, the end of the next stretch of a
// flat wall would shove you back the way you came, and corners would catch on nothing.
export function pushOut(b, open = 0, r = BODY_R, h = BODY_H) {
  const list = around(b.x, b.z);
  for (let pass = 0; pass < 6; pass++) {
    let deep = 1e-4, nx = 0, nz = 0;
    for (const c of list) {
      const dx = b.x - c.x, dz = b.z - c.z, far = c.br + r; if (dx * dx + dz * dz > far * far || b.y + STEP >= c.y1 || b.y + h <= c.y0 || gone(c, open)) continue;
      if (c.cyl) { const d = Math.hypot(dx, dz) || 0.001; if (far - d > deep) { deep = far - d; nx = dx / d; nz = dz / d; } continue; }
      const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, qx = lx - clamp(lx, -c.hx, c.hx), qz = lz - clamp(lz, -c.hz, c.hz), d = Math.hypot(qx, qz); let ux, uz, w;
      if (d > 1e-6) { w = r - d; ux = qx / d; uz = qz / d; } else { const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz); ux = px < pz ? (lx < 0 ? -1 : 1) : 0; uz = px < pz ? 0 : lz < 0 ? -1 : 1; w = r + Math.min(px, pz); }
      if (w > deep) { deep = w; nx = ux * c.c + uz * c.s; nz = uz * c.c - ux * c.s; }
    }
    if (!nx && !nz) break; b.x += nx * deep; b.z += nz * deep;
  }
  const R = Math.hypot(b.x, b.z);
  if (R > ARENA) { b.x *= ARENA / R; b.z *= ARENA / R; }
}

// Distance along a ray to the first solid thing, or max. d must be unit length.
export function raycast(ox, oy, oz, dx, dy, dz, max, open = 0) {
  let best = max; const flat = dx * dx + dz * dz + 1e-9;
  for (const c of colliders) {
    if (c.win || gone(c, open)) continue;
    const cx = c.x - ox, cz = c.z - oz, along = cx * dx + cz * dz;
    if (along < -c.br || along - c.br > best) continue;
    const wide = cx * dz - cz * dx; if (wide * wide > c.br * c.br * flat) continue;      // passes it by: most of them, so ask this first
    if (c.cyl) {
      const a = dx * dx + dz * dz;
      if (a > 1e-6) {
        const disc = along * along - a * (cx * cx + cz * cz - c.r * c.r);
        if (disc < 0) continue;
        const t = (along - Math.sqrt(disc)) / a, y = oy + dy * t;
        if (t > 0 && t < best && y > c.y0 && y < c.y1) best = t;
      }
      if (dy < 0 && oy > c.y1) {
        const t = (c.y1 - oy) / dy, x = ox + dx * t - c.x, z = oz + dz * t - c.z;
        if (t < best && x * x + z * z < c.r * c.r) best = t;
      }
    } else {
      const lx = -cx * c.c + cz * c.s, lz = -cx * c.s - cz * c.c;
      const rx = dx * c.c - dz * c.s, rz = dx * c.s + dz * c.c;
      let t0 = 0, t1 = best, hit = true;
      for (let k = 0; k < 3; k++) {
        const o = k === 0 ? lx : k === 1 ? oy : lz, d = k === 0 ? rx : k === 1 ? dy : rz, lo = k === 0 ? -c.hx : k === 1 ? c.y0 : -c.hz, hi = k === 0 ? c.hx : k === 1 ? c.y1 : c.hz;
        if (Math.abs(d) < 1e-7) { if (o < lo || o > hi) { hit = false; break; } continue; }
        let a = (lo - o) / d, b = (hi - o) / d; if (a > b) { const q = a; a = b; b = q; }
        if (a > t0) t0 = a; if (b < t1) t1 = b;
        if (t0 > t1) { hit = false; break; }
      }
      if (hit && t0 > 0) best = t0;
    }
  }
  let prev = 0;
  for (let t = 0.7; prev < best; t += 0.7 + t * 0.012) {
    const u = Math.min(t, best);
    if (oy + dy * u < terrain(ox + dx * u, oz + dz * u)) {
      let a = prev, b = u;
      for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (oy + dy * m < terrain(ox + dx * m, oz + dz * m)) b = m; else a = m; }
      return b;
    }
    if (u >= best || (dy > 0 && oy + dy * u > 45)) break;
    prev = u;
  }
  return best;
}
export function sees(ax, ay, az, bx, by, bz, open = 0) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1;
  return raycast(ax, ay, az, dx / d, dy / d, dz / d, d, open) >= d - 0.05;
}

/* ---------- navigation ---------- */
// One metre cells. Enemies walk downhill on the distance-to-nearest-player field,
// which is what makes them round corners and bunch up through doorways.
export const NAV = { x0: -23, z0: -28, w: 62, h: 56 };
const NC = NAV.w * NAV.h, walk = new Float32Array(NC), doorOf = new Int8Array(NC).fill(-1), boxOf = new Int8Array(NC).fill(-1);
export const cellOf = (x, z) => { const i = Math.floor(x - NAV.x0), j = Math.floor(z - NAV.z0); return i < 0 || j < 0 || i >= NAV.w || j >= NAV.h ? -1 : j * NAV.w + i; };
export const cellPos = c => [NAV.x0 + (c % NAV.w) + 0.5, NAV.z0 + ((c / NAV.w) | 0) + 0.5];
for (let c = 0; c < NC; c++) {
  const [x, z] = cellPos(c); let y = 0;
  for (const k of colliders) if (k.stair && k.y1 > y && insideTop(k, x, z, 0.1)) y = k.y1;      // only the tower steps lead up; crates and rocks are obstacles
  for (const k of colliders) { if (k.y1 <= y + STEP || k.y0 >= y + 1.6) continue; if (k.door !== undefined) { if (insideTop(k, x, z, 0.3)) doorOf[c] = k.door; } else if (k.box !== undefined) { if (insideTop(k, x, z, 0.38)) boxOf[c] = k.box; } else if (insideTop(k, x, z, 0.38)) { y = NaN; break; } }
  walk[c] = y;
}
const queue = new Int32Array(NC);
export function flow(field, sources, open) {
  field.fill(1e9); let head = 0, tail = 0;
  const add = (c, d) => { if (c >= 0 && field[c] > d && walk[c] === walk[c] && (doorOf[c] < 0 || open >> doorOf[c] & 1) && (boxOf[c] < 0 || open >> 3 !== boxOf[c] + 1)) { field[c] = d; queue[tail++] = c; return true; } return false; };
  for (const p of sources) {
    const c = cellOf(p.x, p.z); if (c < 0 || add(c, 0) || field[c] === 0) continue;
    // On top of a rock or tight against a wall: start from the nearest open cells they can see, never through the wall
    const y = (p.y || 0) + 0.6; for (let r = 1, hit = false; r <= 3 && !hit; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const n = cellOf(p.x + i, p.z + j); if (n < 0 || !(walk[n] >= 0)) continue; const [x, z] = cellPos(n); if (sees(p.x, y, p.z, x, Math.max(y, walk[n] + 0.6), z, open) && add(n, r)) hit = true; }
  }
  while (head < tail) { const c = queue[head++], x = c % NAV.w, d = field[c] + 1, y = walk[c]; if (x < NAV.w - 1 && Math.abs(walk[c + 1] - y) < 0.9) add(c + 1, d); if (x > 0 && Math.abs(walk[c - 1] - y) < 0.9) add(c - 1, d); if (c < NC - NAV.w && Math.abs(walk[c + NAV.w] - y) < 0.9) add(c + NAV.w, d); if (c >= NAV.w && Math.abs(walk[c - NAV.w] - y) < 0.9) add(c - NAV.w, d); }
  return field;
}
export const newField = () => new Float32Array(NC);
export function downhill(field, x, z, at = 0) {                    // direction to walk, or null when unreachable
  const c = cellOf(x, z); if (c < 0) return null; let best = field[c], bx = 0, bz = 0; const cx = c % NAV.w, on = walk[c] >= 0, y = on ? walk[c] : at;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if ((!dx && !dz) || cx + dx < 0 || cx + dx >= NAV.w) continue; const n = c + dx + dz * NAV.w; if (n < 0 || n >= NC) continue;
    if (dx && dz && (field[c + dx] > 1e8 || field[c + dz * NAV.w] > 1e8)) continue;      // never cut a corner
    if (Math.abs(walk[n] - y) > (on ? 0.9 : STEP)) continue;
    const f = field[n] + (dx && dz ? 0.41 : 0); if (f < best) { best = f; bx = dx; bz = dz; }
  }
  if (!bx && !bz) return null; const [px, pz] = cellPos(c + bx + bz * NAV.w), l = Math.hypot(px - x, pz - z) || 1; return [(px - x) / l, (pz - z) / l];
}
export const walkable = (x, z) => { const c = cellOf(x, z); return c >= 0 && walk[c] === walk[c]; };
export function zoneOf(x, z) { return x > -8.3 && x < 8.3 && z > 8 && z < 20.3 ? 0 : x > 14 || (x > 8 && z > 7) ? 2 : 1; }
export const zoneOpen = (z, open) => { if (z === 0) return true; const a = open & 1, b = open & 2, c = open & 4; return z === 1 ? !!(a || (b && c)) : !!(b || (a && c)); };
// Is this somewhere a player may be, given which gates are open? The yard behind the bunker is reached through the canyon.
export function allowed(x, z, open) {
  if (zoneOf(x, z) === 0) return true;
  if (x < -21 || x > 36.6 || z < -26.6 || z > 26.6 || (x < -15.2 && z > 9.6)) return false;
  return zoneOpen(z > 8.3 && x < 8.3 ? 2 : zoneOf(x, z), open);
}
// Standing up high on something other than the tower, where nothing could reach you.
export const perched = p => p.y > 2.3 && !(Math.abs(p.x) < 5.2 && Math.abs(p.z + 9) < 5.2) && !(p.x > -12.4 && p.x < 0 && Math.abs(p.z + 9) < 1.8);
