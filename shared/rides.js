// What carries people between floors, on maps that have it. A closed car shuts, travels and opens on another floor; an open platform
// goes down in plain sight, so everyone works out its height from the same clock.
import { RIDES } from './world.js';
import { clamp, smooth } from './space.js';
// Height of a ride's floor. end: where it stands or set out from, t: seconds since it left, 0 when it stands still
export const rideY = (r, end, t) => { const q = RIDES[r], a = q.from[end], b = q.from[1 - end]; return t > 0 ? a + (b - a) * (q.closed ? +(t > q.time / 2) : smooth(0, q.time, t)) : a; };
export const aboard = (r, p, y) => { const q = RIDES[r]; return Math.abs(p.x - q.x) < q.hx && Math.abs(p.z - q.z) < q.hz && Math.abs(p.y - y) < 1.5; };
// Its door at one end, as a bit in the mask of open doors, or -1
export const gateOf = (DOORS, r, end) => DOORS.findIndex(d => d.gate === r && d.end === end);
void clamp;
