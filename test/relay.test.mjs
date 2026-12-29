import test from 'node:test';
import assert from 'node:assert/strict';
import { Relay, RELAY } from '../shared/relay.js';
const room = () => { let t = 1000; const r = new Relay(() => t); return { r, wait: ms => { t += ms; }, add(name, key) { const got = [], me = { got, closed: '' }; me.id = r.join({ name, color: 2, key }, s => got.push(JSON.parse(s)), why => { me.closed = why; }); return me; } }; };
const last = p => p.got[p.got.length - 1];

test('the first one in leads, and everyone learns who is there', () => {
  const { r, add } = room(), a = add('Dad'), b = add('Son'); assert.deepEqual(a.got[0], ['you', 1, 1, [[1, 'Dad', 2]]]); assert.deepEqual(b.got[0], ['you', 2, 1, [[1, 'Dad', 2], [2, 'Son', 2]]]); assert.deepEqual(last(a), ['in', 2, 'Son', 2]); assert.deepEqual(r.peek(), { p: ['Dad', 'Son'], w: 0, max: 4 });
});
test('messages reach the others with the sender on them, never the sender, and private ones reach one player', () => {
  const { r, add } = room(), a = add('A'), b = add('B'), c = add('C'), n = a.got.length; r.message(a.id, '["p",1,2]'); assert.deepEqual(last(b), [1, 'p', 1, 2]); assert.deepEqual(last(c), [1, 'p', 1, 2]); assert.equal(a.got.length, n); r.message(a.id, '["@",3,"dmg",5]'); assert.deepEqual(last(c), [1, 'dmg', 5]); assert.deepEqual(last(b), [1, 'p', 1, 2]);
});
test('only the host describes the world, and nobody can speak for the room', () => {
  const { r, add } = room(), a = add('A'), b = add('B'), n = a.got.length; r.message(b.id, '["s",9]'); r.message(b.id, '["host",2]'); r.message(b.id, '["out",1]'); assert.equal(a.got.length, n); r.message(a.id, '["s",4]'); assert.deepEqual(last(b), [1, 's', 4]); assert.equal(r.peek().w, 4);
});
test('when the host leaves or goes quiet, another player takes over', () => {
  const { r, wait, add } = room(), a = add('A'), b = add('B'), c = add('C'); r.message(a.id, '["s",1]'); wait(1000); r.message(b.id, '["p"]'); assert.equal(r.host, a.id); wait(RELAY.quiet); r.message(b.id, '["p"]'); assert.equal(r.host, b.id); assert.ok(c.got.some(m => m[0] === 'host' && m[1] === b.id)); r.leave(b.id); assert.ok([a.id, c.id].includes(r.host)); r.leave(a.id); r.leave(c.id); assert.equal(r.host, 0); assert.equal(add('D').id, r.host);
});
test('a fifth player is turned away, a phone that reconnects takes its own place back', () => {
  const { r, add } = room(); add('A', 'ka'); add('B', 'kb'); add('C'); add('D'); const e = add('E'); assert.equal(e.id, 0); assert.deepEqual(e.got, [['full', 4]]); const b2 = add('B', 'kb'); assert.ok(b2.id > 0); assert.equal(r.who.size, 4);
});
test('junk, floods and strange names do no harm', () => {
  const { r, wait, add } = room(), a = add('<b>x</b>\u0000'), b = add('   '); assert.equal(r.who.get(a.id).name, 'bxb'); assert.equal(r.who.get(b.id).name, 'Ninja 2'); const n = b.got.length; for (const s of ['{', '{}', '[]', '[1]', 'null', '"x"', '["p","' + 'x'.repeat(7000) + '"]', 5]) r.message(a.id, s); assert.equal(b.got.length, n); for (let i = 0; i < 500; i++) r.message(a.id, '["p"]'); assert.ok(b.got.length - n <= RELAY.burst); wait(1000); const k = b.got.length; for (let i = 0; i < 100; i++) r.message(a.id, '["p"]'); assert.equal(b.got.length - k, RELAY.rate);
});
