// The Last Watch on the client: every signal the match sends has a sound or words, and none of them throws
import test from 'node:test';
import assert from 'node:assert/strict';
import { status, signal } from '../client/watch.js';
import { initial } from '../shared/watch.js';
test('every stage of the night watch has its line and its signal, the hiss of a valve too', () => {
  for (let s = 0; s <= 11; s++) assert.ok(status({ ...initial(), stage: s }).length, 'stage ' + s);
  for (let s = 0; s <= 12; s++) signal(s, big => assert.equal(typeof big, 'string'));
});
