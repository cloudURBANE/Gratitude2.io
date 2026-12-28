import test from 'node:test';
import assert from 'node:assert/strict';
import { grit, TAKES } from '../client/grit.js';
test('every sound is finite, unclipped and ends in silence, and the two that loop have no seam', () => {
  for (const k in TAKES) for (let i = 0; i < TAKES[k]; i++) { const d = grit(k, i); let hi = 0; for (const v of d) { if (!Number.isFinite(v)) assert.fail(k); hi = Math.max(hi, Math.abs(v)); } assert.ok(hi <= 1 && hi > 0.2, `${k} ${hi}`); if (k === 'place' || k === 'dread') assert.ok(Math.abs(d[0] - d.at(-1)) < 0.12, k + ' seam ' + Math.abs(d[0] - d.at(-1))); else assert.ok(Math.abs(d.at(-1)) < 0.01, k); }
});
