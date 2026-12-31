import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, TICK, KINDS, cleanName, STAT, ST } from '../shared/sim.js';
import * as W from '../shared/world.js';
import { GUNS, GUN, PERKS } from '../shared/guns.js';
const { rng } = W;
const run = (g, s, each) => { for (let t = 0; t < s; t += TICK) { for (const p of g.players.values()) p.seen = g.time; each?.(); g.step(TICK); } };
const at = (p, x, z, y = 0) => Object.assign(p, { x, y, z });
const quiet = g => { g.phase = 'fight'; g.wave ||= 1; g.queue = ['teacher']; g.spawnT = 1e9; };

test('twelve rounds run, a robot round on 5, a boss on 10, everything stays finite and inside', () => {
  const g = new Game(rng(1)); g.addPlayer(1, 'Dad', 0); g.addPlayer(2, 'Kid', 1); g.open = 7; const seen = new Set(), bosses = [];
  for (let t = 0; t < 1500 && g.wave < 13; t += TICK) {
    for (const p of g.players.values()) { p.seen = g.time; p.hp = 100; p.down = 0; } g.step(TICK);
    for (const e of g.enemies) { seen.add(e.k); assert.ok([e.x, e.y, e.z, e.yaw].every(Number.isFinite), e.k); assert.ok(Math.hypot(e.x, e.z) < 95); }
    if (g.rand() < 0.08) for (const e of [...g.enemies].slice(0, 3)) g.wound(e, g.players.get(1), 5000, 1, 1);
    for (const v of g.snapshot(0).ev) if (v[0] === 'W' && v[2]) bosses.push(v[1], v[2]);
  }
  assert.equal(g.wave, 13); assert.deepEqual(bosses, [5, 2, 10, 1]); assert.equal(seen.size, KINDS.length - 1);      // all but the Elder Ice Dragon, which keeps to ice maps
});
test('horde breaks boards, climbs in and hurts someone who stands still; game ends', () => {
  const g = new Game(rng(2)); g.addPlayer(1, 'Solo', 0); let over = false, climbed = false, torn = 0;
  run(g, 260, () => { for (const v of g.events) { if (v[0] === 'O') over = true; if (v[0] === 'W-') torn++; } for (const e of g.enemies) if (e.st === ST.climb) climbed = true; g.events = []; });
  assert.ok(torn >= 5 && climbed && over, `${torn} ${climbed} ${over}`);
});
test('every map waits for active players to choose Ready before restarting',()=>{
  const g=new Game(rng(22));g.addPlayer(1,'A',0);g.addPlayer(2,'B',1);g.phase='over';
  const tick=(n,active=[1,2])=>{for(let i=0;i<n;i++){for(const id of active)g.players.get(id).seen=g.time;g.step(.1);}};
  g.message(1,['again']);tick(60);assert.equal(g.phase,'over');assert.equal(g.timer,0);
  assert.deepEqual(g.snapshot(0).stats,{1:[0,true],2:[0,false]});
  g.message(2,['again']);tick(51);assert.equal(g.phase,'wait');
});
test('skeletons reach the player from every burrow and window, round corners and up the tower', () => {
  for (const [px, pz, py] of [[0, 14, 0], [-14, -20, 0], [30, 18, 0], [1, -9, 4]]) for (const k of ['teacher', 'sub', 'principal']) {
    const g = new Game(rng(7)); const p = g.addPlayer(1, 'A', 0); quiet(g); g.open = 7; at(p, px, pz, py);
    for (const b of W.BURROWS) { const e = g.spawn(k, { x: b[1], z: b[2] }); e.top = 5; }
    const left = new Set(g.enemies.map(e => e.id)); run(g, 45, () => { p.hp = 100; p.down = 0; for (const e of g.enemies) if (Math.hypot(e.x - p.x, e.z - p.z) < 4.2 && Math.abs(e.y - p.y) < 1.6) left.delete(e.id); });
    assert.ok(left.size <= (py ? 3 : 0), `${k} to ${px},${pz}: ${left.size} stuck ${g.enemies.filter(e => left.has(e.id)).map(e => [e.x | 0, e.z | 0, e.y])}`);
  }
});
test('an attack is telegraphed and can be dodged', () => {
  const g = new Game(rng(3)), p = g.addPlayer(1, 'A', 0); quiet(g); at(p, 0, 14); const e = g.spawn('teacher', { x: 0, z: 12.6 }); let dodge = true, wound = 0, winds = 0;
  run(g, 12, () => { p.safe = 0; if (e.mode === 'wind') { winds++; if (dodge) at(p, 0, e.z > 14 ? e.z - 4 : e.z + 4); } else at(p, e.x, Math.min(18.5, e.z + 1.3)); for (const v of g.events) if (v[0] === 'D') wound++; g.events = []; });
  assert.ok(winds > 0); assert.equal(wound, 0); dodge = false; p.hp = 1e4; run(g, 6, () => { p.safe = 0; for (const v of g.events) if (v[0] === 'D') wound++; g.events = []; }); assert.ok(wound > 0);
});
test('every dragon attack can land', () => {
  const kinds = new Set();
  // in the open, and in a corner where the rock leaves no room to dive
  for (const k of ['fire', 'ice', 'storm', 'earth', 'mega']) for (const [x, z] of [[18, 0], [-14, -20]]) { const g = new Game(rng(5)), p = g.addPlayer(1, 'A', 0); quiet(g); g.wave = 5; g.open = 7; at(p, x, z); g.spawn(k); run(g, 90, () => { p.hp = 100; p.down = 0; p.safe = 0; for (const v of g.events) if (v[0] === 'D') kinds.add(v[5]); g.events = []; }); }
  for (const k of ['fire', 'ice', 'storm', 'rock', 'slam', 'claw']) assert.ok(kinds.has(k), 'missing ' + k + ' in ' + [...kinds]);
});
test('doors, wall guns, shrines and the forge cost points and need you there', () => {
  const g = new Game(rng(4)), p = g.addPlayer(1, 'A', 0); quiet(g);
  g.message(1, ['u', 'door', 0]); assert.equal(g.open, 0); at(p, 0, 9.5); g.message(1, ['u', 'door', 0]); assert.equal(g.open, 0, 'too poor');
  p.pts = 20000; g.message(1, ['u', 'door', 0]); assert.equal(g.open, 1); assert.equal(p.pts, 19250);
  at(p, -1.6, 18.5); g.message(1, ['u', 'wall', 0, 0]); assert.deepEqual(p.guns.map(q => q.g), [GUN.pistol, GUN.shotgun]); assert.equal(p.pts, 18750);
  g.message(1, ['u', 'wall', 0, 0]); assert.equal(p.pts, 18500, 'ammo is half price');
  at(p, 13, -5); g.message(1, ['u', 'wall', 1, GUN.pistol]); assert.deepEqual(p.guns.map(q => q.g).sort(), [GUN.ar, GUN.shotgun].sort());
  at(p, -16.5, -16); g.message(1, ['u', 'perk', 1]); assert.equal(p.perks, 1); assert.equal(p.hp, 230); const m = p.pts; g.message(1, ['u', 'perk', 1]); assert.equal(p.pts, m);
  at(p, 23.5, 9.5); g.message(1, ['u', 'forge', 0, GUN.ar]); assert.equal(p.guns.find(q => q.g === GUN.ar).up, 1); assert.equal(PERKS.length, 4);
});
test('the mystery box rolls, offers, hands over and eventually moves', () => {
  const g = new Game(rng(8)), p = g.addPlayer(1, 'A', 0); quiet(g); g.open = 7; p.pts = 1e6; const got = new Set(); let moved = 0;
  for (let i = 0; i < 90; i++) { const b = W.BOXES[g.box.at]; at(p, b.x, b.z + 1.5); const was = g.box.at; g.message(1, ['u', 'box', 0, 0]); assert.equal(g.box.st, 1); run(g, 4); if (g.box.at !== was) { moved++; continue; } assert.equal(g.box.st, 2); g.message(1, ['u', 'box', 0, p.guns[0].g]); got.add(p.guns.at(-1).g); got.add(p.guns[0].g); }
  assert.ok(moved > 2); assert.ok(got.size >= 8, [...got].join());
});
test('power ups work and round ten unlocks the death machine and the turret', () => {
  const g = new Game(rng(9)), p = g.addPlayer(1, 'A', 0); g.wave = 9; g.startWave(); assert.ok(p.death > 25 && g.turret.on); quiet(g); p.guns = [{ g: 0, up: 0 }]; const e = g.spawn('fire'); const hp = e.hp; g.message(1, ['h', e.id, 0, GUN.minigun]); assert.ok(e.hp < hp);
  at(p, 0, -6.6, 4); g.message(1, ['u', 'turret']); assert.equal(g.turret.pid, 1); const h2 = e.hp; g.message(1, ['h', e.id, 0, 101]); assert.ok(e.hp < h2);
  for (let i = 0; i < 4; i++) g.spawn('teacher', { x: -14, z: -20 }); g.power(p, 3); assert.equal(g.enemies.filter(q => q.k === 'teacher').length, 0);
  g.power(p, 1); const n = g.spawn('principal', { x: -14, z: -20 }); g.message(1, ['h', n.id, 0, 0]); assert.ok(!g.enemies.includes(n)); g.power(p, 2); const m = p.pts; g.earn(p, 10); assert.equal(p.pts, m + 20);
});
test('you only fire guns you own, at their real rate, and bad input is ignored', () => {
  const g = new Game(rng(4)), p = g.addPlayer(1, 'A', 0); quiet(g); const e = g.spawn('mega'); g.message(1, ['h', e.id, 1, GUN.sniper]); assert.equal(e.hp, e.max);
  for (let i = 0; i < 500; i++) g.message(1, ['h', e.id, 1, 0]); assert.ok(e.max - e.hp <= 4 * 36 * 2 + 1, String(e.max - e.hp));
  for (const bad of [null, {}, [], ['s'], ['s', 'x', NaN, {}, [], null], ['h', 'q'], ['h', 999], [{}], ['u'], ['u', 'door', 99], ['u', 'wall', -1], ['u', 'perk', 1e9], ['x', 'a'], ['h', e.id, 1, 77], ['h', e.id, 1, -1]]) g.message(1, bad);
  g.message(1, ['s', 1e9, 1e9, -1e9, 0, 0, 0, 0, 99]); g.step(TICK); assert.ok(Math.abs(p.x) <= W.ARENA); assert.ok(GUNS[p.held]); assert.equal(cleanName('<b>Max</b>  "x"'), 'bMaxb x'); assert.equal(cleanName(''), 'Ninja');
});
test('revive, and players cannot leave the map or pass a shut door or window', () => {
  const g = new Game(rng(3)), a = g.addPlayer(1, 'A', 0), b = g.addPlayer(2, 'B', 1); quiet(g); a.safe = 0; g.hurt(a, 500, 0, 0, 'x'); assert.ok(a.down > 0); b.x = a.x + 1; run(g, 3); assert.equal(a.down, 0);
  const r = rng(11), f = W.flow(W.newField(), [{ x: 0, z: 14 }], 0);
  for (let i = 0; i < 400; i++) { const q = { x: 0, y: 0, z: 14 }, d = r() * 6.283; let yaw = d; for (let k = 0; k < 260; k++) { yaw += (r() - 0.5) * 0.5; q.x += Math.cos(yaw) * 0.2; q.z += Math.sin(yaw) * 0.2; W.pushOut(q, 0); } assert.equal(W.zoneOf(q.x, q.z), 0, `${q.x} ${q.z}`); }
  for (let i = 0; i < 400; i++) { const q = { x: 24, y: 0, z: 0 }; let yaw = r() * 6.283; for (let k = 0; k < 400; k++) { yaw += (r() - 0.5) * 0.4; q.x += Math.cos(yaw) * 0.2; q.z += Math.sin(yaw) * 0.2; W.pushOut(q, 7); q.y = W.ground(q.x, q.z, q.y); } assert.ok(q.x > -21 && q.x < 36 && q.z > -26 && q.z < 26, `${q.x} ${q.z}`); }
  assert.ok(f.some(v => v < 1e8)); assert.ok(STAT.teacher.wind > 0.3);
});

