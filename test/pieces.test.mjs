import test from 'node:test';
import assert from 'node:assert/strict';
import { whole, piece, PIECES, AIR, setSwaps, swapsNow } from '../client/pieces.js';
import { hand, hasHand, SHOT } from '../client/shots.js';
import { GUNS } from '../shared/guns.js';
const LOOPS = new Set(['dread', 'strain', ...Object.values(AIR).flatMap(a => Object.keys(a.beds))]), ears = d => Array.isArray(d) ? d : [d];
test('music, box and ambience are finite, unclipped, end in silence or loop without a seam', () => {
  for (const k in PIECES) for (let i = 0; i < PIECES[k]; i++) for (const d of ears(whole(k, i))) { let hi = 0, step = 0; for (let j = 0; j < d.length; j++) { if (!Number.isFinite(d[j])) assert.fail(k); hi = Math.max(hi, Math.abs(d[j])); if (j) step = Math.max(step, Math.abs(d[j] - d[j - 1])); } assert.ok(hi <= 1 && hi > 0.2, `${k} ${hi}`); if (LOOPS.has(k)) assert.ok(Math.abs(d[0] - d.at(-1)) <= step * 1.05, k + ' seam'); else assert.ok(Math.abs(d.at(-1)) < 0.01, k); }
});
test('a long piece hands back control often enough to be written between frames', () => { for (const k of ['box', 'boxWonder', 'round', 'boss', 'over', 'zOut']) { const g = piece(k); let n = 0; while (!g.next().done) n++; assert.ok(n > 20, k + ' ' + n); } });
test('the tune can be laid on any list of swaps', () => { const old = swapsNow(); try { for (const n of [6, 21, 34]) { setSwaps(Array.from({ length: n }, (_, i) => 0.3 + 3.3 * i / (n - 1))); for (const d of ears(whole('box', 0))) { assert.ok(d.every(Number.isFinite)); assert.ok(d.length / 24000 > 5); } } } finally { setSwaps(old); } });
test('every gun has a shot of its own, and the handling sounds are clean', () => { const wild = ['storm', 'crossbow', 'gale', 'lodestone']; for (const g of GUNS) { assert.ok(SHOT[g.id] || wild.includes(g.id), g.id); for (let k = 1; k < 5; k++) if (hasHand(g.id, k)) { const d = hand(44100, g.id, k); assert.ok(d.every(v => Math.abs(v) <= 1)); assert.ok(Math.abs(d.at(-1)) < 0.01); } } });
