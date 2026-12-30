// The lift and the swing stage as this phone sees them: where they are, whether you stand on one, and what it does to your height.
import { RIDES, clamp } from '../shared/world.js';
import { rideY, aboard } from '../shared/rides.js';
import { me } from './state.js';
import * as snd from './audio.js';
const S = RIDES.map(() => ({ end: 0, t: 0, y: 0, on: false }));
export const rides = { S, on: -1 };      // on: the one you are aboard
// The server's clock, 20 times a second. Between messages it runs on by itself.
export function heard(list) { list?.forEach(([end, t], i) => { const s = S[i]; if (s.end !== end || !t !== !s.t || Math.abs(s.t - t) > 0.35) { s.end = end; s.t = t; } }); }
// The floor under someone aboard, on this phone's clock: their own is a blink behind, and they would hang above it or sink in
export const deckOf = n => { const i = RIDES.findIndex(q => !q.closed && Math.abs(n.x - q.x) < q.hx + 0.3 && Math.abs(n.z - q.z) < q.hz + 0.3); return i < 0 || Math.abs(S[i].y - n.y) > 3 ? undefined : S[i].y; };
export function stepRides(dt, view) {
  rides.on = -1; RIDES.forEach((q, i) => {
    const s = S[i], was = s.y || q.from[0]; if (s.t) s.t = Math.min(q.time - 1e-3, s.t + dt); s.y = rideY(i, s.end, s.t); const on = me.id && !me.turret && aboard(i, me, was);
    if (on) {
      rides.on = i; if (q.closed) { if (Math.abs(s.y - was) > 1) { me.y += s.y - was; me.good = [me.x, me.y, me.z]; view.snap = true; } if (s.t) { const a = clamp(Math.min(s.t - 0.95, 6.2 - s.t) * 1.5, 0, 1); me.eyeOff += Math.sin(s.t * 47) * 0.0011 * a; } }
      else {
        // An open platform: it holds you up, its rails hold you in, and you only step off where it has arrived
        if (me.y <= s.y + 0.05 || (s.t && me.vy <= 0 && me.y - s.y < 0.6)) { me.y = s.y; me.vy = 0; me.air = false; me.jumps = 0; }
        if (s.t || !s.end) { me.z = clamp(me.z, q.z - q.hz + 0.35, q.z + q.hz - 0.35); me.x = Math.min(me.x, q.x + q.hx - 0.3); if (s.t || Math.abs(me.z - q.z) > 0.85) me.x = Math.max(me.x, q.x - q.hx + 0.3); }      // the tower is on its west side
        me.good = [me.x, me.y, me.z]; me.lostT = 0;
      }
    }
    if (q.closed) { if (on && s.t) lift(s, q, s.prev || 0); s.prev = s.t; }
    s.on = !!on;
  });
}
// The elevator as its rider feels and hears it: the doors run shut and meet, the brake lets go with a jolt, the motor hums, slows, the car settles, the bell.
function lift(s, q, was) {
  const at = T => was < T && s.t >= T, way = s.end === 0 ? 1 : -1;
  if (at(0.95)) me.eyeOff -= 0.045 * way;
  if (at(6.25)) me.eyeOff += 0.03 * way;
  const K = snd.kit(); if (!K) return; const { ac, tone, hiss, out } = K, t = ac.currentTime;
  if (at(0.05)) { hiss(t, 0.75, 0.1, 'lowpass', 620, 260, 0.8, 0.12); tone(t + 0.78, 0.2, 0.2, 'sine', 95, 44); hiss(t + 0.78, 0.05, 0.1, 'bandpass', 1500, 900, 2); }
  if (at(0.95)) {
    tone(t, 0.3, 0.34, 'sine', 74, 30); hiss(t, 0.08, 0.14, 'bandpass', 1900, 800, 2);
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.9); g.gain.setValueAtTime(0.11, t + 4.3); g.gain.linearRampToValueAtTime(0, t + 5.3); f.connect(g); g.connect(out);
    for (const [hz, detune] of [[48, 0], [96.5, 4]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.detune.value = detune; o.frequency.setValueAtTime(hz * 0.5, t); o.frequency.exponentialRampToValueAtTime(hz, t + 1.1); o.frequency.setValueAtTime(hz, t + 4.3); o.frequency.exponentialRampToValueAtTime(hz * 0.45, t + 5.3); o.connect(f); o.start(t); o.stop(t + 5.35); }
  }
  if (at(6.25)) { tone(t, 0.34, 0.32, 'sine', 64, 28); hiss(t, 0.09, 0.1, 'bandpass', 1200, 500, 1.5); }
  if (at(6.7)) { tone(t, 1.1, 0.13, 'sine', 988, 988, 0.006); tone(t, 0.5, 0.04, 'sine', 2717, 2717, 0.004); tone(t + 0.4, 1.4, 0.12, 'sine', 784, 784, 0.006); }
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
