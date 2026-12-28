import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, STAT, TICK, KINDS, cleanName } from '../shared/sim.js';
import { rng, terrain, ground, pushOut, raycast, colliders, ARENA } from '../shared/world.js';

const run = (g, s, each) => { for (let t = 0; t < s; t += TICK) { for (const p of g.players.values()) p.seen = g.time; each?.(); g.step(TICK); } };
const shootAll = (g, id) => { for (const e of g.enemies) { g.players.get(id).ammo = [6, 2]; g.message(id, ['h', e.id, 1, 1]); } };

test('a match runs through ten waves, with a mega dragon on 5 and 10', () => {
  const g = new Game(rng(1)); g.addPlayer(1, 'Dad', 0); g.addPlayer(2, 'Kid', 1);
  const seen = new Set(), bosses = [];
  for (let t = 0; t < 900 && g.wave < 11; t += TICK) {
    for (const p of g.players.values()) { p.seen = g.time; p.hp = 100; p.down = 0; }
    g.step(TICK);
    for (const e of g.enemies) { seen.add(e.k); assert.ok([e.x, e.y, e.z, e.yaw].every(Number.isFinite), e.k); }
    if (Math.random() < 0.05) shootAll(g, 1);
    for (const v of g.snapshot(0).ev) if (v[0] === 'W' && v[2]) bosses.push(v[1]);
  }
  assert.equal(g.wave, 11); assert.deepEqual(bosses, [5, 10]); assert.equal(seen.size, KINDS.length);
});
test('enemies actually hurt a player who stands still, then solo ends after the spare lives', () => {
  const g = new Game(rng(2)); g.addPlayer(1, 'Solo', 0);
  const kinds = new Set(); let over = false;
  run(g, 400, () => { for (const v of g.events) { if (v[0] === 'D') kinds.add(v[5]); if (v[0] === 'O') over = true; } g.events = []; });
  assert.ok(kinds.size >= 2, [...kinds].join()); assert.ok(over);
});
test('every dragon attack can land', () => {
  const kinds = new Set();
  for (const k of ['fire', 'ice', 'storm', 'earth', 'mega']) {
    const g = new Game(rng(5)); const p = g.addPlayer(1, 'A', 0); g.wave = 5; g.phase = 'fight'; g.queue = ['viper']; g.spawnT = 1e9;
    g.spawn(k);
    run(g, 90, () => { p.hp = 100; p.down = 0; p.safe = 0; for (const v of g.events) if (v[0] === 'D') kinds.add(v[5]); g.events = []; });
  }
  for (const k of ['fire', 'ice', 'storm', 'rock', 'slam', 'claw']) assert.ok(kinds.has(k), 'missing ' + k + ' in ' + [...kinds]);
});
test('team mate revives a downed ninja', () => {
  const g = new Game(rng(3)); const a = g.addPlayer(1, 'A', 0), b = g.addPlayer(2, 'B', 1);
  a.safe = 0; g.hurt(a, 500, 0, 0, 'x'); assert.ok(a.down > 0);
  b.x = a.x + 1; run(g, 2.5); assert.equal(a.down, 0); assert.ok(a.hp >= 60); assert.ok(b.score >= 100);
});
test('fire rate is enforced and bad input is ignored', () => {
  const g = new Game(rng(4)); const p = g.addPlayer(1, 'A', 0); const e = g.spawn('mega');
  for (let i = 0; i < 500; i++) g.message(1, ['h', e.id, 1, 1]);
  assert.ok(e.max - e.hp <= 2 * 240 * 2.2 + 1);
  for (const bad of [null, {}, [], ['s'], ['s', 'x', NaN, {}, [], null], ['h', 'q'], ['h', 999], [{}]]) g.message(1, bad);
  g.message(1, ['s', 1e9, 1e9, -1e9, 0, 0, 0, 0]);
  assert.ok(Math.abs(p.x) <= ARENA && Number.isFinite(p.y)); g.step(TICK);
  assert.equal(cleanName('<b>Max</b>  "x"'), 'bMaxb x'); assert.equal(cleanName(''), 'Ninja');
});
test('dragons stay in the sky and snakes stay on the ground', () => {
  const g = new Game(rng(6)); const p = g.addPlayer(1, 'A', 0); g.wave = 8; g.phase = 'fight'; g.queue = ['viper']; g.spawnT = 1e9;
  for (const k of KINDS) g.spawn(k);
  run(g, 60, () => { p.hp = 100; p.down = 0; p.x = Math.sin(g.time * 0.2) * 40; p.z = Math.cos(g.time * 0.2) * 40; p.y = ground(p.x, p.z, terrain(p.x, p.z));
    for (const e of g.enemies) { assert.ok(e.y > terrain(e.x, e.z) - 1.2 && e.y < 60, e.k + ' ' + e.y); assert.ok(Math.hypot(e.x, e.z) < 100); } });
});
test('nobody gets stuck: walls push out, towers stop bullets, the stairs climb', () => {
  const r = rng(9);
  for (let i = 0; i < 3000; i++) {
    const b = { x: r() * 110 - 55, y: 0, z: r() * 110 - 55 }; b.y = terrain(b.x, b.z);
    for (let k = 0; k < 6; k++) pushOut(b);
    assert.ok(Math.hypot(b.x, b.z) <= ARENA + 0.5);
  }
  assert.ok(raycast(0, 1.6, 10, 0, 0, -1, 100) < 16);
  const w = { x: -14, y: 0, z: -9 };
  for (let i = 0; i < 160; i++) { w.x += 0.09; pushOut(w); w.y = ground(w.x, w.z, w.y); }
  assert.ok(w.y >= 3.99 && w.x > -2, JSON.stringify(w)); assert.ok(colliders.length > 60);
});
