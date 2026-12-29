import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, TICK, KINDS } from '../shared/sim.js';
import { iceRoom, attack } from '../shared/frost.js';
const seeded = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const step = g => { for (const p of g.players.values()) { p.seen = g.time; p.hp = 100; } g.step(TICK); };
const fight = ice => { const g = new Game(seeded(), ice); g.addPlayer(1, 'A', 0); for (let i = 0; i < 60 / TICK && g.phase !== 'fight'; i++) step(g); for (let i = 0; i < 5 / TICK; i++) step(g); return g; };

test('only ICE rooms are ice rooms', () => { for (const r of ['ICE', 'ice', 'ICE2']) assert.ok(iceRoom(r)); for (const r of ['', 'DOJO', 'NICE', 'ICEAGE', null]) assert.ok(!iceRoom(r)); });
test('the elder comes in round 1 of an ice game, and never otherwise', () => { assert.ok(fight(true).enemies.some(e => e.k === 'frost')); assert.ok(!fight(false).enemies.some(e => e.k === 'frost')); });
test('someone who joins late sees the same dragon', () => { const g = fight(true); g.addPlayer(2, 'B', 1); g.step(TICK); const s = g.snapshot(0), e = s.e.find(q => q[1] === KINDS.indexOf('frost')); assert.ok(e); assert.equal(s.p.length, 2); });
test('ice from the ground warns first, then hits', () => { const g = fight(true), e = g.enemies.find(q => q.k === 'frost'), p = g.players.get(1); g.zones = []; g.events = []; e.n = 1; attack(g, e, p, e.x, e.y, e.z); assert.ok(g.zones.length >= 1); assert.ok(g.zones.every(o => o.k === 'ice' && o.t > 0.9)); assert.ok(g.events.some(q => q[0] === 'Z')); });
test('it can be killed and pays everyone', () => { const g = fight(true); g.addPlayer(2, 'B', 1); const e = g.enemies.find(q => q.k === 'frost'), was = g.players.get(2).pts; g.wound(e, g.players.get(1), 1e9, 0, 0); assert.ok(!g.enemies.includes(e)); assert.ok(g.players.get(2).pts > was); });
test('a saved ice match stays an ice match', () => { const g = fight(true); g.wave = 3; const h = new Game(seeded()); assert.ok(h.restore(g.save())); assert.equal(h.ice, true); });
