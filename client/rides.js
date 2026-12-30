// The elevator and the work lift as this phone sees them: where they are, whether you are in one, and what that does to you.
import { RIDES, clamp } from '../shared/world.js';
import { rideY, aboard, LEAVE, SETTLE } from '../shared/rides.js';
import { me } from './state.js';
import * as snd from './audio.js';
const S = RIDES.map(q => ({ end: 0, t: 0, y: q.from[0], off: 0, on: false }));
export const rides = { S, on: -1 };      // on: the one you are in
// The server's clock, 20 times a second. Between messages it runs on by itself, a touch faster or slower until the two agree, so the floor never jumps under anybody.
export function heard(list) { list?.forEach(([end, t], i) => { const s = S[i], d = t - s.t; if (s.end !== end || !t !== !s.t || Math.abs(d) > 1.5) { s.end = end; s.t = t; s.off = 0; if (!t) s.y = RIDES[i].from[end]; } else s.off = t ? d : 0; }); }
// The floor under someone aboard, on this phone's clock: their own is a blink behind, and they would hang above it or sink in
export const deckOf = n => { const i = RIDES.findIndex(q => !q.closed && Math.abs(n.x - q.x) < q.hx + 0.3 && Math.abs(n.z - q.z) < q.hz + 0.3); return i < 0 || Math.abs(S[i].y - n.y) > 4 ? undefined : S[i].y; };
// Before you move. Returns the moving cage that holds you, or -1: its bars are then all there is around you, and its floor is the ground.
export function stepRides(dt, view) {
  let held = -1; rides.on = -1; const here = me.id && !me.turret; RIDES.forEach((q, i) => {
    const s = S[i], was = s.y, t0 = s.t; if (s.t) s.t = Math.min(q.time - 1e-3, s.t + dt * (1 + clamp(s.off * 1.5, -0.5, 0.5))); s.off -= (s.t - t0 - dt) * !!s.t; s.y = rideY(i, s.end, s.t);
    const col = !q.closed && s.t && Math.abs(me.x - q.x) < q.hx + 0.2 && Math.abs(me.z - q.z) < q.hz + 0.2, on = here && (aboard(i, me, was) || (col && me.y > was - 1.5 && me.y < was + 2.6)); s.on = !!on; if (on) rides.on = i;
    if (q.closed) {
      if (on && Math.abs(s.y - was) > 1) { me.y += s.y - was; me.good = [me.x, me.y, me.z]; view.snap = true; }
      if (on && s.t) { const a = clamp(Math.min(s.t - 0.95, 6.2 - s.t) * 1.5, 0, 1); me.eyeOff += Math.sin(s.t * 47) * 0.0011 * a; lift(s, q, s.prev || 0); }
    } else if (s.t) {
      const e = 1 - s.end, far = on ? 0 : Math.hypot(me.x - q.x, me.y - s.y, me.z - q.z); if (far < 26) hoist(s, q, s.prev || 0, on ? 1 : 0.5 * (1 - far / 26));
      if (on) { held = i; me.y += s.y - was; me.good = [q.call[e][0], q.from[e], q.call[e][1]]; me.lostT = 0; const a = clamp(Math.min(s.t - LEAVE, q.time - SETTLE - s.t) * 1.5, 0, 1); me.eyeOff += Math.sin(s.t * 41) * 0.0009 * a; }
      else if (here && col) { const k = me.y > s.y ? 0 : 1; [me.x, me.z] = q.call[k]; me.y = q.from[k]; me.vx = me.vy = me.vz = 0; view.snap = true; }      // nobody gets into its way, but if somebody ever did: beside it, not under it
    }
    s.prev = s.t;
  });
  return held;
}
// The work lift, heard from inside or near by: three short warnings while the gates run shut, the brake, the hoists on their ropes, the stop.
function hoist(s, q, was, k) {
  const at = T => was < T && s.t >= T, K = (at(0.02) || at(LEAVE) || at(q.time - SETTLE)) && snd.kit(); if (at(LEAVE) && s.on) me.eyeOff -= 0.03 * (s.end ? -1 : 1); if (at(q.time - SETTLE) && s.on) me.eyeOff += 0.026 * (s.end ? -1 : 1); if (!K) return; const { ac, tone, hiss, out } = K, t = ac.currentTime;
  if (at(0.02)) { for (let i = 0; i < 3; i++) tone(t + i * 0.36, 0.16, 0.05 * k, 'square', 1240, 1240, 0.004); hiss(t, 0.7, 0.09 * k, 'bandpass', 2300, 1300, 1.2, 0.1); tone(t + 0.74, 0.16, 0.2 * k, 'sine', 130, 58); hiss(t + 0.74, 0.07, 0.16 * k, 'bandpass', 2600, 1200, 2); }
  if (at(LEAVE)) {
    tone(t, 0.26, 0.3 * k, 'sine', 82, 34); hiss(t, 0.08, 0.13 * k, 'bandpass', 1700, 700, 2); const T = q.time - LEAVE - SETTLE, g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 0.8;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.075 * k, t + 0.7); g.gain.linearRampToValueAtTime((s.on ? 0.075 : 0.012) * k, t + T * 0.5); g.gain.linearRampToValueAtTime((s.on ? 0.075 : 0.03) * k, t + T - 1); g.gain.linearRampToValueAtTime(0, t + T); f.connect(g); g.connect(out);
    for (const [hz, type, v] of [[74, 'sawtooth', 1], [148.6, 'sawtooth', 0.5], [431, 'triangle', 0.5]]) { const o = ac.createOscillator(), a = ac.createGain(); a.gain.value = v; o.type = type; o.frequency.setValueAtTime(hz * 0.55, t); o.frequency.exponentialRampToValueAtTime(hz, t + 1.5); o.frequency.setValueAtTime(hz, t + T - 1.5); o.frequency.exponentialRampToValueAtTime(hz * 0.5, t + T); o.connect(a); a.connect(f); o.start(t); o.stop(t + T + 0.05); }
  }
  if (at(q.time - SETTLE)) { tone(t, 0.32, 0.32 * k, 'sine', 70, 30); hiss(t, 0.1, 0.12 * k, 'bandpass', 1300, 520, 1.6); hiss(t + 0.62, 0.6, 0.07 * k, 'bandpass', 1500, 2200, 1.2, 0.08); }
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
    if (!(open >> q.on & 1)) return { label: q.closed ? 'The elevator has no power' : 'The work lift', note: q.closed ? 'The switch is in the boiler room' : '' }; if (s.t) return { label: 'It is on its way' }; if (s.end !== k) return { label: 'Call ' + q.name, msg: ['u', 'ride', i] };
  }
  return null;
}
