// The arena. Pure data + maths, no rendering, so the server and every phone
// build exactly the same desert from the same seed.

export const ARENA = 60;          // players and snakes stay inside this radius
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
  let h = (1.7 * noise(x * 0.035 + 9, z * 0.035) + 0.5 * noise(x * 0.09, z * 0.09 + 4)) * smooth(20, 34, R);
  const t = smooth(59, 86, R + noise(x * 0.05, z * 0.05) * 5);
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

export const props = [];
export const colliders = [];
const cyl = (x, z, r, y0, y1) => colliders.push({ cyl: true, x, z, r, y0, y1, br: r });
function box(x, z, hx, hz, y0, y1, rot = 0) {
  colliders.push({ cyl: false, x, z, hx, hz, y0, y1, c: Math.cos(rot), s: Math.sin(rot), br: Math.hypot(hx, hz) });
}

(function layout() {
  const R = rng(77031);
  const taken = [];
  const free = (x, z, r) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r);
  const claim = (x, z, r) => taken.push([x, z, r]);

  // Watchtower: the sniper spot. Stairs up the west side, roof overhead.
  props.push({ k: 'tower', x: 0, z: -9, y: 0 });
  box(0, -9, 4, 4, -1, 4);
  for (let i = 0; i < 10; i++) box(-4 - (10 - i) * 0.8 + 0.4, -9, 0.4, 1.4, -1, (i + 1) * 0.4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 3.6, -9 + sz * 3.6, 0.2, 0.2, 4, 7.2);
  box(0, -9, 5, 5, 7.2, 7.7);
  claim(-3, -9, 11);

  // Gate the ninjas spawn behind.
  props.push({ k: 'torii', x: 0, z: 13, y: 0 });
  cyl(-3, 13, 0.38, -1, 5.6); cyl(3, 13, 0.38, -1, 5.6);
  claim(0, 9, 9);

  // Shrine with a flat roof you can double jump onto from the crate.
  props.push({ k: 'shrine', x: 18, z: -3, y: 0, rot: 0.3 });
  box(18, -3, 3.4, 2.6, -1, 3.2, 0.3);
  props.push({ k: 'crate', x: 14.2, z: 1.2, y: 0, s: 1.5, rot: 0.3 });
  box(14.2, 1.2, 0.75, 0.75, -1, 1.5, 0.3);
  claim(17, -2, 7);

  for (const [x, z] of [[-6, 3], [6, 3], [-7.5, 14], [7.5, 14]]) {
    props.push({ k: 'lantern', x, z, y: 0 }); cyl(x, z, 0.4, -1, 1.7); claim(x, z, 1.5);
  }

  // Dragon skeleton, half buried.
  const by = terrain(-31, 25);
  props.push({ k: 'bones', x: -31, z: 25, y: by, rot: 0.7 });
  claim(-31, 25, 10);

  // Broken walls for cover.
  for (const [x, z, rot, len] of [[-14, 11, 0.5, 3], [13, 19, -0.4, 3.4], [-20, -8, 1.3, 3], [25, 12, 1.1, 2.6], [8, -26, 0.1, 3.4], [-15, -27, -0.6, 3], [33, -14, 0.9, 3], [-38, -2, 1.5, 3.2], [-6, 34, 0.2, 3.4], [24, 37, -0.8, 3]]) {
    const y = terrain(x, z);
    props.push({ k: 'wall', x, z, y, rot, len });
    box(x, z, len, 0.4, y - 1, y + 1.35, rot); claim(x, z, len + 1);
  }
  for (const [x, z, s, rot] of [[-12, -4, 1.1, 0.2], [-11, -2.6, 0.8, 0.9], [10, 9, 1.1, 0.5], [-24, 6, 1.2, 0.1], [29, 24, 1.2, 0.7]]) {
    const y = terrain(x, z);
    props.push({ k: 'crate', x, z, y, s, rot }); box(x, z, s / 2, s / 2, y - 1, y + s, rot); claim(x, z, 1.5);
  }

  // Sandstone: some you hide behind, some you climb.
  let n = 0;
  for (let i = 0; i < 400 && n < 24; i++) {
    const a = R() * 6.283, d = 20 + R() * 37, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const r = 1.1 + R() * R() * 3.4, h = 1 + R() * 1.4 * r;
    if (!free(x, z, r + 2)) continue;
    const y = terrain(x, z);
    props.push({ k: 'rock', x, z, y, r, h, seed: (R() * 1e6) | 0 });
    cyl(x, z, r * 0.96, y - 2, y + h); claim(x, z, r); n++;
  }
  n = 0;
  for (let i = 0; i < 400 && n < 30; i++) {
    const a = R() * 6.283, d = 15 + R() * 43, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 2)) continue;
    const y = terrain(x, z), h = 2.6 + R() * 2.6;
    props.push({ k: 'cactus', x, z, y, h, seed: (R() * 1e6) | 0 });
    cyl(x, z, 0.42, y - 1, y + h); claim(x, z, 1); n++;
  }
  // Little stuff has no collider, so nobody snags on it.
  for (let i = 0; i < 90; i++) {
    const a = R() * 6.283, d = 11 + R() * 52, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!free(x, z, 0.8)) continue;
    props.push({ k: ['barrel', 'bush', 'pebble', 'prickly'][(R() * 4) | 0], x, z, y: terrain(x, z), seed: (R() * 1e6) | 0 });
  }
})();

