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
  lose(h); h.wait(17); assert.equal(h.r.game.wave, 7); b.say('again'); h.wait(5.2); assert.equal(h.r.game.wave, 0); const run = b.last('s').g; const c = await h.join('ann', true); h.wait(.2); fresh(h, c); assert.equal(c.last('hi').same, false); assert.equal(c.last('s').g, run); fresh(h, b);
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
  const h = await room(t), a = await h.join('ann'); h.rich(); lose(h); h.wait(.2); const old = a.last('s').g, b = await h.join('ben'); h.wait(.2); assert.equal(b.last('s').ph, 'over'); h.wait(5); assert.equal(h.r.game.phase,'over'); a.say('again'); h.wait(5.2); fresh(h, a); fresh(h, b); assert.notEqual(a.last('s').g, old);
});
test('a deploy in the middle of a match gives it back to those who were in it', async t => {
  const h = await room(t), a = await h.join('ann'); h.rich(); h.wait(.2); const run = a.last('s').g; assert.ok(h.disk.get('match')); t.mock.timers.reset();
  const n = await room(t, h.disk), b = await n.join('ann', true); n.wait(.2); assert.equal(b.last('s').w, 7); assert.equal(b.last('s').g, run); assert.equal(n.mine(b)[8], 9000);
});
test('a phone whose line cannot keep up is sent less, hears of everything that happened, and is back to normal when the line is', async t => {
  const h = await room(t), a = await h.join('ann'), b = await h.join('ben'); h.rich(); h.wait(.2); const pos = (s, late) => s.say('s', 0, 0, 0, 0, 0, 0, 0, 0, Date.now(), Date.now() - late), got = s => s.got.filter(m => m.t === 's').length;
  const spell = (late, s) => { const n = [got(a), got(b)]; for (let i = 0; i < s * 5; i++) { pos(a, late); pos(b, 60); h.r.game.ev('zz', i, late); h.wait(.2); } return [got(a) - n[0], got(b) - n[1]]; };
  let [x, y] = spell(60, 4); assert.equal(x, y); [x, y] = spell(1200, 4); assert.ok(x < y * 0.4 && x > y * 0.25, `${x} of ${y}`); [x, y] = spell(6000, 4); assert.ok(x <= y / 8, `${x} of ${y}`); [x, y] = spell(60, 4); assert.ok(x >= y - 1);
  const seen = s => s.got.flatMap(m => m.t === 's' ? m.ev : []).filter(e => e[0] === 'zz').map(e => e.join()); assert.equal(seen(b).length, 80); assert.deepEqual(seen(a), seen(b));
});