test('a nuke that ends a robot round still leaves its Max Ammo', () => {
  const g = new Game(rng(4)), p = g.addPlayer(1, 'a', 0); g.wave = 4; for (let i = 0; i < 20 * 60 && !(g.wave === 5 && g.enemies.length); i++) { g.step(TICK); p.seen = g.time; p.hp = 100; }
  assert.ok(g.bots && g.enemies.length); g.queue.length = 0; g.drops.length = 0; g.drop(p.x, p.z, 'nuke', true, p.y); for (let i = 0; i < 40 && g.enemies.length; i++) g.step(TICK);
  assert.equal(g.enemies.length, 0); assert.ok(g.drops.some(d => d.k === 0));
});
test('robot rounds are robots only, come in packs and leave a Max Ammo', () => {
  const g = new Game(rng(4)), p = g.addPlayer(1, 'a', 0); g.wave = 4; let peak = 0, seen = new Set(), ammo = 0;
  for (let i = 0; i < 20 * 200 && !(g.wave === 5 && g.phase !== 'fight'); i++) { g.step(TICK); p.seen = g.time; p.hp = 100; p.down = 0; if (g.wave !== 5) continue; for (const e of g.enemies) seen.add(e.k); peak = Math.max(peak, g.enemies.length); if (i % 10 === 0 && g.enemies.length > 6) g.wound(g.enemies[0], p, 1e4, 0, 0); if (!g.queue.length && g.enemies.length) g.wound(g.enemies[0], p, 1e4, 0, 0); ammo += g.drops.filter(d => d.k === 0).length; }
  assert.deepEqual([...seen], ['bot']); assert.ok(peak >= 6, 'peak ' + peak); assert.ok(ammo > 0);
});
