// A map of rooms with floors above one another: its solid shapes, and how the dead find their way up and down its stairs.
// The map file says where things are and gets back what the rules ask of every map (school.js, zenith.js).
import { solid, colliders, STEP, insideTop, sees, around, setup } from './space.js';
// solid: rows of [kind, x, z, half width, half depth, bottom, top, turn, the door it is only there with]. deep: lower than anything. lid: a ceiling for bodies. inShell: where there can be floor at all
export function floorsOf({ SOLID, DOORS, WINDOWS, SHRINES, BOXES, NAV, deep, lid, inShell }) {
// kind: 0 solid, 1 floor or step (walked on, and drawn on the map of paths), 2 only bodies stop here, 3 bars: bodies stop, bullets pass, 4 roof
setup({ terrain: () => deep, doors: DOORS.length, radius: NAV.radius, lid });
const floors = new Set();
for (const [k, x, z, hx, hz, y0, y1, rot, need] of SOLID) { solid(false, x, z, 0, hx, hz, y0, y1, rot, { win: k === 2 || k === 3 || undefined, need }); if (k === 1) floors.add(colliders.at(-1)); }
const box = (x, z, hx, hz, y0, y1, rot, o) => solid(false, x, z, 0, hx, hz, y0, y1, rot, o);
for (const w of WINDOWS) box(w.x, w.z, 0.4, 0.95, w.y + 0.9, w.y + 2.5, 0, { win: true });
DOORS.forEach((d, i) => box(d.x, d.z, d.axis === 'x' ? d.w + 0.1 : 0.5, d.axis === 'x' ? 0.5 : d.w + 0.1, d.f, d.f + (d.late ? 4.2 : 3), 0, { door: i }));
for (const s of SHRINES) box(s.x, s.z, 0.42, 0.55, s.f, s.f + 2.1, 0);
BOXES.forEach((b, i) => { const q = Math.abs(Math.sin(b.rot)) > 0.5; box(b.x, b.z, q ? 0.5 : 0.95, q ? 0.95 : 0.5, b.f, b.f + 0.85, 0, { box: i }); });
const floorUnder = (x, z, y) => { let g = deep; for (const c of around(x, z)) if (c.y1 > g && c.y1 <= y + STEP && floors.has(c) && insideTop(c, x, z, 0.3)) g = c.y1; return g; };
// Standing up high on something that is not a floor, where nothing could reach you.
const perched = p => p.y - floorUnder(p.x, p.z, p.y) > 2.3;

/* ---------- navigation ---------- */
// One metre cells, and in every cell as many floors as there are above one another. Enemies walk downhill on the distance to the nearest
// player, up and down stairs, and step off a broken edge when that is the way.
const NC = NAV.w * NAV.h, first = new Int32Array(NC + 1), H = [], colOf = [], doorOf = [], boxOf = [];
const cellPos = n => [NAV.x0 + (colOf[n] % NAV.w) + 0.5, NAV.z0 + ((colOf[n] / NAV.w) | 0) + 0.5];
const free = (x, z, y, pad) => { let d = -1, b = -1; for (const k of around(x, z)) { if (k.y1 <= y + STEP || k.y0 >= y + 1.6) continue; if (k.door !== undefined) { if (insideTop(k, x, z, 0.3)) d = k.door; } else if (k.box !== undefined) { if (insideTop(k, x, z, pad)) b = k.box; } else if (insideTop(k, x, z, pad)) return null; } return [d, b]; };
for (let c = 0; c < NC; c++) {
  first[c] = H.length; const x = NAV.x0 + (c % NAV.w) + 0.5, z = NAV.z0 + ((c / NAV.w) | 0) + 0.5; if (!inShell(x, z)) continue;
  const tops = [...new Set(around(x, z).filter(k => floors.has(k) && insideTop(k, x, z, 0.1)).map(k => k.y1))].sort((a, b) => b - a); let last = 99;
  for (const y of tops) { if (last - y < 1.6) continue; const f = free(x, z, y, 0.38); if (!f) continue; const need = around(x, z).find(k => k.y1 === y && k.need !== undefined && floors.has(k) && insideTop(k, x, z, 0.1))?.need; H.push(y); colOf.push(c); doorOf.push(need ?? f[0]); boxOf.push(f[1]); last = y; }
}
first[NC] = H.length; const NN = H.length, walk = Float32Array.from(H), DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], to = new Int32Array(NN * 8).fill(-1);
const colAt = (c, dx, dz) => { const x = c % NAV.w + dx, z = (c / NAV.w | 0) + dz; return x < 0 || z < 0 || x >= NAV.w || z >= NAV.h ? -1 : z * NAV.w + x; }, level = (c, y, d) => { if (c < 0) return -1; for (let n = first[c]; n < first[c + 1]; n++) if (Math.abs(walk[n] - y) < d) return n; return -1; };
const open = (x, z, lo, hi) => !around(x, z).some(k => k.y1 > lo + 0.3 && k.y0 < hi + 0.4 && insideTop(k, x, z, 0.2));      // nothing to land on in between
for (let n = 0; n < NN; n++) for (let d = 0; d < 4; d++) {
  const c = colAt(colOf[n], DX[d], DZ[d]); if (c < 0) continue; const y = walk[n]; let m = level(c, y, 1.15); const [x, z] = cellPos(n), clear = q => free(x + DX[d] * q, z + DZ[d] * q, y, 0.2);
  if (m >= 0) { if (!free(x + DX[d] * 0.5, z + DZ[d] * 0.5, (y + walk[m]) / 2 + 0.15, 0.2)) m = -1; }                                             // a thin rail or wall between two cells
  else for (let k = first[c]; k < first[c + 1]; k++) if (walk[k] < y - 1.2 && walk[k] > y - 5.6 && open(...cellPos(k), walk[k], y) && clear(0.35) && clear(0.7) && clear(1)) { m = k; break; }      // the edge of a floor: down, never up
  to[n * 8 + d] = m;
}
for (let n = 0; n < NN; n++) for (let d = 4; d < 8; d++) { const a = to[n * 8 + (DX[d] > 0 ? 0 : 1)], b = to[n * 8 + (DZ[d] > 0 ? 2 : 3)], m = level(colAt(colOf[n], DX[d], DZ[d]), walk[n], 1.15); if (a >= 0 && b >= 0 && m >= 0 && Math.abs(walk[a] - walk[n]) < 1.15 && Math.abs(walk[b] - walk[n]) < 1.15) to[n * 8 + d] = m; }
const pre = Array.from({ length: NN }, () => []); for (let n = 0; n < NN; n++) for (let d = 0; d < 4; d++) if (to[n * 8 + d] >= 0) pre[to[n * 8 + d]].push(n);
// The floor you are on or falling to in that cell
function cellOf(x, z, y = 0) {
  const i = Math.floor(x - NAV.x0), j = Math.floor(z - NAV.z0); if (i < 0 || j < 0 || i >= NAV.w || j >= NAV.h) return -1; const c = j * NAV.w + i;
  for (let n = first[c]; n < first[c + 1]; n++) if (walk[n] <= y + 0.9) return n; return -1;
}
const walkable = (x, z, y = 0) => { const n = cellOf(x, z, y); return n >= 0 && y - walk[n] < 3; };
const queue = new Int32Array(NN + 1);
function flow(field, sources, open) {
  field.fill(1e9); let head = 0, tail = 0; const box = open >> DOORS.length;
  const add = (c, d) => { if (field[c] > d && (doorOf[c] < 0 || open >> doorOf[c] & 1) && (boxOf[c] < 0 || box !== boxOf[c] + 1)) { field[c] = d; queue[tail++] = c; return true; } return false; };
  for (const p of sources) {
    const py = p.y || 0, c = cellOf(p.x, p.z, py), under = c >= 0 && py - walk[c] < 9; if (under && py - walk[c] < 1.6 && (add(c, 0) || field[c] === 0)) continue;
    const y = py + 0.6; let hit = false; for (let r = 1; r <= 3 && !hit; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const n = cellOf(p.x + i, p.z + j, py); if (n < 0 || y - walk[n] > (under ? 2.2 : 5)) continue; const [x, z] = cellPos(n); if (sees(p.x, y, p.z, x, Math.max(y, walk[n] + 0.6), z, open) && add(n, r)) hit = true; }
    if (!hit && under) add(c, 0);      // on nothing and beside nothing: falling, so make for the floor below
  }
  while (head < tail) { const c = queue[head++], d = field[c] + 1; for (const q of pre[c]) add(q, d); }
  return field;
}
const newField = () => new Float32Array(NN);
const go = (n, x, z) => { const [px, pz] = cellPos(n), l = Math.hypot(px - x, pz - z) || 1; return [(px - x) / l, (pz - z) / l]; };
function downhill(field, x, z, at = 0) {                    // direction to walk, or null when unreachable
  const c = cellOf(x, z, at);
  if (c < 0 || at - walk[c] > 1.2) {                               // squeezed against something: make for the best cell beside this one
    let best = 1e8, b = -1; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = cellOf(x + i, z + j, at); if (n >= 0 && Math.abs(walk[n] - at) < 0.8 && field[n] < best) { best = field[n]; b = n; } } return b < 0 ? null : go(b, x, z);
  }
  let best = field[c], b = -1; for (let d = 0; d < 8; d++) { const n = to[c * 8 + d]; if (n < 0) continue; const f = field[n] + (d > 3 ? 0.41 : 0); if (f < best) { best = f; b = n; } }
  if (b < 0) return null; const v = go(b, x, z); if (walk[b] < walk[c] - 1.2) v[2] = 1; return v;      // third: this step is a drop
}
// For tests and tools: every place enemies can walk, and where it leads
const paths = () => ({ count: NN, walk, to, doorOf, boxOf });
return { perched, cellPos, cellOf, walkable, flow, newField, downhill, paths };
}
