// The wire on the school map: it bites what you aim at, carries you there, lets you go with your speed, and never takes anyone through a wall or out of the school.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { bundle } from '../tools/maps.mjs';
const dir = mkdtempSync(tmpdir() + '/wire-'), root = new URL('../', import.meta.url).pathname; writeFileSync(dir + '/entry.mjs', `export { movePlayer } from '${root}client/player.js'; export { wire, anchor, REACH } from '${root}client/wire.js'; export { me, gun } from '${root}client/state.js'; export * as W from '${root}shared/world.js';`.replace(root + 'shared/world.js', root + 'shared/school.js'));
await bundle(dir + '/entry.mjs', dir + '/w.mjs'); const { movePlayer, wire, me, gun, W, REACH } = await import(dir + '/w.mjs'), ALL = (1 << W.DOORS.length) - 1, view = { enemies: new Map(), puff() {}, open: 0 };
const place = (o, open = 511) => { Object.assign(me, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, air: false, jumps: 0, coyote: 0, buffer: 0, dash: 0, dashCd: 0, slow: 0, down: 0, turret: false, good: null, lostT: 0, open, mask: W.solids(open, 0), perks: 0, eyeOff: 0, land: 0, bob: 0, sway: 0, pace: 1, lean: 0, speed: 0 }, o); Object.assign(gun, { next: -1, reload: 0, ads: 0, blade: 0, swap: 0 }); Object.assign(wire, { on: false, out: false, cool: 0 }); return { move: { x: 0, y: 0 }, held: {}, pressed: {}, soft: false, keySprint: false, take(b) { const v = this.pressed[b]; this.pressed[b] = false; return v; } }; };
const run = (i, s, each) => { for (let k = 0; k < s * 60; k++) { movePlayer(1 / 60, i, view); each?.(k / 60); } }, pull = i => { i.pressed.wire = i.held.wire = true; }, let_ = i => { i.held.wire = false; };

test('from the library floor it carries you up to the gallery, and you stand there afterwards', () => {
  const i = place({ x: -28, z: -4, y: 0, yaw: Math.PI, pitch: 0.6 }); pull(i); let top = 0, fast = 0; run(i, 1.1, () => { top = Math.max(top, me.y); fast = Math.max(fast, Math.hypot(me.vx, me.vy, me.vz)); }); assert.ok(top > 2.4, `only ${top.toFixed(2)} up`); assert.ok(fast > 9 && fast < 24.5, `speed ${fast.toFixed(1)}`); let_(i); run(i, 2.5); assert.ok(W.allowed(me.x, me.z, me.open, me.y) && !me.air);
});
test('a tap that finds nothing in reach moves nobody', () => { const i = place({ x: 0, z: 0, y: 0, pitch: 1.4 }, ALL); pull(i); run(i, 1); assert.ok(me.y < 0.2 && Math.hypot(me.x, me.z) < 0.1); assert.ok(REACH < 40); });
test('letting go keeps the speed, and a wall ends the ride', () => {
  const i = place({ x: 0, z: 14, y: 0, yaw: 0, pitch: 0.1 }, ALL); pull(i); run(i, 0.8); const v = Math.hypot(me.vx, me.vz); assert.ok(v > 11, `${v}`); let_(i); movePlayer(1 / 60, i, view); assert.ok(Math.hypot(me.vx, me.vz) > v * 0.85); run(i, 3); assert.ok(me.speed < 0.2);
});
test('shut doors stop it, and nobody ends up outside, on a roof or in a wall', () => {
  const r = W.rng(4), P = W.paths(); let rides = 0; for (let k = 0; k < 420; k++) {
    const n = r() * P.count | 0, [x, z] = W.cellPos(n), y = P.walk[n], open = [0, 511, ALL][k % 3]; if (y > 8 || P.doorOf[n] >= 0 || !W.allowed(x, z, open, y)) continue; const i = place({ x, z, y, yaw: r() * 6.28, pitch: r() * 1.5 - 0.3 }, open); pull(i); run(i, 0.25 + r() * 1.6); if (wire.on) rides++; let_(i); run(i, 4.5);
    assert.ok(W.allowed(me.x, me.z, open, me.y) && me.y > -5.2 && me.y < 8, `from ${x} ${y} ${z} open ${open}: ${[me.x, me.y, me.z].map(v => v.toFixed(1))}`);
  } assert.ok(rides > 120, `${rides} rides`);
});
