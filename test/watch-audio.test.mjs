import test from 'node:test';
import assert from 'node:assert/strict';
import { watchClips, watchClipForStage } from '../client/watch-audio-manifest.js';
import { watchClipTiming } from '../client/watch-audio.js';
import { watchEchoes, collectEcho } from '../shared/watch-audio.js';
import { ground, sees, solids, walkable, DOORS } from '../shared/zenith.js';

test('radio captions and audio delay or seek to the same point in a transmission', () => {
  assert.deepEqual(watchClipTiming(0, 4), { delay: .24, offset: 0 });
  assert.deepEqual(watchClipTiming(.24, 4), { delay: 0, offset: 0 });
  assert.deepEqual(watchClipTiming(1.24, 4), { delay: 0, offset: 1 });
  assert.equal(watchClipTiming(8, 4), null);
  for (let stage = 0; stage <= 11; stage++) assert.ok(watchClips[watchClipForStage(stage)].caption);
});

test('all three tape pieces are visible from walkable ground and share one completion across the room', () => {
  const events = [], g = { phase: 'fight', watch: { elapsed: 32.15 }, ev: (...args) => events.push(args) };
  const mask = solids((1 << DOORS.length) - 1, -1);
  const use = (p, i) => collectEcho(g, p, i, q => sees(p.x, p.y + 1.6, p.z, q.x, q.y + .09, q.z, mask));
  const players = watchEchoes.map((q, i) => {
    assert.ok(walkable(q.x, q.z, q.y));
    assert.equal(ground(q.x, q.z, q.y + .1, mask), q.y);
    return { ...q, id: i + 1 };
  });
  use(players[0], 1);
  use({ ...players[0], down: 1 }, 0);
  use({ ...players[0], away: true }, 0);
  collectEcho(g, players[0], 0, () => false);
  assert.equal(events.length, 0);
  players.forEach((p, i) => { use(p, i); use(p, i); });
  assert.equal(g.watch.echoes, 7);
  assert.deepEqual(events, [['watchEcho', 1, false, 32.15], ['watchEcho', 2, false, 32.15], ['watchEcho', 3, true, 32.15]]);
});
