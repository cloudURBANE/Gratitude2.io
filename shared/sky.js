// Where a dragon can be. Dragons are eleven metres long with a span of nearly fourteen, so they fly over whatever stands in the
// arena and only touch down where all of them fits.
import { TOPS } from './cliffs.js';
import { colliders, terrain, clamp, zoneOf, walkable } from './world.js';
const C = 1.5, N = 96, at = v => clamp(Math.floor(v / C + N / 2), 0, N - 1), mid = i => (i - N / 2 + 0.5) * C;
// The highest thing in every square: ground, solid things and everything drawn, gate arches and roofs too
const top = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = mid(i), z = mid(j); let h = Math.max((TOPS.charCodeAt(j * N + i) - 40) / 2, terrain(x, z)); if (h < 0.6) h = 0; top[j * N + i] = h; }
for (const c of colliders) { if (c.win || c.door !== undefined || c.cliff) continue; for (let j = at(c.z - c.br); j <= at(c.z + c.br); j++) for (let i = at(c.x - c.br); i <= at(c.x + c.br); i++) { const x = mid(i), z = mid(j), dx = x - c.x, dz = z - c.z, near = c.cyl ? Math.hypot(dx, dz) < c.r + 0.9 : Math.abs(dx * c.c - dz * c.s) < c.hx + 0.9 && Math.abs(dx * c.s + dz * c.c) < c.hz + 0.9; if (near) top[j * N + i] = Math.max(top[j * N + i], c.y1); } }
// The same map, widened so that one look at the middle of a dragon answers for all of it. Made when first asked for.
const wide = new Map();
export function clearance(x, z, r) {
  const n = Math.ceil(r / C - 0.25); let m = wide.get(n);
  if (!m) { m = new Float32Array(N * N); const disc = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.hypot(i, j) <= n + 0.3) disc.push([i, j]); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let h = 0; for (const [a, b] of disc) { const X = i + a, Z = j + b; if (X >= 0 && Z >= 0 && X < N && Z < N) h = Math.max(h, top[Z * N + X]); } m[j * N + i] = h; } wide.set(n, m); }
  return m[at(z) * N + at(x)];
}
// Landing places: feet and belly clear of anything solid, folded wings and tail clear of walls, trees and arches. The Mega Dragon is
// too big for any of them, so it perches on the two roofs that can carry it.
export const FOOT = 2.7, PADS = [], PERCHES = [{ x: 0, z: -9, y: 7.7, zone: 1 }, { x: 25.5, z: -9, y: clearance(25.5, -9, 2), zone: 2 }];
{
  const gap = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return c.cyl ? Math.hypot(dx, dz) - c.r : Math.hypot(Math.max(0, Math.abs(dx * c.c - dz * c.s) - c.hx), Math.max(0, Math.abs(dx * c.s + dz * c.c) - c.hz)); }, all = [];
  for (let x = -19; x < 35; x += 0.75) for (let z = -25; z < 25; z += 0.75) {
    if (!walkable(x, z) || zoneOf(x, z) === 0 || (z > 8.3 && x < 8.3)) continue; let room = 9; for (const c of colliders) if (c.y1 > 0.5) room = Math.min(room, gap(c, x, z) - (c.y1 > 2.2 ? 1.5 : 0)); if (room < FOOT) continue;
    let high = false; for (let j = at(z - 2.5); j <= at(z + 2.5); j++) for (let i = at(x - 2.5); i <= at(x + 2.5); i++) if (top[j * N + i] > 3) high = true; if (!high) all.push({ x, z, y: 0, r: room, zone: zoneOf(x, z) });
  }
  all.sort((a, b) => b.r - a.r); for (const p of all) if (PADS.every(q => Math.hypot(q.x - p.x, q.z - p.z) > 3.5)) PADS.push(p);
}
// Is there room to dive at (x, z) coming in along the direction dx, dz and climb out the other side?
export function lane(x, z, y, dx, dz, r) {
  for (let s = -16; s <= 16; s += 1) { const want = clearance(x + dx * s, z + dz * s, r); if (want > y + Math.max(0, Math.abs(s) - 2.5) * 0.8) return false; } return true;
}
// The hole blown in the bunker roof. It is the only way a dragon can get at someone inside.
export const HOLE = { x: 4, z: 16.1 };
