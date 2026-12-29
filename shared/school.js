// The mountain school: a map of rooms on several floors round a snowed-in yard. It has the same exports as world.js, which is the
// bunker, and the build puts this file in its place for the game at /frostbell/ (tools/maps.mjs). The walls, floors and stairs come
// from tools/school/shell.py by way of school-solid.js. x is east, z is south, y is up.
import { SOLID } from './school-solid.js';
import { setup, solid, colliders, STEP, clamp, insideTop, sees, around, gone } from './space.js';
export * from './space.js';

/* ---------- the rooms ---------- */
export const CLASS = 0, LIBRARY = 1, DORM = 2, ROPES = 3, HALL = 4, CHAPEL = 5, INFIRMARY = 6, REFECTORY = 7, VAULT = 8, YARD = 9, BRIDGE = 10;
// f: the floor the thing stands on. late: shut until round 10, and then it opens by itself.
export const DOORS = [
  { x: -28, z: 3.7, axis: 'x', cost: 750, zones: [CLASS, LIBRARY], name: 'the library' },
  { x: -29.4, z: 15.45, axis: 'z', cost: 1250, zones: [CLASS, VAULT], name: 'the vault stairs' },
  { x: -24.2, z: 3.7, axis: 'x', f: 4.8, w: 1, cost: 1000, zones: [LIBRARY, DORM], name: 'the dormitory' },
  { x: -28, z: -13.3, axis: 'x', cost: 1000, zones: [LIBRARY, ROPES], name: 'the bell tower' },
  { x: -12.9, z: -21.5, axis: 'z', f: 1.4, w: 1.4, cost: 1250, zones: [ROPES, HALL], name: 'the great hall' },
  { x: 12.3, z: -23, axis: 'z', f: 1.4, w: 1.4, cost: 1250, zones: [HALL, CHAPEL], name: 'the chapel' },
  { x: 28, z: -18.4, axis: 'x', f: 1.4, cost: 1000, zones: [CHAPEL, INFIRMARY], name: 'the infirmary' },
  { x: 28, z: 0.3, axis: 'x', cost: 1000, zones: [INFIRMARY, REFECTORY], name: 'the refectory' },
  { x: 29.4, z: 15.45, axis: 'z', cost: 1250, zones: [REFECTORY, VAULT], name: 'the vault stairs' },
  { x: -22.4, z: -8, axis: 'z', f: 4.8, w: 1.1, cost: 1250, zones: [LIBRARY, BRIDGE], name: 'the bridge' },
  { x: 22.4, z: -8, axis: 'z', f: 4.8, w: 1.1, cost: 1250, zones: [BRIDGE, INFIRMARY], name: 'the bridge' },
  { x: 4, z: -16, axis: 'x', f: 1.4, late: 1, cost: 0, zones: [HALL, YARD], name: 'the great doors' },
  { x: -22.4, z: -5, axis: 'z', late: 1, cost: 0, zones: [LIBRARY, YARD], name: 'the west gate' },
  { x: 22.4, z: 6.75, axis: 'z', late: 1, w: 2.2, cost: 0, zones: [REFECTORY, YARD], name: 'the breach' },
].map(d => ({ w: 1.3, f: 0, ...d }));
const LATE = DOORS.reduce((m, d, i) => m | (d.late ? 1 << i : 0), 0);
// n points into the room. Skeletons appear at `from`, tear the boards off at `out` and climb through to `inn`.
export const WINDOWS = [
  { x: -22.4, z: 11.5, nx: -1, nz: 0, zone: CLASS }, { x: -22.4, z: 7.5, nx: -1, nz: 0, zone: CLASS }, { x: -33.25, z: 12.4, nx: 1, nz: 0, zone: CLASS },
  { x: -22.4, z: -0.8, nx: -1, nz: 0, zone: LIBRARY }, { x: -22.4, z: -9.2, nx: -1, nz: 0, zone: LIBRARY },
  { x: 22.4, z: -4, nx: 1, nz: 0, zone: INFIRMARY }, { x: 22.4, z: -11, nx: 1, nz: 0, zone: INFIRMARY },
].map(w => ({ ...w, y: 0, f: 0, out: [w.x - w.nx * 1.1, w.z], from: [w.x - w.nx * 3.1, w.z], inn: [w.x + w.nx * 1.1, w.z] }));
export const BOARDS = 5;
// zone, x, z, floor
export const BURROWS = [
  [LIBRARY, -28.4, -4.5, 0], [ROPES, -30.3, -21.5, 0], [ROPES, -17.5, -18.6, 0], [HALL, -6.5, -24.6, 1.4], [HALL, 6.5, -24.5, 1.4], [CHAPEL, 17.5, -28, 1.4], [CHAPEL, 25.8, -20.2, 1.4], [INFIRMARY, 30.8, -14.2, 0],
  [REFECTORY, 25.6, 11.8, 0], [REFECTORY, 30.4, 8, 0], [VAULT, -8, 4.8, -5], [VAULT, 8, 4.8, -5], [VAULT, 0, 15.6, -5], [YARD, -16, 13, 0], [YARD, 14, 13, 0], [YARD, 17, -6, 0], [YARD, -15, -9, 0], [YARD, 3, 14, 0],
];
export const WALLBUYS = [
  { gun: 'shotgun', x: -32.96, z: 9, f: 0, rot: Math.PI / 2, zone: CLASS }, { gun: 'ar', x: 11.96, z: -27.2, f: 1.4, rot: -Math.PI / 2, zone: HALL },
  { gun: 'smg', x: -31.2, z: -12.96, f: 0, rot: 0, zone: LIBRARY }, { gun: 'sniper', x: -22.84, z: 9.5, f: 4.8, rot: -Math.PI / 2, zone: DORM },
].map(w => ({ ...w, y: w.f + 1.55 }));
export const SHRINES = [
  { perk: 3, x: -32.4, z: 5, f: 0, rot: Math.PI / 2, zone: CLASS }, { perk: 0, x: 32.3, z: -20, f: 1.4, rot: -Math.PI / 2, zone: CHAPEL }, { perk: 1, x: 23.4, z: -12.4, f: 4.8, rot: Math.PI / 2, zone: INFIRMARY }, { perk: 2, x: -32.4, z: 16.4, f: 4.8, rot: Math.PI / 2, zone: DORM },
];
export const BOXES = [{ x: -32.3, z: -8, f: 0, rot: Math.PI / 2, zone: LIBRARY }, { x: -7.5, z: -29.3, f: 1.4, rot: 0, zone: HALL }, { x: 32.3, z: 3, f: 0, rot: -Math.PI / 2, zone: REFECTORY }, { x: -24.2, z: 16.7, f: 4.8, rot: Math.PI, zone: DORM }];
export const FORGE_AT = { x: 0, z: 10, f: -5 };
export const TURRET_AT = { x: -17.5, y: 6.4, z: -18.2, yaw: Math.PI };
export const SPAWN = { x: -28, y: 0, z: 9, yaw: 0 };
export const START = CLASS, LEVELS = true;

