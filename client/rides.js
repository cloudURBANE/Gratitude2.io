// The lift and the swing stage as this phone sees them: where they are, whether you stand on one, and what it does to your height.
import { RIDES, clamp } from '../shared/world.js';
import { rideY, aboard } from '../shared/rides.js';
import { me } from './state.js';
import * as snd from './audio.js';
const S = RIDES.map(() => ({ end: 0, t: 0, y: 0, on: false }));
export const rides = { S, at: -1 };
// The server's clock, 20 times a second. Between messages it runs on by itself.
export function heard(list) { list?.forEach(([end, t], i) => { const s = S[i]; if (s.end !== end || !t !== !s.t || Math.abs(s.t - t) > 0.35) { s.end = end; s.t = t; } }); }
export function stepRides(dt, view) {
  rides.at = -1; RIDES.forEach((q, i) => {
    const s = S[i], was = s.y || q.from[0]; if (s.t) s.t = Math.min(q.time - 1e-3, s.t + dt); s.y = rideY(i, s.end, s.t); const on = me.id && !me.turret && aboard(i, me, was);
    if (on) {
      rides.at = i; if (q.closed) { if (Math.abs(s.y - was) > 1) { me.y += s.y - was; me.good = [me.x, me.y, me.z]; view.snap = true; } if (s.t) { const a = Math.min(1, s.t, q.time - s.t); me.eyeOff += Math.sin(s.t * 47) * 0.0011 * a; } }
      else {
        // An open platform: it holds you up, its rails hold you in, and you only step off where it has arrived
        if (me.y <= s.y + 0.05 || (s.t && me.vy <= 0 && me.y - s.y < 0.6)) { me.y = s.y; me.vy = 0; me.air = false; me.jumps = 0; }
        if (s.t || !s.end) { me.z = clamp(me.z, q.z - q.hz + 0.35, q.z + q.hz - 0.35); me.x = Math.min(me.x, q.x + q.hx - 0.3); if (s.t || Math.abs(me.z - q.z) > 0.85) me.x = Math.max(me.x, q.x - q.hx + 0.3); }      // the tower is on its west side
        me.good = [me.x, me.y, me.z]; me.lostT = 0;
      }
    }
    s.on = !!on;
  });
}
// What to offer here
export function offer(near, open) {
  for (let i = 0; i < RIDES.length; i++) {
    const q = RIDES[i], s = S[i]; if (s.on) return s.t ? null : { label: `Take ${q.name} ${s.end === (q.closed ? 0 : 1) ? 'up' : 'down'}`, cost: q.cost, msg: ['u', 'ride', i] };
    const k = q.call.findIndex(([x, z], e) => near({ x, z, f: q.from[e] }, 1.5)); if (k < 0) continue;
    if (!(open >> q.on & 1)) return { label: q.closed ? 'The elevator has no power' : 'The swing stage', note: q.closed ? 'The switch is in the boiler room' : '' }; if (s.t) return { label: 'It is on its way' }; if (s.end !== k) return { label: 'Call ' + q.name, msg: ['u', 'ride', i] };
  }
  return null;
}
void snd;