function insideTop(c, x, z, pad) {
  const dx = x - c.x, dz = z - c.z;
  if (c.cyl) return dx * dx + dz * dz < (c.r + pad) * (c.r + pad);
  return Math.abs(dx * c.c - dz * c.s) < c.hx + pad && Math.abs(dx * c.s + dz * c.c) < c.hz + pad;
}
// Highest thing underfoot that a body at height y can stand on.
export function ground(x, z, y) {
  let g = terrain(x, z);
  for (const c of colliders) if (c.y1 > g && c.y1 <= y + STEP && insideTop(c, x, z, 0.15)) g = c.y1;
  return g;
}
export function ceiling(x, z, y) {
  let top = Infinity;
  for (const c of colliders) if (c.y0 < top && c.y0 >= y && insideTop(c, x, z, 0)) top = c.y0;
  return top;
}
// Slide a standing body out of walls. b = {x, y, z}
export function pushOut(b, r = BODY_R, h = BODY_H) {
  for (const c of colliders) {
    if (b.y + STEP >= c.y1 || b.y + h <= c.y0) continue;
    const dx = b.x - c.x, dz = b.z - c.z, far = c.br + r;
    if (dx * dx + dz * dz > far * far) continue;
    if (c.cyl) {
      const d = Math.hypot(dx, dz) || 0.001;
      b.x = c.x + dx / d * far; b.z = c.z + dz / d * far;
    } else {
      let lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c;
      const px = c.hx + r - Math.abs(lx), pz = c.hz + r - Math.abs(lz);
      if (px <= 0 || pz <= 0) continue;
      if (px < pz) lx += lx < 0 ? -px : px; else lz += lz < 0 ? -pz : pz;
      b.x = c.x + lx * c.c + lz * c.s; b.z = c.z - lx * c.s + lz * c.c;
    }
  }
  const R = Math.hypot(b.x, b.z);
  if (R > ARENA) { b.x *= ARENA / R; b.z *= ARENA / R; }
}

// Distance along a ray to the first solid thing, or max. d must be unit length.
export function raycast(ox, oy, oz, dx, dy, dz, max) {
  let best = max;
  for (const c of colliders) {
    const cx = c.x - ox, cz = c.z - oz, along = cx * dx + cz * dz;
    if (along < -c.br || along - c.br > best) continue;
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
      for (const [o, d, lo, hi] of [[lx, rx, -c.hx, c.hx], [oy, dy, c.y0, c.y1], [lz, rz, -c.hz, c.hz]]) {
        if (Math.abs(d) < 1e-7) { if (o < lo || o > hi) { hit = false; break; } continue; }
        let a = (lo - o) / d, b = (hi - o) / d; if (a > b) [a, b] = [b, a];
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
export function sees(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1;
  return raycast(ax, ay, az, dx / d, dy / d, dz / d, d) >= d - 0.05;
}
