import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, TICK, ST } from '../shared/sim.js';
import * as W from '../shared/world.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { bundle } from '../tools/maps.mjs';
import { GUNS, GUN } from '../shared/guns.js';
import { weapons } from '../client/player.js';
import { gun, fill } from '../client/state.js';
const X0 = -14, Z0 = -2, F = -Math.PI / 2, EYE = 1.6, gale = GUNS[GUN.gale], iron = GUNS[GUN.lodestone];
const arena = (guns = [GUN.gale, GUN.lodestone], n = 1) => { const g = new Game(W.rng(5)), ps = []; for (let i = 1; i <= n; i++) { const p = g.addPlayer(i, 'P' + i, 0); p.guns = guns.map(q => ({ g: q, up: 0 })); Object.assign(p, { x: X0, y: 0, z: Z0, safe: 1e9 }); ps.push(p); } g.phase = 'fight'; g.wave = 1; g.open = 7; g.queue = ['teacher']; g.spawnT = 1e9; return { g, p: ps[0], ps }; };
// right: metres to the right of someone at the start looking east down the open yard, on: metres ahead
const put = (g, k, right, on, hp) => at(g, k, X0 + on, Z0 + right, hp), at = (g, k, x, z, hp) => { const e = g.spawn(k, { x, z }); Object.assign(e, { mode: 'hunt', t: 0, y: 0, top: 0 }); if (hp) e.hp = e.max = hp; return e; };
const run = (g, s, each) => { for (let t = 0; t < s; t += TICK) { for (const p of g.players.values()) { p.seen = g.time; p.hp = 100; p.down = 0; } each?.(); g.step(TICK); } };
const events = (g, t) => g.events.filter(e => e[0] === t);
const toward = (p, x, y, z) => [Math.atan2(p.x - x, p.z - z), Math.atan2(y - p.y - EYE, Math.hypot(x - p.x, z - p.z))];

