// The network: movement stays smooth over an uneven line, a slow phone is sent less instead of falling behind, and nothing that happened is lost on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Clock, between, leapt, settle, jumpY } from '../client/smooth.js';
import { Game } from '../shared/sim.js';

const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// One way, in ms: a good line, home Wi-Fi that hiccups, and a poor phone signal. Nothing overtakes: a late packet holds up those behind it.
const NETS = { good: r => 12 + r() * 6, wifi: r => 14 + (r() < 0.06 ? 40 + r() * 90 : r() * 14), poor: r => 25 + r() * 30 + (r() < 0.05 ? 100 + r() * 220 : 0) };
// Someone walks at a steady 5 m/s and an enemy at 3. What share of the frames shows them standing still or shooting forward?
function watch(net, seed) {
  const r = rng(seed), g = new Game(rng(1)); g.addPlayer(1, 'A', 0); g.wave = 1; g.timer = 1e9; const up = [], down = []; let last = 0; for (let t = 0; t < 22000; t += 50) { last = Math.max(last, t + 7 + net(r)); up.push([last, t + 7]); }
  last = 0; let k = 0; for (let T = 13; T < 22000; T += 50) { while (k < up.length && up[k][0] <= T) { g.message(1, ['s', up[k][1] * 0.005 - 55, 0, 0, 0, 0, 0, 0, 0, up[k][1] + 5000, 0], 1e6 + up[k][0]); k++; } const p = g.snapshot(1e6 + T).p[0]; last = Math.max(last, T + net(r)); down.push({ at: last, T: 1e6 + T, x: p[1], age: p[20], e: T * 0.003 }); }
  const W = new Clock(60, 250), F = new Clock(), all = [], path = [], a = {}, b = {}; let i = 0, x0 = null, e0 = null, n = 0; const out = { stuck: 0, jump: 0, eStuck: 0, eJump: 0 }, ms = 1000 / 60;
  for (let t = 1000; t < 21500; t += ms) {
    while (i < down.length && down[i].at <= t) { const m = down[i++]; if (W.feed(m.T, t)) all.push(m); if (F.feed(m.T - m.age, t)) path.push({ t: m.T - m.age, x: m.x }); } if (all.length < 3) continue;
    const [p, q, u] = between(path, F.tick(t, ms)); settle(a, p.x + (q.x - p.x) * u, 0, 0, u > 1, ms / 1000); const [c, d, v] = between(all, W.tick(t, ms), z => z.T); settle(b, c.e + (d.e - c.e) * v, 0, 0, v > 1, ms / 1000);
    if (x0 !== null && t > 6000) { n++; const s = (a.x - x0) / ms / 0.005, w = (b.x - e0) / ms / 0.003; if (s < 0.3) out.stuck++; if (s > 1.8) out.jump++; if (w < 0.3) out.eStuck++; if (w > 1.8) out.eJump++; } x0 = a.x; e0 = b.x;
  }
  for (const k in out) out[k] = out[k] / n * 100; out.delay = W.delay; out.friend = F.delay; return out;
}
test('friends and enemies move evenly on a good line, on home Wi-Fi and on a poor signal', () => {
  const most = { good: 0.2, wifi: 1.2, poor: 2.5 }; for (const n in NETS) for (const seed of [7, 8, 9, 10, 11, 12]) { const o = watch(NETS[n], seed); if (process.env.SHOW) console.log(n, o); for (const k of ['stuck', 'jump', 'eStuck', 'eJump']) assert.ok(o[k] <= most[n], `${n} ${k} ${o[k].toFixed(1)}%`); }
  assert.ok(watch(NETS.good, 7).delay < 90, 'a good line is shown sooner than the old fixed 115 ms');
});
test('the clock never runs backward, and jumps only when it is hopelessly off', () => {
  const c = new Clock(), r = rng(3); let was = -1e9; for (let t = 0; t < 20000; t += 10) { if (t % 50 === 0) c.feed(t, t + 20 + r() * (t > 9000 && t < 12000 ? 300 : 20)); const at = c.tick(t, 10); if (at === null) continue; assert.ok(at >= was, 'back at ' + t); was = at; }
  c.feed(90000, 21000); assert.ok(c.tick(21010, 10) > 80000);
});
test('a lift or a respawn puts a body there at once, a dash does not', () => { assert.ok(leapt(0, 36.2, 0, 50)); assert.ok(leapt(20, 0, 0, 100)); assert.ok(!leapt(0.6, 0, 0, 50)); assert.ok(!leapt(3, 1, 0, 150)); });
test('a body that guessed wrong is eased back, not snapped', () => {
  const o = {}; settle(o, 1, 0, 0, false, 0.016); settle(o, 1.5, 0, 0, true, 0.016); settle(o, 1.1, 0, 0, false, 0.016); assert.ok(o.x > 1.35 && o.x < 1.5); for (let i = 0; i < 60; i++) settle(o, 1.1, 0, 0, false, 0.016); assert.ok(Math.abs(o.x - 1.1) < 0.01);
});
test('a position from a phone keeps the time it was taken, whatever nonsense comes in its place', () => {
  const g = new Game(rng(1)), p = g.addPlayer(1, 'A', 0); for (let i = 0; i < 40; i++) g.message(1, ['s', i, 0, 0, 0, 0, 0, 0, 0, 500 + i * 50, 0], 1e6 + i * 50 + 30); assert.equal(g.snapshot(1e6 + 39 * 50 + 30).p[0][20], 0);
  g.message(1, ['s', 40, 0, 0, 0, 0, 0, 0, 0, 500 + 40 * 50, 0], 1e6 + 40 * 50 + 230); assert.ok(Math.abs(g.snapshot(1e6 + 40 * 50 + 230).p[0][20] - 200) < 5, 'held up 200 ms');
  for (const bad of [NaN, 'x', {}, -5, 1e99, null]) g.message(1, ['s', 1, 0, 0, 0, 0, 0, 0, 0, bad, bad], 1e6 + 5000); const a = g.snapshot(1e6 + 5000).p[0][20]; assert.ok(a >= 0 && a <= 6000); assert.ok(Number.isFinite(p.x));
});

test('airborne friends coast through a short packet gap while lift riders stay on deck',()=>{
  const a=[1,0,1,0,0,0,16],b=[1,0,1.2,0,0,0,16];
  assert.equal(jumpY(a,b,.5,50),1.1);
  assert.ok(jumpY(a,b,2,50)>1.3);
  assert.equal(jumpY(a,b,4,50),jumpY(a,b,99,50));
  b[6]|=64;assert.equal(jumpY(a,b,2,50),b[2]);
  b[6]=0;assert.equal(jumpY(a,b,2,50),b[2]);
});
