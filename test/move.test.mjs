// Movement and gait, measured: distances, walls, steps, feet and the moment a blow lands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { movePlayer } from '../client/player.js';
import { me, gun } from '../client/state.js';
import { A } from '../client/gfx.js';
import { Game, ST, STAT, TICK } from '../shared/sim.js';
import { rng } from '../shared/world.js';
const bin = readFileSync(new URL('../assets/world.bin', import.meta.url)); A.meta = JSON.parse(bin.subarray(4, 4 + bin.readUInt32LE(0)));
const { poseNinja } = await import('../client/creatures.js');
const view = { enemies: new Map(), puff() {} }, LANE = { x: 21, z: -14, yaw: Math.PI, open: 7 }, WALL = { x: -0.5, z: 18.6, yaw: Math.PI, open: 0 };
const thumbs = () => ({ move: { x: 0, y: 0 }, held: {}, pressed: {}, soft: false, keySprint: false, take(b) { const v = this.pressed[b]; this.pressed[b] = false; return v; } });
const place = o => { Object.assign(me, { x: 0, y: 0, z: 14, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, air: false, jumps: 0, coyote: 0, buffer: 0, run: 0, slow: 0, down: 0, bob: 0, sway: 0, pace: 1, land: 0, lean: 0, eyeOff: 0, perks: 0, turret: false, open: 0, good: null, lostT: 0, speed: 0 }, o); Object.assign(gun, { next: -1, reload: 0, ads: 0, blade: 0, swap: 0 }); return thumbs(); };
const go = (inp, secs, fps = 60, each) => { for (let k = 0; k < Math.round(secs * fps); k++) { each?.(k); movePlayer(1 / fps, inp, view); } };

test('the same thumb travels as far at 60 and 120 pictures a second, and sideways is no faster', () => {
  const far = [60, 120].map(fps => { const i = place(LANE); i.move.y = 1; i.keySprint = true; go(i, 2, fps); return me.z - LANE.z; }); assert.ok(Math.abs(far[0] - far[1]) < 0.06, far.join()); assert.ok(far[0] > 13);
  const i = place(LANE); i.move.x = i.move.y = 1; go(i, 0.5); assert.ok(Math.hypot(me.vx, me.vz) < 4.7 * 1.05 + 0.01);
});

test('a wall stops the footsteps and does not hold on to you', () => {
  for (const jump of [false, true]) {
    const i = place(WALL); i.move.y = 1; i.keySprint = true; go(i, 1); const at = me.z, bob = me.bob; assert.ok(me.speed < 0.1); go(i, 0.5); assert.equal(me.bob, bob);
    if (jump) { i.pressed.jump = true; go(i, 1 / 60); } i.move.y = -1; i.keySprint = false; go(i, 0.12); assert.ok(at - me.z > 0.02, 'still stuck, airborne: ' + jump);
  }
});

test('a run builds up and eases off without a jolt, and stepping onto a crate does not jerk the view', () => {
  { const i = place(LANE); i.move.y = 1; go(i, 0.5); const walk = me.speed; let was = walk, most = 0; assert.ok(Math.abs(walk - 4.7 * 1.05) < 0.01, String(walk)); const step = () => { most = Math.max(most, Math.abs(me.speed - was)); was = me.speed; };
    i.keySprint = true; for (let k = 0; k < 40; k++) { go(i, 1 / 60); step(); } assert.ok(Math.abs(me.speed - 7 * 1.05) < 0.01, String(me.speed)); i.keySprint = false; for (let k = 0; k < 30; k++) { go(i, 1 / 60); step(); } assert.ok(Math.abs(me.speed - walk) < 0.01); assert.ok(most < 0.4, `a jolt of ${most}`); }
  { let top = 0; const i = place(LANE); i.move.y = 1; i.keySprint = true; go(i, 1.6, 60, k => { if (k === 30 || k === 50) i.pressed.jump = true; top = Math.max(top, me.y); }); assert.ok(top > 1.9, `double jump from a run: ${top}`); }
  for (let x = -5.9; x < -3; x += 0.1) { const i = place({ x, yaw: Math.PI / 2 }); i.move.y = 1; i.pressed.jump = true; let eye = 0; go(i, 1, 60, () => { const y = me.y + me.eyeOff; assert.ok(Math.abs(y - eye) < 0.16, `from ${x}`); eye = y; }); }
});

test('nothing freezes while you man the turret', () => {
  const i = place({ turret: true, run: 1, slow: 1, land: 0.5, lean: 1, eyeOff: 0.3 }); go(i, 1.5); assert.equal(me.run, 0); assert.equal(me.slow, 0); for (const k of ['land', 'lean', 'eyeOff']) assert.ok(Math.abs(me[k]) < 0.01, k); me.turret = false;
});

test('the feet of other ninjas stay where they are put down', () => {
  for (const v of [2, 4.7, 7]) {
    const n = { id: 2, x: 21, y: 0, z: -14, yaw: Math.PI, pitch: 0, fl: 0, down: false }; let slid = 0, went = 0, last = null;
    for (let k = 0; k < 200; k++) { n.z += v / 60; const P = poseNinja(n, 1 / 60, k / 60, A.meta.guns.pistol), feet = [P[15], P[18]]; if (last && k > 60) feet.forEach((f, i) => { if (f[1] < 0.115 && last[i][1] < 0.115) { slid += Math.hypot(f[0] - last[i][0], f[2] - last[i][2]); went += v / 60; } }); last = feet; }
    assert.ok(went > 0 && slid / went < 0.09, `${v} m/s: ${(slid / went).toFixed(2)}`);
  }
});

test('a blow shows on the same tick as it hurts, after the whole warning, and shooting a skeleton never speeds up its work on the boards', () => {
  const g = new Game(rng(3)), p = g.addPlayer(1, 'a', 0); g.wave = 1; g.phase = 'fight'; g.spawnT = 1e9; p.safe = 0; const e = g.spawn('teacher', { x: 0, z: 13 }); Object.assign(p, { x: 0, z: 14.4 }); let warned = 0, hit = false;
  for (let k = 0; k < 200 && !hit; k++) { p.seen = g.time; g.events = []; g.step(TICK); if (e.st === ST.wind) warned += TICK; if (g.events.some(v => v[0] === 'D')) { hit = true; assert.equal(e.st, ST.strike); } }
  assert.ok(hit); assert.ok(warned > STAT.teacher.wind - 0.01, String(warned));
  Object.assign(e, { mode: 'tear', win: 0, t: 1.2, hp: 1000, max: 1000, stunCd: 0 }); g.wound(e, p, 500, 0, 0); assert.equal(e.mode, 'tear'); assert.ok(e.t > 1.1);
});
