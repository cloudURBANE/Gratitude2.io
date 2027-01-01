import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { watchClips, watchClipForStage, watchRadioClip, nextWatchClip } from '../client/watch-audio-manifest.js';
import { watchClipTiming, acceptWatchCue, createCueGeneration } from '../client/watch-audio.js';
import { watchEchoes, collectEcho } from '../shared/watch-audio.js';
import { ground, sees, solids, walkable, DOORS } from '../shared/zenith.js';

test('radio captions and audio delay or seek to the same point in a transmission', () => {
  assert.deepEqual(watchClipTiming(0, 4), { delay: .24, offset: 0 });
  assert.deepEqual(watchClipTiming(.24, 4), { delay: 0, offset: 0 });
  assert.deepEqual(watchClipTiming(1.24, 4), { delay: 0, offset: 1 });
  assert.equal(watchClipTiming(8, 4), null);
  for (let stage = 0; stage <= 11; stage++) { const id=watchClipForStage(stage); if(id) assert.ok(watchClips[id].caption); }
  assert.equal(watchRadioClip(true),'apartment'); assert.equal(watchRadioClip(false),'steam');
  assert.deepEqual([1,3,4,5,7,8,9,10,11].map(watchClipForStage),['tag','lockdown','roof','salute','beacon','garage','push','stay','victory']);
  assert.equal(watchClips[watchRadioClip(true)].caption,'You found my room. Get down to the south steam tunnel. Open both valves, west and east.');
  assert.equal(nextWatchClip('tag'),'apartment'); assert.equal(nextWatchClip('victory'),null);
  for(const [id,clip] of Object.entries(watchClips)) assert.ok(clip.caption.length>24 && clip.duration>0,id);
});
test('each caption has its matching compact recording in the static voice pack',()=>{
  for(const id of Object.keys(watchClips)){
    const file=resolve('static/watch-audio',`${id}.mp3`);
    assert.ok(existsSync(file),id); assert.ok(statSync(file).size<100_000,id);
  }
});

test('event keys make retransmitted quest cues play only once per stage or radio transmission',()=>{
  const played=new Set();
  assert.equal(acceptWatchCue(played,'stage:3'),true); assert.equal(acceptWatchCue(played,'stage:3'),false);
  assert.equal(acceptWatchCue(played,'radio:2'),true); assert.equal(acceptWatchCue(played,'radio:2'),false);
  assert.equal(acceptWatchCue(played,'radio:3'),true);
});
test('new lines and leaving the match cancel pending voice downloads',()=>{
  const e=createCueGeneration(),pending=e.begin(); assert.equal(e.current(pending),true);
  const newer=e.begin(); assert.equal(e.current(pending),false); assert.equal(e.current(newer),true);
  e.reset(); assert.equal(e.current(newer),false);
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
