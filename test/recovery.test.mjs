import test from 'node:test';
import assert from 'node:assert/strict';
import { recoveryReason } from '../client/recovery.js';

const now = 100000000, at = now - 10000;
const reason = state => recoveryReason(state, now);
test('One graphics failure protects the next launch even across tabs, then expires', () => {
  for (const cause of ['context', 'frames', 'renderer']) {
    assert.equal(reason({ failure: { reason: cause, at }, bye: 1 }), cause);
    assert.equal(reason({ failure: { reason: cause, at: now - 86400000 } }), null);
  }
});
test('Only recent unfinished foreground work implies an interruption', () => {
  assert.equal(reason({ boot: at }), 'startup');
  assert.equal(reason({ back: { at, auto: false } }), 'interrupted');
  for (const state of [{}, { boot: at, bye: 1 }, { back: { at }, bye: 1 },
    { back: { at, auto: true } }, { boot: now - 240000 }, { back: { at: 1 } }, { boot: now + 1 }])
    assert.equal(reason(state), null);
});
