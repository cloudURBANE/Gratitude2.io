// Stuck rounds, safe spots, saved matches and the family settings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, TICK, kit } from '../shared/sim.js';
import { GUN } from '../shared/guns.js';
import { allowed, perched, ceiling, walkable, flow, newField, cellOf, rng, WALL_H } from '../shared/world.js';

const run = (g, p, secs, each) => { for (let t = 0; t < secs; t += TICK) { p.seen = g.time; each?.(); g.step(TICK); } };

test('standing on a rock is not a safe spot: skeletons surround it and bite', () => {
  const g = new Game(rng(5)), p = g.addPlayer(1, 'a', 0); g.open = 7; let bites = 0; p.guns = [];
  run(g, p, 60, () => { Object.assign(p, { x: 9.5, z: -9.3, y: 1.6, hp: 100, down: 0, safe: 0 }); bites += g.events.filter(e => e[0] === 'D' && e[5] === 'bite').length; g.events = []; });
  assert.ok(bites > 5, 'only ' + bites + ' bites');
});

test('a wedged skeleton digs out and comes back nearer', () => {
  const g = new Game(rng(1)), p = g.addPlayer(1, 'a', 0); g.open = 7; g.wave = 3; g.phase = 'fight'; g.queue = [];
  const e = g.spawn('teacher', { x: 5, z: -16 }); e.mode = 'hunt'; Object.assign(p, { x: 25, z: 18 }); const adv = g.advance; g.advance = () => {};   // pretend it cannot move
  run(g, p, 12); assert.ok(Math.hypot(e.x - 5, e.z + 16) > 2, 'never moved'); g.advance = adv; run(g, p, 40, () => { p.hp = 100; p.down = 0; }); assert.ok(Math.hypot(e.x - p.x, e.z - p.z) < 4, 'did not arrive');
});

test('a skeleton beside the tower steps walks round to climb them', () => {
  const g = new Game(rng(2)), p = g.addPlayer(1, 'a', 0); g.open = 7; g.wave = 3; g.phase = 'fight'; g.queue = []; Object.assign(p, { x: -1, z: -6.6, y: 4 });
  const e = g.spawn('teacher', { x: -9.5, z: -10.8 }); run(g, p, 30, () => { p.hp = 100; p.down = 0; }); assert.ok(e.y > 3 && Math.hypot(e.x - p.x, e.z - p.z) < 3, `at ${e.x},${e.y},${e.z}`);
});

test('the bunker roof and shut zones are off limits, the tower is not', () => {
  assert.equal(ceiling(4, 16, 2), WALL_H); assert.equal(ceiling(20, 0, 2), Infinity);
  assert.ok(allowed(0, 14, 0)); assert.ok(!allowed(0, 0, 0)); assert.ok(allowed(0, 0, 1)); assert.ok(!allowed(25, 0, 1)); assert.ok(allowed(25, 0, 2)); assert.ok(allowed(0, 22, 2)); assert.ok(!allowed(0, 22, 1)); assert.ok(!allowed(45, 0, 7)); assert.ok(!allowed(-19, 15, 7));
  assert.ok(!perched({ x: 0, y: 4, z: -9 })); assert.ok(!perched({ x: -6, y: 3.2, z: -9 })); assert.ok(perched({ x: 0, y: 3.58, z: 14 })); assert.ok(perched({ x: 14, y: 4.2, z: 0 })); assert.ok(!perched({ x: 9.5, y: 1.6, z: -9.3 }));
  const f = flow(newField(), [{ x: 0, z: 14 }], 7);                             // everywhere you can walk to is somewhere you may be
  for (let x = -22.5; x < 38; x++) for (let z = -27.5; z < 27; z++) if (walkable(x, z) && f[cellOf(x, z)] < 1e8) assert.ok(allowed(x, z, 7), `${x},${z} should be allowed`);
});

test('a match picks up again at the last finished round, with everyone\'s things', () => {
  const g = new Game(rng(3)), p = g.addPlayer(1, 'a', 0); g.wave = 11; g.phase = 'fight'; g.open = 5; Object.assign(p, { pts: 4200, kills: 77, heads: 9, perks: 5, lives: 1, guns: [{ g: GUN.ar, up: 1 }, { g: GUN.sniper, up: 0 }] });
  const text = JSON.stringify({ s: g.save(), k: kit(p) }), back = JSON.parse(text), h = new Game(rng(4)); assert.ok(h.restore(back.s)); const q = h.addPlayer(9, 'a', 0, back.k);
  assert.equal(h.wave, 10); assert.equal(h.open, 5); assert.equal(h.turret.on, true); assert.deepEqual(q.guns, p.guns); assert.equal(q.pts, 4200); assert.equal(q.hp, 230);
  run(h, q, 9); assert.equal(h.wave, 11); assert.equal(h.phase, 'fight'); assert.ok(!new Game().restore(null)); assert.ok(!new Game().restore({ v: 1, wave: 0 }));
});

test('easy mode halves damage for that player only', () => {
  const g = new Game(rng(1)), a = g.addPlayer(1, 'kid', 0, null, true), b = g.addPlayer(2, 'dad', 1); a.safe = b.safe = 0; g.hurt(a, 40, 0, 0, 'bite'); g.hurt(b, 40, 0, 0, 'bite'); assert.equal(a.hp, 80); assert.equal(b.hp, 60);
  g.message(1, ['easy', 0]); g.hurt(a, 40, 0, 0, 'bite'); assert.equal(a.hp, 40);
});

test('the mystery box is always somewhere you can reach, and never hands out a double', () => {
  for (let s = 1; s < 30; s++) { const g = new Game(rng(s)), p = g.addPlayer(1, 'a', 0); p.pts = 9999; Object.assign(p, { x: 8, z: 14 }); g.use(p, 'door', 1); assert.equal(g.open, 2); assert.ok(g.box.at !== 0); for (let i = 0; i < 6; i++) { g.moveBox(); assert.ok(g.box.at !== 0); } }
  const g = new Game(rng(1)), p = g.addPlayer(1, 'a', 0); g.give(p, GUN.ar); g.give(p, GUN.ar, GUN.pistol); assert.deepEqual(p.guns.map(q => q.g), [GUN.pistol, GUN.ar]);
});

test('a power-up won inside the bunker lies on its floor and can be picked up', () => {
  const g = new Game(rng(4)), p = g.addPlayer(1, 'a', 0); g.wave = 3; g.phase = 'fight'; g.queue = []; Object.assign(p, { x: 6, z: 18, y: 0 });
  g.drop(0, 11.5, 'insta'); g.drop(-3, 13, 'ammo', true); const e = g.spawn('teacher', { x: 0, z: 13 }); g.dropsLeft = 1; const r = g.rand; g.rand = () => 0.01; e.y = 0; g.kill(e, p, 0); g.rand = r;
  assert.equal(g.drops.length, 3); assert.deepEqual(g.drops.map(d => d.y), [0, 0, 0]); Object.assign(p, { x: 0, z: 11.5 }); g.step(TICK); assert.ok(g.insta > 0);
});
