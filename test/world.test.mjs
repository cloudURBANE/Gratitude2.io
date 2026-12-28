// What is solid: you, the rock, the mystery box, and the dragons above it all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, TICK, STAT, ST } from '../shared/sim.js';
import * as W from '../shared/world.js';
import { CORES } from '../shared/cliffs.js';
import { PADS, PERCHES, clearance } from '../shared/sky.js';
import { movePlayer } from '../client/player.js';
import { me, gun } from '../client/state.js';
const view = { enemies: new Map(), puff() {} }, thumb = (o = {}) => ({ move: { x: 0, y: 1 }, held: {}, pressed: {}, soft: false, keySprint: true, take(k) { const v = !!o[k]; o[k] = false; return v; }, o });
const stand = (x, z, yaw, open = 7, box = 0) => { Object.assign(me, { x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw, pitch: 0, air: false, jumps: 0, coyote: 0, buffer: 0, dash: 0, dashCd: 0, slow: 0, down: 0, bob: 0, open, mask: W.solids(open, box), good: null, lostT: 0, turret: false, perks: 0, speed: 0, eyeOff: 0, land: 0 }); Object.assign(gun, { next: -1, reload: 0, ads: 0, blade: 0, swap: 0 }); };

test('running along a wall made of several pieces never stops you at the joints', () => {
  const inp = thumb(); for (const [x, z, yaw] of [[13.2, 4, -0.35], [14.8, 4, 0.35], [0.5, 19.3, 1.9], [-20, -10, 0.3], [33, 20, -0.3]]) { stand(x, z, yaw); let slow = 0; for (let i = 0; i < 70; i++) { movePlayer(1 / 60, inp, view); if (i > 15 && me.speed < 3) slow++; } assert.ok(slow < 3, `caught ${slow} times from ${x},${z}, ended ${me.x.toFixed(1)},${me.z.toFixed(1)}`); }
});
test('no one is stopped by a mystery box that is not there', () => {
  W.BOXES.forEach((b, i) => { for (let at = 0; at < 3; at++) { const q = { x: b.x + 0.1, y: 0, z: b.z + 0.1 }; W.pushOut(q, W.solids(7, at)); const moved = Math.hypot(q.x - b.x - 0.1, q.z - b.z - 0.1) > 0.3; assert.equal(moved, at === i, `spot ${i}, box at ${at}`); } });
});
test('the traced rock belongs to the canyon we build', () => assert.equal(CORES.length, W.ridges.length, 'run node tools/cliffs.mjs'));
test('jumping and dashing never gets you out of the map or past a shut gate', () => {
  const r = W.rng(21); for (let open = 0; open < 8; open++) for (let k = 0; k < 40; k++) {
    let x = 0, z = 14; if (open) for (let t = 0; t < 200; t++) { x = -20 + r() * 56; z = -25 + r() * 50; const f = { x, y: 0, z }; W.pushOut(f, open); if (W.walkable(x, z) && W.allowed(x, z, open) && f.x === x && f.z === z) break; x = 0; z = 14; }
    stand(x, z, r() * 6.283, open, k % 3); const inp = thumb(); let out = 0; for (let i = 0; i < 900; i++) { me.yaw += (r() - 0.5) * 0.12; if (r() < 0.03) inp.o.jump = true; if (r() < 0.01) inp.o.dash = true; movePlayer(1 / 60, inp, view); out = !me.air && !W.allowed(me.x, me.z, open) ? out + 1 : 0; assert.ok(out < 160 && Number.isFinite(me.x) && me.y > -3, `open ${open}: ${me.x.toFixed(1)},${me.y.toFixed(1)},${me.z.toFixed(1)}`); }
  }
});
test('dragons go over things and round each other, never through, and stand only where they fit', () => {
  assert.ok(PADS.filter(p => p.zone === 1).length > 1 && PADS.filter(p => p.zone === 2).length > 1 && PERCHES.length === 2); const spots = [[-12, 0, 0], [18, 0, 0], [28, 15, 0], [0, 14, 0], [1, -9, 4]]; let stood = 0;
  for (const k of ['fire', 'earth', 'mega']) spots.forEach(([x, z, y], n) => {
    const g = new Game(W.rng(n + 3)), p = g.addPlayer(1, 'a', 0), s = STAT[k].size; Object.assign(g, { phase: 'fight', wave: 8, queue: ['teacher'], spawnT: 1e9, open: 7 }); g.spawn(k); g.spawn(k);
    for (let t = 0; t < 45; t += TICK) { Object.assign(p, { x, y, z, hp: 100, down: 0, seen: g.time }); g.step(TICK); for (const e of g.enemies) {
      if (e.st === ST.stand) { stood++; assert.ok([...PADS, ...PERCHES].some(q => Math.hypot(q.x - e.x, q.z - e.z) < 0.8 && Math.abs(q.y + 0.75 * s - e.y) < 0.2), `${k} stands at ${e.x},${e.y},${e.z}`); }
      if (e.mode !== 'land') assert.ok(e.y > clearance(e.x, e.z, 0.3), `${k} in the rock at ${e.x},${e.y},${e.z}`);
      for (const c of W.colliders) { if (c.win || c.cliff || c.door !== undefined || c.box !== undefined || e.y - 0.3 * s > c.y1 || e.y + 0.3 * s < c.y0) continue; const dx = e.x - c.x, dz = e.z - c.z, m = 0.3 * s; assert.ok(!(c.cyl ? Math.hypot(dx, dz) < c.r + m : Math.abs(dx * c.c - dz * c.s) < c.hx + m && Math.abs(dx * c.s + dz * c.c) < c.hz + m), `${k} in something at ${e.x.toFixed(1)},${e.y.toFixed(1)},${e.z.toFixed(1)} (${e.mode})`); }
    } }
  }); assert.ok(stood > 100);
});
test('walls and roofs stop fire, lightning and claws', () => {
  const g = new Game(W.rng(2)), p = g.addPlayer(1, 'a', 0); Object.assign(p, { x: -5, y: 0, z: 14, safe: 0 }); g.blast(-5, 3.7, 14, 2.9, 40, 'fire'); assert.equal(p.hp, 100); g.blast(-5, 1, 15.5, 2.9, 40, 'fire'); assert.ok(p.hp < 100);
  g.strike(-5, 0, 14, 40); assert.ok(Math.hypot(g.zones[0].x - 4, g.zones[0].z - 16.1) < 2, 'lightning comes in through the hole'); Object.assign(p, { x: 1, z: -9, y: 4 }); g.zones = []; g.strike(1, 4, -9, 40); assert.equal(g.zones.length, 0);
});
