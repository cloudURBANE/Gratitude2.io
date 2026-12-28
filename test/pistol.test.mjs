import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, TICK, PTS } from '../shared/sim.js';
import * as W from '../shared/world.js';
import { GUNS, GUN } from '../shared/guns.js';
import { weapons } from '../client/player.js';
import { gun, fill } from '../client/state.js';
import { SHOT, shot, tail, part } from '../client/shots.js';
const P = GUNS[GUN.pistol], arena = () => { const g = new Game(W.rng(3)), p = g.addPlayer(1, 'A', 0); g.phase = 'fight'; g.wave = 1; g.queue = ['teacher']; g.spawnT = 1e9; Object.assign(p, { x: 0, z: 14 }); return { g, p }; };

test('a pistol kill pays about what the old semi-automatic one paid, in every round', () => {
  for (const wave of [1, 3, 6, 10, 15]) {
    const { g, p } = arena(); g.wave = wave; p.pts = 0; let kills = 0, hp = 0;
    for (; kills < 40; kills++) { const e = g.spawn('teacher', { x: 0, z: 10 }); hp = e.max; while (e.hp > 0) { p.ammoT[0] = 5; g.message(1, ['h', e.id, 0, 0, 1]); } }
    const got = p.pts / kills, old = Math.ceil(hp / 36) * PTS.hit + PTS.body; assert.ok(Math.abs(got - old) <= old * 0.12 + 5, `round ${wave}: ${got} now, ${old} before`);
  }
});
test('holding the trigger fires at the real rate whatever the frame rate, and the referee accepts every hit through a stalling line', () => {
  for (const fps of [24, 30, 60, 120]) {
    globalThis.setTimeout ||= f => f(); fill(GUN.pistol); gun.ammo[0].mag = 1e6; Object.assign(gun, { next: 0, reload: 0, swap: 0, run: 0, shots: 0 }); const at = []; let t = 0;
    const inp = { held: { fire: true }, take: () => false, touch: true }, view = { enemies: new Map(), tracer() {}, impact() {} }; for (; t < 20; t += 1 / fps) { const n = gun.shots; weapons(1 / fps, inp, view, { send() {} }, {}); if (gun.shots > n) at.push(t); }
    const rate = at.length / 20; assert.ok(Math.abs(rate - 1 / P.gap) < 0.35, `${fps} fps gives ${rate} a second`);
    // the signal freezes for a second now and then, then everything arrives together
    const { g, p } = arena(), e = g.spawn('mega'); e.hp = e.max = 1e9; let sent = 0, landed = 0, bucket = 90, lost = 0; const when = s => (s % 5 > 3.8 ? Math.ceil(s / 5) * 5 : s) + 0.05, box = at.map(when); for (let s = 0; s < 21; s += 1 / 15) box.push(-when(s));
    for (let s = 0; s < 27; s += TICK) { p.seen = g.time; p.hp = 100; p.down = 0; for (let i = 0; i < box.length; i++) { const w = Math.abs(box[i]); if (w > s && w <= s + TICK) { if (bucket < 1) { lost++; continue; } bucket--; if (box[i] < 0) continue; const h = e.hp; g.message(1, ['h', e.id, 0, 0, 1]); sent++; if (e.hp < h) landed++; } } e.mode = 'orbit'; g.step(TICK); e.x = 0; e.z = -2; bucket = Math.min(90, bucket + 12); }
    assert.equal(lost, 0); assert.equal(landed, sent); assert.ok(sent > 300);
  }
});
test('no cheating: over time the pistol cannot hit faster than it fires', () => { const { g, p } = arena(), e = g.spawn('mega'); e.hp = e.max = 1e9; for (let s = 0; s < 20; s += TICK) { p.seen = g.time; p.hp = 100; p.down = 0; for (let i = 0; i < 20; i++) g.message(1, ['h', e.id, 0, 0, 1]); g.step(TICK); e.x = 0; e.z = -2; } assert.ok((1e9 - e.hp) / P.dmg < 20 / P.gap * 1.2 + 30); });
test('wild, but not the best gun', () => { const dps = g => g.dmg * g.pellets / g.gap, held = g => g.mag * g.dmg / (g.mag * g.gap + g.reload); for (const id of ['ar', 'smg', 'lmg', 'minigun']) { const g = GUNS[GUN[id]]; assert.ok(dps(P) < dps(g)); assert.ok(held(P) < held(g)); assert.ok((P.mag + P.reserve) * P.dmg < (g.mag + g.reserve) * g.dmg); } });
test('every gun sound is finite, unclipped and ends in silence', () => { for (const id in SHOT) for (let i = 0; i < SHOT[id].n; i++) { const d = shot(44100, id, i); assert.ok(d.every(v => Number.isFinite(v) && Math.abs(v) <= 1.0001)); assert.ok(Math.abs(d.at(-1)) < 0.01); } for (const d of [tail(48000, true, 0), tail(48000, false, 1), ...[0, 1, 2, 3, 4, 5].map(k => part(48000, k))]) assert.ok(d.every(v => Math.abs(v) <= 1)); });
