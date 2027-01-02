import { LIBRARY, INCLINE } from './city-watch.js';
export { LIBRARY, INCLINE };
import { galleries } from "./undertow.js";
// Zenith City: the Gateway Tower in Duluth, Minnesota, the night after a storm. Three levels: the fourteenth floor and the roof, the
// lobby and Superior Street, and below them the garage, the steam tunnels and the old Bowery the lot has sunk into. It has the same
// exports as world.js; the build puts it in its place for the game at /zenith/ (tools/maps.mjs). Walls, floors and stairs come from
// tools/zenith by way of zenith-solid.js. x runs along Superior Street toward downtown, z toward the lake, y is up.
import * as watch from './watch.js';
import { indoor, extension, venueSolids } from './venues.js';
import { SOLID } from './zenith-solid.js';
import { floorsOf } from './floors.js';
import { clamp } from './space.js';
export * from './space.js';

/* ---------- the rooms ---------- */
export const LOBBY = 0, COMMUNITY = 1, SALON = 2, GARAGE = 3, BOILER = 4, TUNNEL = 5, BOWERY = 6, STREET = 7, LOT = 8, FLOOR14 = 9, ROOF = 10;
export const LOW = -4, DEEP = -8.4, HIGH = 36.2, TOP = 39.2;      // heights: garage and lot, tunnels, fourteenth floor, roof
// Sixth Avenue runs down to Michigan Street: how high the ground is there
export const hill = z => (z < -7 ? 0 : z > 15 ? LOW : LOW * (z + 7) / 22);
// f: the floor the thing stands on. sw: a switch, not a door. gate: opens and shuts by itself, with the lift (0) or the work lift outside (1), at that end of the ride.
export const DOORS = [
  { x: -7, z: -3, axis: 'z', cost: 750, zones: [LOBBY, COMMUNITY], name: 'the community room' },
  { x: 9, z: -3, axis: 'z', cost: 750, zones: [LOBBY, SALON], name: 'the salon' },
  { x: 1, z: -8.5, axis: 'x', cost: 1000, zones: [LOBBY, STREET], name: 'Superior Street' },
  { x: -20.6, z: 1, axis: 'x', w: 1, cost: 1000, zones: [COMMUNITY, BOILER], name: 'the boiler room stairs' },
  { x: 20.6, z: 1, axis: 'x', w: 1, cost: 1000, zones: [SALON, GARAGE], name: 'the garage stairs' },
  { x: 2, z: 3, axis: 'z', f: LOW, cost: 750, zones: [GARAGE, BOILER], name: 'the boiler room' },
  { x: 12, z: 8.5, axis: 'x', w: 1.9, f: LOW, cost: 1000, zones: [GARAGE, LOT], name: 'the garage door', k: 'roll' },
  { x: 33, z: 1, axis: 'x', w: 1.6, f: hill(1), cost: 1250, zones: [STREET, LOT], name: 'Sixth Avenue' },
  { x: -3, z: -5.4, axis: 'z', w: 1.1, f: LOW, cost: 1250, zones: [BOILER, TUNNEL], name: 'the steam tunnels' },
  { x: -14, z: 9.2, axis: 'x', f: DEEP, cost: 1250, zones: [TUNNEL, BOWERY], name: 'the Bowery' },
  { x: 20, z: 21.6, axis: 'z', w: 1.1, f: LOW, cost: 1000, zones: [LOT, BOWERY], name: 'the cellar stairs' },
  { x: 20.6, z: 1.2, axis: 'x', w: 1, f: HIGH, cost: 1500, zones: [FLOOR14, ROOF], name: 'the roof' },
  { x: -13, z: -8.1, axis: 'x', f: LOW, sw: 1, cost: 0, zones: [LOBBY, FLOOR14], name: 'the power' },
  { x: -1.5, z: 1.2, axis: 'x', w: 0.9, f: 0, gate: 0, end: 0, cost: 0, zones: [LOBBY, LOBBY], name: 'the elevator', k: 'slide' },
  { x: -1.5, z: 1.2, axis: 'x', w: 0.9, f: HIGH, gate: 0, end: 1, cost: 0, zones: [FLOOR14, FLOOR14], name: 'the elevator', k: 'slide' },
  { x: 22.2, z: -4.5, axis: 'z', w: 1.2, f: TOP, gate: 1, end: 0, cost: 0, zones: [ROOF, ROOF], name: 'the work lift', k: 'slide' },
  { x: 24.7, z: -6.2, axis: 'z', w: 0.65, f: 0, gate: 1, end: 1, cost: 0, zones: [STREET, STREET], name: 'the work lift', k: 'slide' },
  // Append so the ride gate bits and existing saves keep their meanings.
  { x: 50.8, z: -3.2, axis: 'z', w: 1.3, f: .04, cost: 1000, zones: [STREET, LIBRARY], name: 'Duluth Public Library', k: 'slide', venue: true },
  { x: -10, z: -30.21, axis: 'x', w: 1.2, f: .04, cost: 1250, zones: [STREET, INCLINE], name: 'Incline Station', k: 'slide', venue: true },
].map(d => ({ w: 1.3, f: 0, ...d, late: d.gate !== undefined ? 1 : 0 }));
export const SWITCH = DOORS.findIndex(d => d.sw), GATES = DOORS.reduce((m, d, i) => m | (d.gate !== undefined ? 1 << i : 0), 0);
// What carries people. from: the floor at each end. The lift is a closed car: it shuts, travels and opens on another floor. The work lift
// is a builders' cage on two ropes at the blank east wall, so its height is real all the way down. hx, hz: the room inside it. on: the switch or door it needs.
export const RIDES = [
  { x: -1.5, z: 2.75, hx: 1.25, hz: 1.35, from: [0, HIGH], time: 7, cost: 250, closed: true, watch, on: SWITCH, call: [[0.35, 0.6], [0.35, 0.6]], name: 'the elevator' },
  { x: 23.4, z: -4.5, hx: 1.05, hz: 2.8, from: [TOP, 0.1], time: 15, cost: 250, closed: false, on: DOORS.findIndex(d => d.zones[1] === ROOF), call: [[20.9, -4.5], [25.9, -6.2]], name: 'the work lift' },
];

