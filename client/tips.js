// First-match coaching: one short line at a time, shown when it matters, gone once you have done it. Never shown twice.
import { me, gun, store } from './state.js';
import { zoneOf, WINDOWS } from '../shared/world.js';
import { text, tog, quiet } from './hud.js';

let seen, cur = null, shown = 0, rest = 1.5, walked = 0, turned = 0, hurt = false, did = {};
const TIPS = [
  { id: 'move', touch: 'Slide your left thumb to walk. Push up to the arrows to run.', key: 'WASD to walk, Shift to run.', when: () => true, done: () => walked > 5 },
  { id: 'look', touch: 'Drag anywhere on the right to look around.', key: 'Move the mouse to look around.', when: () => true, done: () => turned > 1.2 },
  { id: 'fire', touch: 'Hold the red button to fire, and slide it to steer your shots.', key: 'Click to fire. Right click to aim.', when: () => true, done: () => gun.shots > 3 },
  { id: 'dodge', touch: 'Step back when a teacher swings, or turn and run.', key: 'Step back when a teacher swings, or turn and run.', when: () => hurt, done: () => me.run > 0.9 },
  { id: 'board', touch: 'Skeletons tear the boards off. Stand at a window and hold the hand button.', key: 'Skeletons tear the boards off. Stand at a window and hold F to rebuild.', when: () => /[0-4]/.test(me.boards) && (__SCHOOL__ ? WINDOWS.some((w, i) => me.boards[i] < 5 && Math.hypot(w.x - me.x, w.z - me.z) < 7) : zoneOf(me.x, me.z) === 0), done: () => did.board },
  { id: 'gun', touch: __ZENITH__ ? 'You can afford the shotgun. Walk up to the chalk sign on the lobby wall.' : __SCHOOL__ ? 'You can afford the shotgun. Walk up to the chalk sign on the classroom wall.' : 'You can afford the shotgun. Walk up to the chalk sign on the bunker wall.', when: s => s.w >= 1 && me.pts >= 500 && gun.slots.length < 2 && zoneOf(me.x, me.z, me.y) === 0 && did.kill, done: () => gun.slots.length > 1 },
  { id: 'gate', touch: 'Blue squares on the map are gates. Open one to reach better guns.', when: s => s.w >= 2 && me.pts >= 750 && !me.open, done: () => me.open > 0 },
  { id: 'box', touch: 'The blue light marks the mystery box. It gives a random gun for 950 points.', when: () => me.open > 0 && me.pts >= 950, done: s => s.m[3] > 0 },
];
export const did$ = k => { did[k] = true; };
const show = v => { tog('tip', 'on', v); tog('hud', 'tipping', v); };
export function reset() { seen = new Set(store.get('tips', [])); cur = null; rest = 1.5; walked = turned = 0; hurt = false; did = {}; show( false); }
const finish = () => { seen.add(cur.id); store.set('tips', [...seen]); cur = null; rest = 1; show( false); };
export function frame(dt, latest, look, touch, busy) {
  if (!seen || seen.size >= TIPS.length || !latest) return; walked += me.speed * dt; turned += Math.abs(look.dx) + Math.abs(look.dy); if (me.hp < me.maxHp) hurt = true;
  if (cur) { shown += dt; if (shown > 1.2 && (cur.done(latest) || shown > 14)) finish(); else show( !busy && quiet()); return; }
  if ((rest -= dt) > 0 || busy || me.down || !quiet()) return; for (const t of TIPS) if (!seen.has(t.id)) { if (t.done(latest)) { seen.add(t.id); continue; } if (t.when(latest)) { cur = t; shown = 0; text('tip', touch ? t.touch : t.key || t.touch); return; } }
}
