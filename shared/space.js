// What every map shares: sizes, small maths, solid shapes, and how bodies and rays meet them. Pure data and maths, no rendering,
// so the server and every phone work out exactly the same thing. A map fills in `colliders` and calls setup().
export let ARENA = 60;          // hard outer limit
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

// terrain: ground height under everything. doors: how many bits of the mask are doors. lid: a ceiling bodies cannot pass, where bullets can.
const set = { terrain: () => 0, doors: 3, lid: () => Infinity };
export const setup = o => { ARENA = o.radius ?? 60; Object.assign(set, o); };
// The mask says what stands where right now: one bit for every open door, and above them 1 + the spot the mystery box is at (0: nowhere).
// A collider can belong to a door, to a box spot, or be a blocker (win) that stops bodies but not bullets. need: it is only there while that door is open.
export const solids = (open, box) => (open & (1 << set.doors) - 1) | (box + 1) << set.doors;
export const colliders = [];
// Every shape has the same fields in the same order: rays ask hundreds of them at a time, and mixed shapes cost a phone five times the memory
export const solid = (cyl, x, z, r, hx, hz, y0, y1, rot, o = {}) => colliders.push({ cyl, x, z, r, hx, hz, y0, y1, c: Math.cos(rot), s: Math.sin(rot), br: cyl ? r : Math.hypot(hx, hz), win: o.win, door: o.door, need: o.need, box: o.box, stair: o.stair, cliff: o.cliff });

// Which colliders can matter at a spot, by 4 m square, filled in when first asked. Bodies ask thousands of times a second.
const squares = new Map(), NONE = [];
export function around(x, z) {
  if (!(Math.abs(x) < 120 && Math.abs(z) < 120)) return NONE; const i = Math.floor(x / 4), j = Math.floor(z / 4), k = i * 100 + j; let l = squares.get(k); if (l) return l;
  l = colliders.filter(c => { const r = c.br + 5; return Math.max(0, i * 4 - c.x, c.x - i * 4 - 4) < r && Math.max(0, j * 4 - c.z, c.z - j * 4 - 4) < r; }); squares.set(k, l); return l;
}
export const gone = (c, open) => c.need !== undefined ? (open >> c.need & 1) === 0 : c.door !== undefined ? (open >> c.door & 1) === 1 : c.box !== undefined && open >> set.doors !== c.box + 1;
export function insideTop(c, x, z, pad) {
  const dx = x - c.x, dz = z - c.z;
  if (c.cyl) return dx * dx + dz * dz < (c.r + pad) * (c.r + pad);
  return Math.abs(dx * c.c - dz * c.s) < c.hx + pad && Math.abs(dx * c.s + dz * c.c) < c.hz + pad;
}
// Highest thing underfoot that a body at height y can stand on.
export function ground(x, z, y, open = 0) {
  let g = set.terrain(x, z);
  for (const c of around(x, z)) if (c.y1 > g && c.y1 <= y + STEP && !c.win && c.door === undefined && insideTop(c, x, z, 0.15) && !gone(c, open)) g = c.y1;
  return g;
}
export function ceiling(x, z, y, open = 0) {
  let top = set.lid(x, z, y);
  for (const c of around(x, z)) if (c.y0 < top && c.y0 >= y && insideTop(c, x, z, 0) && !(c.need !== undefined && gone(c, open))) top = c.y0;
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
    if (oy + dy * u < set.terrain(ox + dx * u, oz + dz * u)) {
      let a = prev, b = u;
      for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (oy + dy * m < set.terrain(ox + dx * m, oz + dz * m)) b = m; else a = m; }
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