// n points into the room. Skeletons appear at `from`, tear the boards off at `out` and climb through to `inn`.
export const WINDOWS = [
  { x: -4.6, z: -8.5, nx: 0, nz: 1, zone: LOBBY }, { x: 6.4, z: -8.5, nx: 0, nz: 1, zone: LOBBY },
  { x: -11, z: -8.5, nx: 0, nz: 1, zone: COMMUNITY }, { x: -18, z: -8.5, nx: 0, nz: 1, zone: COMMUNITY },
  { x: 12.4, z: -8.5, nx: 0, nz: 1, zone: SALON }, { x: 17.6, z: -8.5, nx: 0, nz: 1, zone: SALON },
].map(w => ({ ...w, y: 0, f: 0, out: [w.x, w.z - w.nz * 1.1], from: [w.x, w.z - w.nz * 3.1], inn: [w.x, w.z + w.nz * 1.1] }));
export const BOARDS = 5;
// zone, x, z, floor
export const BURROWS = [
  [LOBBY, 1.65, 2.7, 0], [COMMUNITY, -13.5, 6, 0], [SALON, 15, 6, 0], [GARAGE, 16.5, -5.5, LOW], [GARAGE, 6, 5.8, LOW], [BOILER, -17, -5, LOW], [BOILER, -8, 5.8, LOW],
  [TUNNEL, 22, -16, DEEP], [TUNNEL, 40, -10, DEEP], [TUNNEL, 32, -24, DEEP], [TUNNEL, -17, -5.5, DEEP], [TUNNEL, 15, -5.5, DEEP], [TUNNEL, 13, 5.5, DEEP], [TUNNEL, 0, 5.5, DEEP], [BOWERY, -17, 14, DEEP], [BOWERY, 18, 13, DEEP], [BOWERY, -14, 27, DEEP], [BOWERY, 9, 27, DEEP],
  [STREET, -25, -22, 0], [STREET, 12, -26, 0], [STREET, 34, -20, 0], [STREET, -4, -20, 0], [STREET, 31, -4, 0], [LOT, -22, 14, LOW], [LOT, -20, 29, LOW], [LOT, 8, 29.5, LOW], [LOT, 32, 26, LOW], [LOT, 20, 15, LOW],
  [FLOOR14, -17, -5, HIGH], [FLOOR14, 7, -5, HIGH], [FLOOR14, -15, 5, HIGH], [FLOOR14, 12, 5, HIGH], [ROOF, -17, 4, TOP], [ROOF, 14, -4, TOP], [ROOF, -2, -5.5, TOP],
];
export const WALLBUYS = [
  { gun: 'shotgun', x: -6.83, z: -6, f: 0, rot: Math.PI / 2, zone: LOBBY }, { gun: 'garand', x: -12, z: 7.94, f: 0, rot: Math.PI, zone: COMMUNITY }, { gun: 'smg', x: 21.66, z: -2.8, f: 0, rot: -Math.PI / 2, zone: SALON },
  { gun: 'ak', x: 21.66, z: -4, f: LOW, rot: -Math.PI / 2, zone: GARAGE }, { gun: 'ppsh', x: -20.94, z: 21, f: DEEP, rot: Math.PI / 2, zone: BOWERY }, { gun: 'ar', x: 6, z: 1.04, f: HIGH, rot: Math.PI, zone: FLOOR14 }, { gun: 'sniper', x: 6.06, z: 5, f: TOP, rot: Math.PI / 2, zone: ROOF },
  // The clear parking bay under the working tube, opposite the garage exit.
  { gun: 'scar', x: 14.8, z: -8.13, f: LOW, rot: 0, zone: GARAGE },
  { gun:'shotgun', x:95.61,z:0,f:.04,rot:-Math.PI/2,zone:LIBRARY,venue:true },
  { gun:'scar', x:-11.743,z:-38,f:.04,rot:Math.PI/2,zone:INCLINE,venue:true },
].map(w => ({ ...w, y: w.f + 1.55 }));
export const SHRINES = [
  { perk: 3, x: 8.35, z: 3.4, f: 0, rot: -Math.PI / 2, zone: LOBBY }, { perk: 1, x: 9.65, z: 5.2, f: 0, rot: Math.PI / 2, zone: SALON }, { perk: 2, x: 24.6, z: -10.2, f: 0, rot: Math.PI, zone: STREET }, { perk: 0, x: -21.35, z: -2, f: LOW, rot: Math.PI / 2, zone: BOILER },
];
export const BOXES = [
  { x: -14.8, z: -2.6, f: 0, rot: 0, zone: COMMUNITY }, { x: -9, z: 9.6, f: LOW, rot: 0, zone: LOT }, { x: 14, z: 28.75, f: DEEP, rot: Math.PI, zone: BOWERY }, { x: -20.8, z: 5, f: HIGH, rot: Math.PI / 2, zone: FLOOR14 }, { x: -27, z: -27.6, f: 0, rot: 0, zone: STREET },
];
export const FORGE_AT = { x: -8, z: 28.4, f: DEEP };
export const TURRET_AT = { x: 15, y: 0, z: -20, yaw: Math.PI };
export const SPAWN = { x: 1, y: 0, z: -5.5, yaw: Math.PI };
export const START = LOBBY, LEVELS = true;

