import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guess, sharpness, judge, floor, Governor } from '../client/tier.js';
const phone = (w, h, dpr = 3) => ({ w, h, dpr, coarse: true, apple: true, memory: 0 }), pad = (w, h) => phone(w, h, 2), view = readFileSync(new URL('../client/view.js', import.meta.url), 'utf8');
test('Strong phones and tablets are offered the top tier, weaker ones start in the middle', () => {
  for (const d of [phone(402, 874), phone(440, 956), phone(420, 912), pad(834, 1210), pad(1032, 1376), pad(970, 1408)]) assert.equal(guess(d), 'rich', d.w + 'x' + d.h);      // iPhone 17 Pro, Pro Max, Air; iPad Pro M4
  for (const d of [phone(375, 667, 2), phone(414, 896, 2), phone(375, 812), phone(390, 844), pad(768, 1024), pad(810, 1080), pad(744, 1133)]) assert.equal(guess(d), 'full', d.w + 'x' + d.h);
  assert.equal(guess({ w: 900, h: 1440, dpr: 1, coarse: false, apple: false, memory: 8 }), 'rich'); assert.equal(guess({ w: 900, h: 1440, dpr: 1, coarse: false, apple: false, memory: 4 }), 'full');
  assert.equal(guess({ w: 412, h: 915, dpr: 2.6, coarse: true, apple: false, memory: 8 }), 'full');
});
test('The measured time has the last word, both ways', () => {
  assert.equal(judge(true, 6), 'rich'); assert.equal(judge(true, 12), 'rich'); assert.equal(judge(true, 30), 'full'); assert.equal(judge(false, 3), 'rich'); assert.equal(judge(false, 12), 'full'); assert.equal(judge(false, 40), 'plain'); assert.equal(judge(true, NaN), 'rich'); assert.equal(judge(false, 0), 'full');
});
test('Sharpness: strong devices draw more pixels, old ones exactly as many as before', () => {
  const px = (d, rich) => d.w * d.h * sharpness(d, rich).most ** 2;
  for (const d of [phone(402, 874), pad(834, 1210), pad(1032, 1376)]) { assert.ok(px(d, true) > px(d, false) * 1.4); assert.ok(px(d, true) <= 4.5e6); const s = sharpness(d, true); assert.ok(s.first <= s.most && s.first >= 1.35); }
  assert.deepEqual(sharpness(phone(375, 667, 2), false), { most: 2, first: 1.5 }); assert.ok(Math.abs(sharpness(pad(1024, 1366), false).most - Math.sqrt(2.6e6 / 1024 / 1366)) < 1e-9);
});
// Plays a device: code() is what no picture setting changes, gpu the cost of a million pixels in each tier; frames wait for a 60 Hz screen
const play = (d, s0, sec, { code = 5, gpu = 3, spike = 0, cap = 0 }) => {
  const g = new Governor(d), log = []; g.set(s0); let t = 0, n = 0, s = g.s;
  while (t < sec) { const c = typeof code === 'function' ? code(t) : code, mp = d.w * d.h * s.res ** 2 / 1e6; let ms = Math.max(c, gpu * mp * (s.rich ? 1.35 : s.low ? 0.4 : 1), cap); if (spike && n++ % spike === 0) ms += 90; ms = Math.ceil(ms / 16.67 - 1e-6) * 16.67 * (1 + (n % 5 - 2) * 0.004); t += ms / 1000; const q = g.feed(ms / 1000); if (q) { s = q; log.push(q); } }
  return { s: g.s, log, g };
};
const pro = phone(402, 874), rich = { rich: true, low: false, res: sharpness(pro, true).first }, old = phone(375, 667, 2), full = { rich: false, low: false, res: sharpness(old, false).first };
test('A strong phone keeps the top tier through stutters, and gets sharper when there is room', () => { const r = play(pro, rich, 60, { spike: 15 }); assert.equal(r.s.rich, true); assert.ok(r.s.res > rich.res, 'sharper: ' + r.s.res); });
test('When the picture is not what takes so long, it is given back (iPhone 17 Pro, 30 December 2026: plain at 52 fps)', () => { for (const part of [0.3, 0.5, 0.7]) { let n = 0; const r = play(pro, rich, 90, { code: () => (n = (n + 0.618) % 1) < part ? 30 : 12 }); assert.equal(r.s.rich, true, 'late frames ' + part); assert.ok(r.s.res >= rich.res * 0.99, 'late frames ' + part + ' res ' + r.s.res); } });
test('A weak phone ends up plain and fast, and soon', () => { const r = play(old, full, 25, { gpu: 130 }); assert.equal(r.s.low, true); assert.ok(r.g.pace < 18.5, 'pace ' + r.g.pace); });
test('A phone in between only loses sharpness or the top tier', () => { const r = play(pro, rich, 60, { gpu: 9 }); assert.equal(r.s.low, false); assert.ok(r.g.pace < 18, 'pace ' + r.g.pace); });
test('Low Power Mode holds 30 frames a second: the looks stay', () => { const r = play(pro, rich, 60, { cap: 33 }); assert.equal(r.s.rich, true); assert.equal(r.s.res, rich.res); assert.equal(r.g.capped, true); });
test('Ultra picked by hand stays Ultra, but not at 18 frames a second (iPad Pro M4, 30 December 2026)', () => {
  const d = pad(970, 1408), m = sharpness(d, true), g = new Governor(d); g.set({ rich: true, low: false, res: m.most }, true); let t = 0, s = g.s; while (t < 40) { const ms = Math.ceil(d.w * d.h * s.res ** 2 / 1e6 * 11 / 16.67) * 16.67; t += ms / 1000; s = g.feed(ms / 1000) || s; }
  assert.equal(s.rich, true); assert.equal(s.low, false); assert.ok(g.pace < 34, 'pace ' + g.pace); assert.ok(s.res < m.most * 0.8);
});
test('It settles: no more than a few changes in ten minutes', () => { for (const o of [{ gpu: 9 }, { code: 22 }, { gpu: 5 }]) { const r = play(pro, rich, 600, o); assert.ok(r.log.filter((_, i) => i).length < 30, JSON.stringify(o) + ' ' + r.log.length); const last = r.log.slice(-6).map(q => q.rich + '' + q.low); assert.ok(new Set(last).size < 2, 'tiers go back and forth ' + last); } });
test('The top tier and the plainest lighting never go together, and every state stays in its limits', () => {
  assert.match(view, /tier\(rich, low = false\) \{ setRich\(rich && !low\); setLow\(low\)/); for (const o of [{ gpu: 40 }, { gpu: 9 }, { gpu: 2 }]) for (const s of play(pro, rich, 90, o).log) { assert.ok(!(s.rich && s.low)); assert.ok(s.res >= 0.6 && s.res <= 3 && s.res <= sharpness(pro, s.rich).most + 1e-9); }
  for (const d of [{ w: 900, h: 1440, dpr: 1, coarse: false }, pro, pad(970, 1408)]) assert.ok(floor({ rich: true }, d) < sharpness(d, true).first, 'the finish of the picture can be on: ' + d.w);
  assert.ok(floor({ rich: true }, pro) < rich.res && floor({ rich: true }, pad(1032, 1376)) <= sharpness(pad(1032, 1376), true).first);
});
test('Hidden walls are not painted: depth goes down first, from the same formula, and leaves out what has holes', () => {
  const gfx = readFileSync(new URL('../client/gfx.js', import.meta.url), 'utf8'), vert = gfx.slice(gfx.indexOf('const VERT = `'), gfx.indexOf('`;', gfx.indexOf('const VERT = `')));
  assert.match(vert, /^const VERT = `\s*invariant gl_Position;/); assert.match(vert, /#ifdef PRE\s+if\(vL==29\.\|\|vL==31\.\) gl_Position=vec4\(2\.,2\.,2\.,1\.\);[^#]*#endif\s*\}\s*$/);
  // a piece that gets another shader later (the far city: its bridge lifts, its spruces have holes) must not have its old shape laid down in front of it
  const veiled = new RegExp(view.match(/material\.transparent && !\/(_\([^/]*\)\$)\/\.test\(n\)/)[1]); for (const f of ['horizon', 'zenith', 'rooms', 'scenery']) for (const [, n] of readFileSync(new URL(`../client/${f}.js`, import.meta.url), 'utf8').matchAll(/= (?:view\.)?stat\.(s_\w+); if \(\w+\) \{ \w+\.material = /g)) assert.match(n, veiled, n + ' has a shader of its own');
  assert.match(gfx, /m\.colorWrite = false;.*q\.renderOrder = -1/); assert.match(view, /this\.veils = parts\.filter\(n => !this\.stat\[n\]\.material\.transparent/);
  // every hole cut in a wall or floor of Zenith City belongs to a layer the veil leaves out
  for (const line of gfx.split('\n').filter(l => /discard;/.test(l) && !/vC2|vPh/.test(l))) assert.ok(/vL==(29|31)\./.test(line) || /w>\.27|clot<\.26/.test(line), 'a new hole the veil does not know: ' + line.trim().slice(0, 90));
});