export function zoneOf(x, z, y = 0) {
  const n = -z;
  if (y > 4 && Math.abs(x) <= 22.4 && n > 6.2 && n < 9.8) return BRIDGE;
  if (n < -2.4 && (y < -0.6 || (n < -13.6 && y < 4.4 && Math.abs(x) < 29.4 && Math.abs(x) > 22))) return VAULT;
  if (x < -22.4 || (x < -13 && n > 16.4)) return x > -22.4 ? (y > 5.9 ? HALL : ROPES) : n < -3.7 ? (y > 4.3 ? DORM : CLASS) : n < 13.3 ? LIBRARY : ROPES;
  if (n > 18.4) return x < 12.3 ? HALL : CHAPEL;
  if (x > 22.4) return n > -0.3 ? INFIRMARY : REFECTORY;
  return n > 16 && x > -0.5 && x < 8.5 ? HALL : YARD;
}
// A room is open when open doors lead there from the classroom.
let zo = -1, zm = 0;
export function zoneOpen(z, open) {
  if (open !== zo) { zo = open; zm = 1; for (let k = 0; k < 11; k++) DOORS.forEach((d, i) => { if (open >> i & 1 && (zm >> d.zones[0] & 1 || zm >> d.zones[1] & 1)) zm |= 1 << d.zones[0] | 1 << d.zones[1]; }); }
  return (zm >> z & 1) === 1;
}
const inShell = (x, z) => x > -33.3 && x < 33.3 && z > -30.3 && z < 18.3;
export const allowed = (x, z, open, y = 0) => inShell(x, z) && zoneOpen(zoneOf(x, z, y), open);

