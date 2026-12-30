// The room on the server (worker/index.js): who comes back to what. Runs the real class with stand-in sockets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const fake = { 'cloudflare:workers': 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', '../dist/site.js': 'export default {}; export const BUILD = "test", MEDIA = {};' };
registerHooks({ resolve: (s, c, next) => fake[s] ? { url: 'data:text/javascript,' + encodeURIComponent(fake[s]), shortCircuit: true } : next(s, c) });
class Sock { constructor() { this.on = {}; this.got = []; } accept() {} send(t) { this.got.push(JSON.parse(t)); } close(code = 1005) { this.end(code); } end(code) { if (this.gone) return; this.gone = true; this.on.close?.({ code }); } addEventListener(k, f) { this.on[k] = f; } last(t) { return this.got.filter(m => m.t === t).pop(); } say(...m) { this.on.message({ data: JSON.stringify(m) }); } }
let made; globalThis.WebSocketPair = class { constructor() { made = new Sock(); this[0] = {}; this[1] = made; } };
const Real = globalThis.Response; globalThis.Response = class extends Real { constructor(b, o) { super(b, o?.status === 101 ? { status: 200 } : o); } };
const { GameRoom } = await import('../worker/index.js');
const { TICK } = await import('../shared/sim.js');

async function room(t, disk = new Map()) {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1e12 });
  let ready; const ctx = { storage: { get: async k => structuredClone(disk.get(k)), put: async (k, v) => { disk.set(k, structuredClone(v)); }, delete: async k => disk.delete(k) }, waitUntil() {}, blockConcurrencyWhile: f => (ready = f()) };
  const r = new GameRoom(ctx, {}); r.tell = () => {}; await ready;
  const join = async (key, back) => { await r.fetch(new Request(`https://x/ws?room=A&name=${key}&color=1&key=${key}${back ? '&back=1' : ''}`)); return made; };
  const wait = s => { for (let i = 0; i < Math.round(s / TICK); i++) { for (const p of r.game.players.values()) p.seen = r.game.time; t.mock.timers.tick(TICK * 1000); } };
  // Somebody has got far: round 7, a big gun, money
  const rich = () => { r.game.wave = 7; r.game.phase = 'wait'; r.game.timer = 500; for (const p of r.game.players.values()) { p.pts = 9000; p.guns = r.game.players.size ? [...p.guns, { ...p.guns[0], g: 4 }] : p.guns; } };
  const mine = s => { const m = s.last('s'); return m.p.find(p => p[0] === s.last('hi').id); };
  return { r, join, wait, rich, mine, disk };
}
const fresh = (h, s) => { const m = s.last('s'), p = h.mine(s); assert.equal(m.w, 0); assert.equal(m.ph, 'wait'); assert.equal(p[8], 500); assert.equal(p[18].length, 1, 'only the pistol'); };
const lose = h => { h.r.game.phase = 'over'; h.r.game.timer = 16; };

test('leaving and pressing Play again is a new match, not the old one with the old gun', async t => {
  const h = await room(t), a = await h.join('ann'); h.rich(); h.wait(.2); assert.equal(h.mine(a)[8], 9000);
  a.end(1000); const b = await h.join('ann'); h.wait(.2); fresh(h, b); assert.equal(b.last('hi').same, false);
});
test('the match somebody just walked out of is not handed to the next player', async t => {
  const h = await room(t), a = await h.join('ann'); h.rich(); h.wait(.2); a.end(1000); const b = await h.join('ben'); h.wait(.2); fresh(h, b);
});
test('after a lost game a new player starts a new match, also when the loser only closed the page', async t => {
  for (const code of [1000, 1001, 1006]) { const h = await room(t), a = await h.join('ann'); h.rich(); lose(h); h.wait(.2); a.end(code); const b = await h.join('ben'); h.wait(.2); fresh(h, b); const c = await h.join('ann'); h.wait(.2); fresh(h, c); t.mock.timers.reset(); }
});
test('guns saved in one match are worth nothing in the next', async t => {
  const h = await room(t), a = await h.join('ann'), b = await h.join('ben'); h.rich(); h.wait(.2); a.end(1006);
  lose(h); h.wait(17); assert.equal(h.r.game.wave, 0); const run = b.last('s').g; const c = await h.join('ann', true); h.wait(.2); fresh(h, c); assert.equal(c.last('hi').same, false); assert.equal(c.last('s').g, run); fresh(h, b);
});
test('a dropped signal still costs nothing: same match, same guns, alone or with a friend', async t => {
  const h = await room(t), a = await h.join('ann'); h.rich(); h.wait(.2); const run = a.last('s').g; a.end(1006); h.wait(15); const b = await h.join('ann', true); h.wait(.2);
  assert.equal(b.last('hi').same, true); assert.equal(h.mine(b)[8], 9000); assert.equal(h.mine(b)[18].length, 2); assert.equal(b.last('s').g, run);
  const c = await h.join('ben'); h.wait(.2); assert.equal(c.last('s').w, 7); b.end(1006); h.wait(1); const d = await h.join('ann', true); h.wait(.2); assert.equal(h.mine(d)[8], 9000);
});
test('a friend who lost signal keeps the match when the other one leaves, and a stranger waits seconds, not minutes', async t => {
  const h = await room(t), a = await h.join('ann'), b = await h.join('ben'); h.rich(); h.wait(.2); a.end(1006); h.wait(1); b.end(1000); const c = await h.join('ann', true); h.wait(.2); assert.equal(c.last('s').w, 7);
  c.end(1006); h.wait(11); const d = await h.join('cat'); h.wait(.2); fresh(h, d);
});
test('joining while a result is still up starts the next match for everyone within seconds', async t => {
  const h = await room(t), a = await h.join('ann'); h.rich(); lose(h); h.wait(.2); const old = a.last('s').g, b = await h.join('ben'); h.wait(.2); assert.equal(b.last('s').ph, 'over'); h.wait(5); fresh(h, a); fresh(h, b); assert.notEqual(a.last('s').g, old);
});
test('a deploy in the middle of a match gives it back to those who were in it', async t => {
  const h = await room(t), a = await h.join('ann'); h.rich(); h.wait(.2); const run = a.last('s').g; assert.ok(h.disk.get('match')); t.mock.timers.reset();
  const n = await room(t, h.disk), b = await n.join('ann', true); n.wait(.2); assert.equal(b.last('s').w, 7); assert.equal(b.last('s').g, run); assert.equal(n.mine(b)[8], 9000);
});
