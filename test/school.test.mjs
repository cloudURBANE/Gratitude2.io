// The school map: every room on every floor can be reached when its doors are open and not before, the yard waits for round 10, and rounds can be played out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { bundle } from '../tools/maps.mjs';
const dir = mkdtempSync(tmpdir() + '/school-'), entry = new URL('../shared/all.js', import.meta.url).pathname; void entry;
await bundle('shared/all.js', dir + '/sim.mjs'); const G = await import(dir + '/sim.mjs'); void writeFileSync;
const W = G.world, { Game, TICK, KINDS } = G.sim, { PADS, PERCHES, clearance } = G.sky, ALL = (1 << W.DOORS.length) - 1, LATE = W.roundOf(10, 1).open, PAID = ALL & ~LATE;
const near = (o, f = o.f || 0) => { for (let r = 0; r < 3; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const n = W.cellOf(o.x + i, o.z + j, f + 0.3); if (n >= 0 && Math.abs(W.paths().walk[n] - f) < 0.5) return { x: W.cellPos(n)[0], z: W.cellPos(n)[1], y: f }; } return null; };
const reach = (from, to, open) => { const f = W.flow(W.newField(), [to], W.solids(open, -1)); return f[W.cellOf(from.x, from.z, from.y)] < 1e8; };
const PLACES = [...W.WALLBUYS, ...W.SHRINES, ...W.BOXES, { ...W.FORGE_AT, zone: W.VAULT }, { x: W.TURRET_AT.x, z: W.TURRET_AT.z - 1, f: W.TURRET_AT.y, zone: W.HALL }, ...W.BURROWS.map(b => ({ zone: b[0], x: b[1], z: b[2], f: b[3] })), ...W.WINDOWS.map(w => ({ zone: w.zone, x: w.inn[0], z: w.inn[1], f: w.f }))];

test('everything you can use or meet is in the room it says, and can be walked to and back once the doors are open', () => {
  for (const p of PLACES) { const q = near(p); assert.ok(q, `no floor at ${JSON.stringify(p)}`); assert.equal(W.zoneOf(q.x, q.z, q.y), p.zone, JSON.stringify(p)); assert.ok(reach(W.SPAWN, q, ALL), `cannot get to ${JSON.stringify(p)}`); assert.ok(reach(q, W.SPAWN, ALL), `cannot get back from ${JSON.stringify(p)}`); }
});
test('shut doors really shut: a room opens only by way of open doors, for feet as well as on paper', () => {
  for (let open = 0; open < 2048; open += 23) for (const p of PLACES) { const q = near(p); assert.equal(reach(W.SPAWN, q, open), W.zoneOpen(p.zone, open), `${open.toString(2)} zone ${p.zone}`); }
});
test('nine rounds indoors, then the yard: no dragons and no way out before round 10', () => {
  for (let w = 1; w < 10; w++) { const r = W.roundOf(w, 8); assert.ok(!r.mega && !r.elder && !r.dragons && !r.open, `round ${w}`); }
  assert.ok(W.roundOf(10, 1).elder && W.roundOf(20, 1).mega && W.roundOf(30, 1).elder && W.roundOf(5, 1).bots); assert.ok(!W.zoneOpen(W.YARD, PAID) && W.zoneOpen(W.YARD, 1 | LATE));
  const g = new Game(() => 0.4); g.addPlayer(1, 'A', 0); g.players.get(1).pts = 1e6; W.DOORS.forEach((d, i) => { if (d.late) { Object.assign(g.players.get(1), { x: d.x, y: d.f, z: d.z }); g.use(g.players.get(1), 'door', i); } }); assert.equal(g.open, 0, 'the late doors are not for sale');
  g.wave = 9; g.startWave(); assert.equal(g.open, LATE); assert.ok(g.turret.on && g.queue.includes('frost'));
});
function play(seed, wave, open, spot, secs) {
  const r = W.rng(seed), g = new Game(r), p = g.addPlayer(1, 'A', 0); g.wave = wave - 1; g.open = open; g.timer = 0.1; const trace = { far: 0, dragons: 0, hurt: 0, near: 0 };
  for (let t = 0; t < secs; t += TICK) { Object.assign(p, { x: spot.x, y: spot.y, z: spot.z, hp: 100, down: 0, seen: g.time }); g.step(TICK); for (const e of g.enemies) { assert.ok(Number.isFinite(e.x + e.y + e.z)); if (KINDS.indexOf(e.k) >= 4) { trace.dragons++; assert.ok(e.y > 0.3, 'dragon under the ground'); continue; } assert.ok(e.y > -5.3 && e.y < 7.2, `${e.k} at height ${e.y}`); if (Math.hypot(e.x - p.x, e.z - p.z) < 2 && Math.abs(e.y - p.y) < 2) trace.near++; } if (g.time % 3 < TICK) for (const e of [...g.enemies]) if (Math.hypot(e.x - p.x, e.z - p.z) < 3 && Math.abs(e.y - p.y) < 2) g.kill(e, p, 0, 0); g.events = []; }
  trace.left = g.enemies.length + g.queue.length; trace.wave = g.wave; trace.g = g; return trace;
}
const HERE = { bridge: [0, -8, 4.8, 10], class: [-28, 9, 0, 1], library: [-28, -8.6, 0, 1], deck: [-24, -7, 4.8, 1], dorm: [-27, 15, 4.8, 1], ropes: [-26, -18.5, 0, 1], tower: [-17.5, -21, 6.4, 1], hall: [2, -21, 1.4, 1], gallery: [0, -28.6, 6.4, 1], chapel: [22, -23, 1.4, 1], infirmary: [27, -7, 0, 1], ward: [28, -10, 4.8, 1], refectory: [28, 6, 0, 1], vault: [0, 6, -5, 1] };
for (const [name, [x, z, y]] of Object.entries(HERE)) test(`the dead reach you in the ${name}`, () => { const q = near({ x, z, f: y }); assert.ok(q, 'a place to stand'); const t = play(3, 6, PAID, q, 75); assert.equal(t.dragons, 0); assert.ok(t.near > 20, `only ${t.near} close`); });
test('round 10 is fought in the yard with the Elder', () => { const t = play(5, 10, PAID, { x: 4, y: 0, z: 2 }, 60); assert.ok(t.dragons > 200); assert.ok(t.near > 10); });
test('dragons have room: pads and perches in the yard are clear and it is open sky', () => {
  assert.ok(PADS.length >= 3, `${PADS.length} pads`); for (const p of [...PADS, ...PERCHES]) assert.equal(W.zoneOf(p.x, p.z, 0), W.YARD); assert.ok(clearance(2, 4, 5) < 5);
});
test('nobody can stand in a wall or leave the school', () => {
  const r = W.rng(9), mask = W.solids(ALL, 0); for (let i = 0; i < 4000; i++) { const b = { x: r() * 66 - 33, z: r() * 48 - 30, y: 0 }; const n = W.cellOf(b.x, b.z, r() < 0.5 ? 0 : 7); if (n < 0) continue; b.y = W.paths().walk[n]; [b.x, b.z] = W.cellPos(n); const a = r() * 6.28; for (let k = 0; k < 120; k++) { b.x += Math.cos(a) * 0.19; b.z += Math.sin(a) * 0.19; W.pushOut(b, mask); b.y = Math.max(W.ground(b.x, b.z, b.y, mask), b.y - 0.4); } assert.ok(b.x > -34 && b.x < 34 && b.z > -31 && b.z < 18.6 && b.y > -5.2, `${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.z.toFixed(1)}`); }
});