/* ---------- rounds ---------- */
// Nine rounds inside, with the yard shut and only seen through the windows. In round 10 the great doors, the gate and the breach give way and
// the Elder Ice Dragon waits in the yard. After that the dead come from everywhere, a few dragons keep the yard, and every tenth round has a boss: the Elder and the Mega Dragon in turn.
export const LATE_ROUND = 10;
export const roundOf = (w, n) => ({ mega: w % 20 === 0, bots: w % 10 === 5, elder: w % 20 === 10, dragons: w > LATE_ROUND ? Math.min(4, 1 + Math.floor((w - 11) / 4) + (n > 2 ? 1 : 0)) : 0, open: w >= LATE_ROUND ? LATE : 0 });

/* ---------- walls, floors, stairs ---------- */
// kind: 0 solid, 1 floor or step (walked on, and drawn on the map of paths), 2 only bodies stop here, 3 bars: bodies stop, bullets pass, 4 roof
const lid = (x, z, y) => (x < -22 && y < 9.3 ? 9.3 : x > 22.4 && z > -18 && y < 9.3 ? 9.3 : z < -18 && x > -13 && y < 12.5 ? 12.5 : 36);
setup({ terrain: () => -9, doors: DOORS.length, lid });
export const terrain = () => -9;
const floors = new Set();
for (const [k, x, z, hx, hz, y0, y1, rot] of SOLID) { solid(false, x, z, 0, hx, hz, y0, y1, rot, { win: k === 2 || k === 3 || undefined }); if (k === 1) floors.add(colliders.at(-1)); }
const box = (x, z, hx, hz, y0, y1, rot, o) => solid(false, x, z, 0, hx, hz, y0, y1, rot, o);
for (const w of WINDOWS) box(w.x, w.z, 0.4, 0.95, w.y + 0.9, w.y + 2.5, 0, { win: true });
DOORS.forEach((d, i) => box(d.x, d.z, d.axis === 'x' ? d.w + 0.1 : 0.5, d.axis === 'x' ? 0.5 : d.w + 0.1, d.f, d.f + (d.late ? 4.2 : 3), 0, { door: i }));
for (const s of SHRINES) box(s.x, s.z, 0.42, 0.55, s.f, s.f + 2.1, 0);
BOXES.forEach((b, i) => { const q = Math.abs(Math.sin(b.rot)) > 0.5; box(b.x, b.z, q ? 0.5 : 0.95, q ? 0.95 : 0.5, b.f, b.f + 0.85, 0, { box: i }); });
export const props = [], ridges = [];
const floorUnder = (x, z, y) => { let g = -9; for (const c of around(x, z)) if (c.y1 > g && c.y1 <= y + STEP && floors.has(c) && insideTop(c, x, z, 0.3)) g = c.y1; return g; };
// Standing up high on something that is not a floor, where nothing could reach you.
export const perched = p => p.y - floorUnder(p.x, p.z, p.y) > 2.3;
export const dropTop = () => 1.9;
export const outside = (x, z, y) => { const q = zoneOf(x, z, y); return q === YARD || q === BRIDGE; };      // the bridge is open to the sky's teeth

