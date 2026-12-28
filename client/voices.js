// What the dead sound like, and when. The sounds themselves are in grit.js.
import { play } from './audio.js';
const R = Math.random;
const SAY = {
  teacher: { idle: ['groan', 1], wind: ['snarl', 1], die: ['gasp', 1] }, sub: { idle: ['groan', 1.18], wind: ['shriek', 1], die: ['gasp', 1.15] },
  principal: { idle: ['brute', 1], wind: ['brute', 1.25], die: ['brute', 0.8] }, bot: { idle: ['gear', 1.1], wind: ['gear', 1.4], die: ['wreck', 1] },
};
let busy = 0, nextIdle = 0;
// At most one voice every 70 ms: a pack that dies together must not bury the guns
export function voice(kind, what, dist = 0) { const s = SAY[kind]?.[what], t = performance.now(); if (!s || t < busy) return; busy = t + 70; play(s[0], dist || 0.1, s[1]); }
export function toss(dist) { play('whoosh', dist, 1.2); play('snarl', dist, 0.8); }
export function shatter(dist) { play('crack', dist, 1.2); }
export function pile(e, dist) { play(e.k === 'bot' ? 'gear' : 'bones', dist, e.k === 'bot' ? 0.8 : 1); }
// One of those near you groans now and then, so you hear what is behind you
export function murmur(t, enemies, eye, far) {
  if (t < nextIdle && t > nextIdle - 9) return; let pick = null, n = 0; for (const e of enemies.values()) if (!e.dragon && (e.x - eye.x) ** 2 + (e.z - eye.z) ** 2 < 700 && R() * ++n < 1) pick = e; nextIdle = t + (0.9 + R() * 2.2) / (1 + n * 0.08); if (pick) voice(pick.k, 'idle', far(pick.x, pick.y + 1.5, pick.z));
}
