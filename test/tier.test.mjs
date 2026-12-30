import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guess, sharpness, judge } from '../client/tier.js';
const phone = (w, h, dpr = 3) => ({ w, h, dpr, coarse: true, apple: true, memory: 0 }), pad = (w, h) => phone(w, h, 2), view = readFileSync(new URL('../client/view.js', import.meta.url), 'utf8');
test('Strong phones and tablets are offered the top tier, weaker ones start in the middle', () => {
  for (const d of [phone(402, 874), phone(440, 956), phone(420, 912), pad(834, 1210), pad(1032, 1376)]) assert.equal(guess(d), 'rich', d.w + 'x' + d.h);      // iPhone 17 Pro, Pro Max, Air; iPad Pro M4
  for (const d of [phone(375, 667, 2), phone(414, 896, 2), phone(375, 812), phone(390, 844), pad(768, 1024), pad(810, 1080), pad(744, 1133)]) assert.equal(guess(d), 'full', d.w + 'x' + d.h);
  assert.equal(guess({ w: 900, h: 1440, dpr: 1, coarse: false, apple: false, memory: 8 }), 'rich'); assert.equal(guess({ w: 900, h: 1440, dpr: 1, coarse: false, apple: false, memory: 4 }), 'full');
  assert.equal(guess({ w: 412, h: 915, dpr: 2.6, coarse: true, apple: false, memory: 8 }), 'full');
});
test('The measured time has the last word, both ways', () => {
  assert.equal(judge(true, 6), 'rich'); assert.equal(judge(true, 14), 'full'); assert.equal(judge(false, 3), 'rich'); assert.equal(judge(false, 12), 'full'); assert.equal(judge(false, 40), 'plain'); assert.equal(judge(true, NaN), 'rich'); assert.equal(judge(false, 0), 'full');
});
test('Sharpness: strong devices draw more pixels, old ones exactly as many as before', () => {
  const px = (d, rich) => d.w * d.h * sharpness(d, rich).most ** 2;
  for (const d of [phone(402, 874), pad(834, 1210), pad(1032, 1376)]) { assert.ok(px(d, true) > px(d, false) * 1.4); assert.ok(px(d, true) <= 4.5e6); const s = sharpness(d, true); assert.ok(s.first <= s.most && s.first >= 1.35); }
  assert.deepEqual(sharpness(phone(375, 667, 2), false), { most: 2, first: 1.5 }); assert.ok(Math.abs(sharpness(pad(1024, 1366), false).most - Math.sqrt(2.6e6 / 1024 / 1366)) < 1e-9);
});
test('When frames run long the top tier goes before the lighting, and the plainest look never carries it', () => {
  const a = view.slice(view.indexOf('adapt(dt)')); assert.ok(a.indexOf('this.tier(false)') > 0 && a.indexOf('this.tier(false)') < a.indexOf('setLow(true)')); assert.match(view, /tier\(rich, low = false\) \{ setRich\(rich && !low\); setLow\(low\)/);
});
