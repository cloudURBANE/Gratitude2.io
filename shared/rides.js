// What carries people between floors, on maps that have it. A closed car shuts, travels and opens on another floor; an open platform
// goes down in plain sight, so everyone works out its height from the same clock. A cage that stands still is made of ordinary walls
// (shared/zenith.js, there while its gate is open). One that moves has none: whoever is in it is held by hold(), and nobody else can get near it.
import { RIDES } from './world.js';
import { clamp } from './space.js';
// Height of a ride's floor. end: where it stands or set out from, t: seconds since it left, 0 when it stands still
export const rideY = (r, end, t) => { const q = RIDES[r], a = q.from[end], b = q.from[1 - end]; return t > 0 ? a + (b - a) * (q.closed ? +(t > q.time / 2) : along(q, t)) : a; };
// An open one: a moment for the gates to shut and the brake to let go, then up to speed, steady, and down to a stop before the gates open
export const LEAVE = 1.3, SETTLE = 0.7, EASE = 1.6;
const along = (q, t) => { const T = q.time - LEAVE - SETTLE, u = clamp(t - LEAVE, 0, T), full = T - EASE; return (u < EASE ? u * u / 2 / EASE : u > T - EASE ? full - (T - u) ** 2 / 2 / EASE : u - EASE / 2) / full; };
export const aboard = (r, p, y) => { const q = RIDES[r]; return Math.abs(p.x - q.x) < q.hx && Math.abs(p.z - q.z) < q.hz && p.y - y > -1.5 && p.y - y < (q.closed ? 1.5 : 2.6); };
// Keeps a body inside a moving cage, r: its radius. True if it stands on the floor
export function hold(r, p, y, R = 0.4) { const q = RIDES[r]; p.x = clamp(p.x, q.x - q.hx + R, q.x + q.hx - R); p.z = clamp(p.z, q.z - q.hz + R, q.z + q.hz - R); if (p.y > y + 0.02 && p.y < y + 2.6) return false; p.y = y; return true; }
// Its door at one end, as a bit in the mask of open doors, or -1
export const gateOf = (DOORS, r, end) => DOORS.findIndex(d => d.gate === r && d.end === end);
