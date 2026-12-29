// The mountain school: a map of rooms on several floors round a snowed-in yard. It has the same exports as world.js, which is the
// bunker, and the build puts this file in its place for the game at /frostbell/ (tools/maps.mjs). The walls, floors and stairs come
// from tools/school/shell.py by way of school-solid.js. x is east, z is south, y is up.
import { SOLID } from './school-solid.js';
import { floorsOf } from './floors.js';
import { clamp } from './space.js';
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
const lid = (x, z, y) => (x < -22 && y < 9.3 ? 9.3 : x > 22.4 && z > -18 && y < 9.3 ? 9.3 : z < -18 && x > -13 && y < 12.5 ? 12.5 : 36);
export const terrain = () => -9, LOWEST = -8, RIDES = [], GATES = 0;
export const props = [], ridges = [];
export const NAV = { x0: -37, z0: -31, w: 74, h: 51 };
export const { perched, cellPos, cellOf, walkable, flow, newField, downhill, paths } = floorsOf({ SOLID, DOORS, WINDOWS, SHRINES, BOXES, NAV, deep: -9, lid, inShell });
export const dropTop = () => 1.9;
export const outside = (x, z, y) => { const q = zoneOf(x, z, y); return q === YARD || q === BRIDGE; };      // the bridge is open to the sky's teeth

/* ---------- what dragons need to know (sky.js) ---------- */
const HIGH = [[-34, -22, -25.5, 18.4, 16], [22, 34, -18, 18.4, 16], [-13, 34, -31, -18, 21], [-1.5, 9.5, -18, -15.2, 21.5], [-22.6, -12.4, -25.6, -15.4, 46], [19, 26, 16.4, 23.6, 13.5], [0, 8, 17, 19, 8.6], [-22.4, 22.4, -9.6, -6.4, 9.4]];      // roofs, the gable, the bell tower, the corner turret, the south gate, the covered bridge
export const tall = (x, z) => { let h = 0; for (const [x0, x1, z0, z1, y] of HIGH) if (x > x0 - 0.75 && x < x1 + 0.75 && z > z0 - 0.75 && z < z1 + 0.75) h = Math.max(h, y); return h; };
export const padAt = (x, z) => zoneOf(x, z, 0) === YARD && z > -5.5 && z < 16.5;
export const PERCHES = [{ x: 8, z: 3, y: 0, zone: YARD }, { x: 3, z: 6, y: 0, zone: YARD }];      // the open middle of the yard, the one place big enough
// The hall's roof fell in here. It is the only way a dragon can get at someone inside.
export const HOLE = { x: -4, z: -22.2, y: 1.4, zone: HALL };
export const PLAY = { x: 2, z: 4 };
export const orbitIn = (x, z) => [clamp(x, -11, 14), clamp(z, -2, 34)];      // they circle over the yard and the drop beyond it, not through the bell tower