/* ---------- navigation ---------- */
// One metre cells, and in every cell as many floors as there are above one another. Enemies walk downhill on the distance to the nearest
// player, up and down stairs, and step off a broken edge when that is the way.
export const NAV = { x0: -37, z0: -31, w: 74, h: 51 };
const NC = NAV.w * NAV.h, first = new Int32Array(NC + 1), H = [], colOf = [], doorOf = [], boxOf = [];
export const cellPos = n => [NAV.x0 + (colOf[n] % NAV.w) + 0.5, NAV.z0 + ((colOf[n] / NAV.w) | 0) + 0.5];
const free = (x, z, y, pad) => { let d = -1, b = -1; for (const k of around(x, z)) { if (k.y1 <= y + STEP || k.y0 >= y + 1.6) continue; if (k.door !== undefined) { if (insideTop(k, x, z, 0.3)) d = k.door; } else if (k.box !== undefined) { if (insideTop(k, x, z, pad)) b = k.box; } else if (insideTop(k, x, z, pad)) return null; } return [d, b]; };
for (let c = 0; c < NC; c++) {
  first[c] = H.length; const x = NAV.x0 + (c % NAV.w) + 0.5, z = NAV.z0 + ((c / NAV.w) | 0) + 0.5; if (!inShell(x, z)) continue;
  const tops = [...new Set(around(x, z).filter(k => floors.has(k) && insideTop(k, x, z, 0.1)).map(k => k.y1))].sort((a, b) => b - a); let last = 99;
  for (const y of tops) { if (last - y < 1.6) continue; const f = free(x, z, y, 0.38); if (!f) continue; H.push(y); colOf.push(c); doorOf.push(f[0]); boxOf.push(f[1]); last = y; }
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
export function cellOf(x, z, y = 0) {
  const i = Math.floor(x - NAV.x0), j = Math.floor(z - NAV.z0); if (i < 0 || j < 0 || i >= NAV.w || j >= NAV.h) return -1; const c = j * NAV.w + i;
  for (let n = first[c]; n < first[c + 1]; n++) if (walk[n] <= y + 0.9) return n; return -1;
}
export const walkable = (x, z, y = 0) => { const n = cellOf(x, z, y); return n >= 0 && y - walk[n] < 3; };
const queue = new Int32Array(NN + 1);
export function flow(field, sources, open) {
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
export const newField = () => new Float32Array(NN);
const go = (n, x, z) => { const [px, pz] = cellPos(n), l = Math.hypot(px - x, pz - z) || 1; return [(px - x) / l, (pz - z) / l]; };
export function downhill(field, x, z, at = 0) {                    // direction to walk, or null when unreachable
  const c = cellOf(x, z, at);
  if (c < 0 || at - walk[c] > 1.2) {                               // squeezed against something: make for the best cell beside this one
    let best = 1e8, b = -1; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = cellOf(x + i, z + j, at); if (n >= 0 && Math.abs(walk[n] - at) < 0.8 && field[n] < best) { best = field[n]; b = n; } } return b < 0 ? null : go(b, x, z);
  }
  let best = field[c], b = -1; for (let d = 0; d < 8; d++) { const n = to[c * 8 + d]; if (n < 0) continue; const f = field[n] + (d > 3 ? 0.41 : 0); if (f < best) { best = f; b = n; } }
  if (b < 0) return null; const v = go(b, x, z); if (walk[b] < walk[c] - 1.2) v[2] = 1; return v;      // third: this step is a drop
}
// For tests and tools: every place enemies can walk, and where it leads
export const paths = () => ({ count: NN, walk, to, doorOf, boxOf });

/* ---------- what dragons need to know (sky.js) ---------- */
const HIGH = [[-34, -22, -25.5, 18.4, 16], [22, 34, -18, 18.4, 16], [-13, 34, -31, -18, 21], [-1.5, 9.5, -18, -15.2, 21.5], [-22.6, -12.4, -25.6, -15.4, 46], [19, 26, 16.4, 23.6, 13.5], [0, 8, 17, 19, 8.6], [-22.4, 22.4, -9.6, -6.4, 9.4]];      // roofs, the gable, the bell tower, the corner turret, the south gate, the covered bridge
export const tall = (x, z) => { let h = 0; for (const [x0, x1, z0, z1, y] of HIGH) if (x > x0 - 0.75 && x < x1 + 0.75 && z > z0 - 0.75 && z < z1 + 0.75) h = Math.max(h, y); return h; };
export const padAt = (x, z) => zoneOf(x, z, 0) === YARD && z > -5.5 && z < 16.5;
export const PERCHES = [{ x: 8, z: 3, y: 0, zone: YARD }, { x: 3, z: 6, y: 0, zone: YARD }];      // the open middle of the yard, the one place big enough
// The hall's roof fell in here. It is the only way a dragon can get at someone inside.
export const HOLE = { x: -4, z: -22.2, y: 1.4, zone: HALL };
export const PLAY = { x: 2, z: 4 };
export const orbitIn = (x, z) => [clamp(x, -11, 14), clamp(z, -2, 34)];      // they circle over the yard and the drop beyond it, not through the bell tower
void gone;