export function zoneOf(x, z, y = 0) {
  if (extension(x,z)) return z < -30.21 ? INCLINE : x > 50.8 ? LIBRARY : STREET;
  if (y > 30) return y > TOP - 1.1 || x > 22.1 ? ROOF : FLOOR14;
  if (Math.abs(x) < 22.3 && z > -8.6 && z < 8.8) return y < LOW - 1.2 ? TUNNEL : y < -1 ? (x < 2 ? BOILER : GARAGE) : x < -7 ? COMMUNITY : x > 9 ? SALON : LOBBY;
  if (y < LOW - 1.2) return z < 9.6 ? TUNNEL : BOWERY;
  return z < (x > 22 ? 1 : -5) ? STREET : LOT;
}
// A room is open when open doors lead there from the lobby. Two ways lead one way only: the hole in the lot down to the Bowery, and the work lift from the roof to the street.
let zo = -1, zm = 0;
export function zoneOpen(z, open) {
  if (open !== zo) { zo = open; zm = 1; for (let k = 0; k <= INCLINE; k++) { DOORS.forEach((d, i) => { if (open >> i & 1 && (zm >> d.zones[0] & 1 || zm >> d.zones[1] & 1)) zm |= 1 << d.zones[0] | 1 << d.zones[1]; }); if (zm >> LOT & 1) zm |= 1 << BOWERY; if (zm >> ROOF & 1) zm |= 1 << STREET; } }
  return (zm >> z & 1) === 1;
}
const inShell = (x, z) => extension(x,z) || (Math.abs(x) < 22.3 && z > -8.8 && z < 8.8) || (x > -30.3 && x < 42.3 && z > -29.3 && z < -8.4) || (x > 21.9 && x < 42.3 && z > -9 && z < 32.3) || (x > -28.3 && x < 42.3 && z > 8.4 && z < 32.3);
export const allowed = (x, z, open, y = 0) => inShell(x, z) && zoneOpen(zoneOf(x, z, y), open);

/* ---------- rounds ---------- */
// Dragons from round 7, only ever over open sky. Every tenth round has a boss: the Elder Ice Dragon off the frozen lake and the Mega Dragon in turn.
export const roundOf = (w, n) => ({ mega: w % 20 === 0, bots: w % 10 === 5, elder: w % 20 === 10, dragons: w >= 7 && w % 5 === 2 ? Math.min(4, 1 + Math.floor((w - 7) / 4) + (n > 2 ? 1 : 0)) : 0, open: 0 });