test('the gale takes what stands in the cone and in reach, and nothing beside, behind or beyond it', () => {
  const { g, p } = arena(), hit = put(g, 'teacher', 0, 7), edge = put(g, 'teacher', Math.sin(0.4) * 6, Math.cos(0.4) * 6), side = put(g, 'teacher', 4, 2), back = put(g, 'teacher', 0, -3), far = put(g, 'teacher', 0, gale.range + 2);
  g.message(1, ['g', F, 0]); assert.deepEqual([hit, edge, side, back, far].map(e => g.enemies.includes(e)), [false, false, true, true, true]); assert.equal(events(g, 'GL').length, 1); assert.equal(p.kills, 2);
});
test('no wall lets the gale or the lump through, a shut door neither, an open one does', () => {
  const { g, p } = arena(); g.open = 0; Object.assign(p, { x: 0, z: 10 }); const e = at(g, 'teacher', 0, 5.5); assert.ok(!W.sees(0, EYE, 10, e.x, 1, e.z, g.mask)); g.message(1, ['g', 0, 0]); assert.ok(g.enemies.includes(e));
  Object.assign(g.irons, { length: 0 }); g.irons.push({ id: 99, pid: 1, p, x: 0, y: 0.3, z: 10, dmg: 1e6, pull: 6.5, t: 1, age: 0, fly: 0 }); const was = [e.x, e.z]; g.stepIrons(TICK); assert.equal(e.haul, 0); assert.deepEqual([e.x, e.z], was); run(g, 1.2); assert.ok(g.enemies.includes(e));
  g.open = 7; const f = at(g, 'teacher', 0, 5.5); p.ammoT.fill(2); g.message(1, ['g', 0, 0]); assert.ok(!g.enemies.includes(f));
});
test('survivors are thrown clear of the shooter and lie there without striking; dragons are pushed off their attack', () => {
  const { g } = arena(), e = put(g, 'principal', 0, 3, 1e6), d = g.spawn('fire'); d.hp = d.max = 1e6; Object.assign(d, { x: X0 + 8, y: 4, z: Z0, mode: 'aim', t: 1, n: 1, vx: 0, vz: 0 }); const x = e.x;
  g.message(1, ['g', F, 0.1]); assert.equal(e.hp, 1e6 - gale.dmg); assert.equal(e.mode, 'fell'); assert.equal(d.mode, 'orbit'); assert.ok(d.vx > 5 && d.hp < d.max); run(g, 1, () => { assert.notEqual(e.mode, 'wind'); }); assert.equal(e.st, ST.fell); assert.ok(e.x > x + 1); assert.ok(W.walkable(e.x, e.z)); run(g, 1.2); assert.notEqual(e.mode, 'fell');
});
test('neither wonder fires without owning it, while down, or faster than it can', () => {
  const { g, p } = arena([GUN.pistol]), e = put(g, 'teacher', 0, 4, 1e9); for (const m of [['g', 0, 0], ['i', 0, 0]]) for (let i = 0; i < 9; i++) g.message(1, m); assert.equal(e.hp, 1e9); assert.equal(g.irons.length, 0); assert.equal(g.events.filter(v => v[0] !== 'A').length, 0);
  p.guns = [{ g: GUN.gale, up: 0 }, { g: GUN.lodestone, up: 0 }]; let hp = e.hp, n = 0; run(g, 22, () => { e.x = X0 + 4; e.z = Z0; e.y = 0; for (let i = 0; i < 6; i++) g.message(1, ['g', F, 0]); if (e.hp < hp) { n += (hp - e.hp) / gale.dmg; hp = e.hp; } }); assert.ok(n > 15 && n <= 22 / gale.gap * 1.2 + 3, `${n} blasts in 22 s`);
  hp = e.hp; for (const w of [GUN.gale, GUN.lodestone]) for (let i = 0; i < 5; i++) g.message(1, ['h', e.id, 1, w, 1]); assert.equal(e.hp, hp, 'a wonder cannot be claimed as a bullet');
  p.down = 3; p.ammoT.fill(2); g.events = []; g.message(1, ['g', 0, 0]); g.message(1, ['i', 0, 0]); assert.equal(events(g, 'GL').length, 0); assert.equal(g.irons.length, 0);
  p.down = 0; for (const m of [['g'], ['g', 'x', {}], ['i', NaN, null], ['i', 1e99, -1e99]]) g.message(1, m); g.step(TICK); assert.ok([p.x, e.x, e.hp].every(Number.isFinite));
});
test('one lump each and three in all; a refused shot says so', () => {
  const { g } = arena([GUN.lodestone], 5); for (const id of [1, 1, 2, 3, 4, 5]) g.message(id, ['i', 0, -0.4]); assert.equal(g.irons.length, 3); assert.deepEqual(events(g, '?').map(e => [e[1], e[2]]), [[1, 'iron'], [4, 'iron'], [5, 'iron']]); run(g, iron.hold + 1); assert.equal(g.irons.length, 0); g.message(5, ['i', 0, -0.4]); assert.equal(g.irons.length, 1);
});
test('the lump drags the horde in, holds it, and crushes it with less at the rim', () => {
  const { g, p } = arena(), es = [[1.5, 3.5], [3, 6], [-3, 9], [0, 11]].map(q => put(g, 'teacher', ...q, 1e6)), out = put(g, 'teacher', 0, 18, 1e6), cx = X0 + 7, [yaw, pitch] = toward(p, cx, 0, Z0), d0 = es.map(e => Math.hypot(e.x - cx, e.z - Z0));
  g.message(1, ['i', yaw, pitch]); const o = g.irons[0]; assert.ok(Math.hypot(o.x - cx, o.z - Z0) < 0.7 && o.y < 0.6); run(g, iron.hold * 0.9, () => { for (const e of es) assert.ok(!['wind', 'strike'].includes(e.mode)); });
  es.forEach((e, i) => { assert.equal(e.st, ST.haul); assert.ok(Math.hypot(e.x - o.x, e.z - o.z) < Math.max(1.6, d0[i] * 0.5), `${i} still ${Math.hypot(e.x - o.x, e.z - o.z)} away`); }); assert.equal(out.hp, 1e6); run(g, 0.6); assert.equal(events(g, 'IX').length, 1); for (const e of es) { assert.ok(1e6 - e.hp > iron.dmg * 0.6 && 1e6 - e.hp <= iron.dmg); assert.equal(e.haul, 0); } run(g, 2); for (const e of es) assert.notEqual(e.mode, 'fell');
});
test('a dragon by the lump is slowed and hurt, and a body in the way drops it to the floor', () => {
  const { g, p } = arena(), d = g.spawn('storm'); d.hp = d.max = 1e6; const hold = () => Object.assign(d, { x: X0 + 7, y: 5, z: Z0, vx: 0, vy: 0, vz: 0, mode: 'orbit', t: 9 }); hold(); g.message(1, ['i', ...toward(p, X0 + 7, 5, Z0)]); const o = g.irons[0]; assert.ok(o.y < 0.5 && Math.hypot(o.x - X0 - 7, o.z - Z0) < 2.5); run(g, 1, hold); assert.equal(d.haul, o.id); hold(); run(g, 2.4, hold); assert.ok(d.hp < d.max);
});
test('wherever it lands, nobody is pulled through a wall, off a floor or to where he cannot walk', () => {
  const r = W.rng(77); for (let k = 0; k < 60; k++) {
    const { g, p } = arena(); const cells = []; while (cells.length < 9) { const x = -21 + r() * 56, z = -26 + r() * 50; if (W.walkable(x, z) && W.ground(x, z, 0.5, 7) < 0.6 && (!cells.length || Math.hypot(x - cells[0][0], z - cells[0][1]) < 7)) cells.push([x, z]); }
    const es = cells.slice(1).map(([x, z]) => at(g, r() < 0.2 ? 'principal' : 'teacher', x, z, 1e7)); es.forEach(e => W.pushOut(e, 7, 0.38, 1.2)); Object.assign(p, { x: 0, z: 14 }); g.irons.push({ id: 9, pid: 1, p, x: cells[0][0], y: 0.4 + r() * 2, z: cells[0][1], dmg: 1, pull: iron.pull, t: iron.hold, age: 0, fly: 0 });
    let last = es.map(e => ({ x: e.x, y: e.y, z: e.z })); run(g, iron.hold, () => { es.forEach((e, i) => { const q = last[i]; if (e.haul) { assert.ok(W.walkable(e.x, e.z) || !W.walkable(q.x, q.z), `${e.x},${e.z}`); assert.ok(Math.hypot(e.x - q.x, e.z - q.z) < 0.6); assert.ok(W.sees(q.x, q.y + 1, q.z, e.x, e.y + 1, e.z, g.mask)); } last[i] = { x: e.x, y: e.y, z: e.z }; }); });
  }
});
test('on the floors of the school too, stairs and ledges included', async () => {
  const dir = mkdtempSync(tmpdir() + '/arsenal-'); await bundle('shared/all.js', dir + '/sim.mjs'); const { sim, world: S } = await import(dir + '/sim.mjs'), P = S.paths(), r = W.rng(21), open = (1 << S.DOORS.length) - 1; let hauled = 0, thrown = 0;
  for (let k = 0; k < 80; k++) {
    const g = new sim.Game(W.rng(k)), p = g.addPlayer(1, 'A', 0); p.safe = 1e9; g.phase = 'fight'; g.wave = 11; g.open = open; g.queue = ['teacher']; g.spawnT = 1e9; const cells = []; for (let i = 0; i < 4000 && cells.length < 8; i++) { const n = r() * P.count | 0, [x, z] = S.cellPos(n), y = P.walk[n]; if (!cells.length || (Math.hypot(x - cells[0][0], z - cells[0][2]) < 6.5 && Math.abs(y - cells[0][1]) < 4)) cells.push([x, y, z]); }
    const es = cells.slice(1).map(([x, y, z]) => Object.assign(g.spawn('teacher', { x, y, z }), { mode: 'hunt', t: 0, hp: 1e7, max: 1e7 })), low = es.map(e => e.y); if (k & 1) { es.forEach(e => g.floor(e, r() * 18 - 9, r() * 18 - 9, 1.6)); thrown += es.length; } else g.irons.push({ id: 9, pid: 1, p, x: cells[0][0], y: cells[0][1] + 0.3, z: cells[0][2], dmg: 1, pull: 6.5, t: 2.4, age: 0, fly: 0 });
    for (let t = 0; t < 1.5; t += TICK) { p.seen = g.time; const was = es.map(e => [e.x, e.y, e.z]); g.step(TICK); es.forEach((e, i) => { if (!e.haul && e.mode !== 'fell') return; hauled += !!e.haul; assert.ok(S.walkable(e.x, e.z, e.y), `${e.x},${e.y},${e.z}`); assert.ok(Math.abs(e.y - was[i][1]) < 1, 'fell off a floor'); assert.ok(S.sees(was[i][0], was[i][1] + 1, was[i][2], e.x, e.y + 1, e.z, g.mask), 'through a wall'); }); } void low;
  }
  assert.ok(hauled > 200 && thrown > 100, `${hauled} ${thrown}`);
});
test('a round with both wonders going off all the time still ends', () => {
  const g = new Game(W.rng(12)), p = g.addPlayer(1, 'A', 0), q = g.addPlayer(2, 'B', 0); for (const o of [p, q]) o.guns = [{ g: GUN.gale, up: 0 }, { g: GUN.lodestone, up: 1 }]; g.wave = 6; g.open = 7; g.timer = 0; let t = 0;
  for (; t < 400 && !(g.wave === 7 && g.phase === 'wait'); t += TICK) { for (const o of [p, q]) { o.seen = g.time; o.hp = 100; o.down = 0; } Object.assign(p, { x: 0, y: 0, z: 14 }); Object.assign(q, { x: 18, y: 0, z: 0 }); if (g.phase === 'fight') for (const o of [p, q]) { const e = g.enemies.reduce((b, v) => (Math.hypot(v.x - o.x, v.z - o.z) < Math.hypot((b?.x ?? 1e9) - o.x, (b?.z ?? 1e9) - o.z) ? v : b), null); if (e) { const a = toward(o, e.x, e.y + 1, e.z); if (Math.hypot(e.x - o.x, e.z - o.z) < 14) g.message(o.id, ['g', ...a]); g.message(o.id, ['i', ...a]); } } g.step(TICK); g.events = []; for (const e of g.enemies) assert.ok([e.x, e.y, e.z, e.yaw, e.hp].every(Number.isFinite)); }
  assert.equal(g.phase, 'wait', `${g.enemies.length} left after ${t | 0} s: ${g.enemies.map(e => [e.k, e.mode, e.x | 0, e.z | 0])}`);
});
test('balance: guns stay in one family, wonders kill a crowd to round thirty and are rare in the box', () => {
  const g = new Game(W.rng(1)), hp = w => { g.wave = w; return g.baseHp(); }, held = q => q.mag * q.dmg * q.pellets / (q.mag * q.gap + q.reload), A = GUNS[GUN.ar]; for (const id of ['ppsh', 'garand', 'ak']) { const k = held(GUNS[GUN[id]]) / held(A); assert.ok(k > 0.95 && k < 1.45, `${id} ${k}`); }
  assert.ok(gale.dmg > hp(30) && iron.dmg > hp(30)); assert.ok((gale.mag + gale.reserve) <= 20 && (iron.mag + iron.reserve) <= 24); const all = GUNS.reduce((n, q) => n + q.box, 0), won = GUNS.filter(q => q.wonder); assert.equal(won.length, 3); assert.ok(won.every(q => q.box / all < 0.035));
  for (const q of GUNS) assert.ok(q.forged && q.forged !== q.name && q.forged.length < 16, q.name); assert.equal(new Set(GUNS.map(q => q.forged)).size, GUNS.length);
});
test('the phone sends the new messages, pays ammunition for them and keeps a second lump in the magazine', () => {
  const sent = [], view = { enemies: new Map(), tracer() {}, impact() {}, blood() {}, gust() {}, irons: new Map() }, inp = { held: {}, take: k => k === 'fire', touch: true }, go = s => { for (let t = 0; t < s; t += 1 / 60) weapons(1 / 60, inp, view, { send: m => sent.push(m) }, { mark() {} }); };
  const hold = id => { gun.ammo = {}; fill(GUN[id]); Object.assign(gun, { slots: [GUN[id]], up: {}, at: 0, want: -1, next: 0, reload: 0, swap: 0, run: 0, shots: 0, blade: 0, knife: false }); sent.length = 0; };
  hold('gale'); go(1); assert.deepEqual(sent.map(m => m[0]), ['g']); assert.equal(gun.ammo[GUN.gale].mag, gale.mag - 1); hold('lodestone'); go(1); assert.deepEqual(sent.map(m => m[0]), ['i']); view.irons.set(1, { pid: 0 }); go(3); assert.equal(sent.length, 1); assert.equal(gun.ammo[GUN.lodestone].mag, iron.mag - 1); view.irons.clear(); go(0.2); assert.equal(sent.length, 2);
  hold('double'); go(0.5); assert.equal(gun.ammo[GUN.double].mag, 0);
});