/* ---------- walls, floors, stairs ---------- */
const lid = () => 60;
export const terrain = () => -12, LOWEST = -10.5;
export const props = [], ridges = [];
export const NAV = { x0: -31, z0: -69, w: 127, h: 102, radius: 98 };
// The work lift. Where it stands still it is a room of bars with a gate: floor, walls and cover are there exactly while that gate is open. On the street
// it comes down into a fenced landing on a concrete base, so nobody can stand under it, and nobody can climb onto it.
const cage = (need, y, gx, gz, w) => {
  const q = RIDES[1], bars = (x, z, hx, hz, a = 0, b = 6) => [3, x, z, hx, hz, y + a, y + b, 0, need], out = [[1, q.x, q.z, q.hx + 0.05, q.hz + 0.05, y - 0.16, y, 0, need], bars(q.x, q.z, q.hx, q.hz, 2.45)];
  for (const s of [-1, 1]) { out.push(bars(q.x, q.z + s * (q.hz + 0.05), q.hx + 0.1, 0.05)); if (s !== gx) out.push(bars(q.x + s * (q.hx + 0.05), q.z, 0.05, q.hz)); }
  const a = q.z - q.hz, b = q.z + q.hz; for (const [m, n] of [[a, gz - w], [gz + w, b]]) out.push(bars(q.x + gx * (q.hx + 0.05), (m + n) / 2, 0.05, (n - m) / 2)); return out;
};
const at = e => DOORS.findIndex(d => d.gate === 1 && d.end === e), LAND = [
  // Seal the two body-width pockets behind the Superior glass returns.
  // Continuous inner faces leave a 2.61 m throat matching the actual opening.
  ...[-1,1].map(s=>[3,1+s*1.72,-7.46,.415,.83,0,2.7,0]),
  ...cage(at(0), TOP, -1, -4.5, 1.2), [1, 22, -4.5, 0.4, 1.2, TOP - 0.1, TOP, 0, at(0)], ...cage(at(1), 0.1, 1, -6.2, 0.65),
  [1, 23.4, -4.5, 1.32, 3.05, -1.8, 0.02, 0], [3, 23.4, -1.4, 1.35, 0.05, -1.8, 6, 0], [3, 23.4, -7.6, 1.35, 0.05, -1.8, 6, 0], [3, 24.7, -7.23, 0.05, 0.37, -1.8, 6, 0], [3, 24.7, -3.48, 0.05, 2.07, -1.8, 6, 0],
  [3, TURRET_AT.x, TURRET_AT.z, 0.7, 0.7, 0, 2.2, 0],      // the street turret: bodies walk round it, shots go over and past it, the gunner's own above all
];
export const { perched, cellPos, cellOf, walkable, flow, newField, downhill, paths } = floorsOf({ SOLID: [...venueSolids(galleries(SOLID)), ...LAND], DOORS, WINDOWS, SHRINES, BOXES, NAV, deep: -12, lid, inShell });
export const dropTop = () => 1.9;
export const outside = (x, z, y) => { const q = zoneOf(x, z, y); return q === STREET && !indoor(x,z) || q === LOT || q === ROOF; };

/* ---------- what dragons need to know (sky.js) ---------- */
export const HOLE = { x: 1, z: 20, y: DEEP, zone: BOWERY };      // where the lot fell in: the only way a dragon can get at someone below
const TALL = [[-28, 1, -12.7, 9.5, 46], [0, 28, -9.5, 12.7, 46], [-60, 60, -69, -29, 15], [42.5, 96, -29, 10, 15], [-60, -30.5, -29, 32, 9]];      // the tower, the far side of the street, the library, the block to the west
export const tall = (x, z) => { let h = 0; for (const [x0, x1, z0, z1, y] of TALL) if (x > x0 - 0.75 && x < x1 + 0.75 && z > z0 - 0.75 && z < z1 + 0.75) h = Math.max(h, y); return h; };
// The height of the ground where a dragon may land, or false
export const padAt = (x, z) => z > -26 && z < -13 && x > -26 && x < 38 ? 0 : z > 13 && z < 29 && x > -24 && x < 38 && Math.hypot(x - HOLE.x, z - HOLE.z) > 7 ? LOW : false;
export const PERCHES = [{ x: -2, z: -19.5, y: 0, zone: STREET }, { x: 27, z: -18.5, y: 0, zone: STREET }, { x: -13, z: 20, y: LOW, zone: LOT }];
export const PLAY = { x: 5, z: 2 };
export const orbitIn = (x, z) => [clamp(x, -34, 44), clamp(z, -38, 44)];
