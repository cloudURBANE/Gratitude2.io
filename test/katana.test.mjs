import test from 'node:test';
import assert from 'node:assert/strict';
import { weapons } from '../client/player.js';
import { gun, fill, held, armed } from '../client/state.js';
import { GUN } from '../shared/guns.js';
const run = () => {
  const press = {}, inp = { held: {}, take: k => { const v = !!press[k]; press[k] = false; return v; }, touch: true }, sent = [], view = { enemies: new Map(), tracer() {}, impact() {}, blood() {} };
  return { press, inp, sent, view, step: s => { for (let t = 0; t < s; t += 1 / 60) weapons(1 / 60, inp, view, { send: m => sent.push(m) }, { mark() {} }); } };
};
const reset = slots => { gun.ammo = {}; for (const g of slots) fill(g); Object.assign(gun, { slots, up: {}, at: 0, want: -1, next: 0, reload: 0, swap: 0, run: 0, shots: 0, blade: 0, knife: false }); };
test('you start with the pistol out, swap draws the katana, FIRE cuts with it, and swap brings the pistol back', () => {
  reset([GUN.pistol]); const g = run(); g.step(0.1); assert.equal(armed(held()), false); g.inp.held.fire = true; g.step(0.3); g.inp.held.fire = false; const shots = gun.shots; assert.ok(shots > 3);
  g.press.swap = true; g.step(0.6); assert.ok(armed(held())); g.inp.held.fire = true; g.step(0.4); assert.ok(gun.blade > 0); assert.equal(gun.shots, shots); g.inp.held.fire = false; g.step(1);
  g.press.swap = true; g.step(0.6); assert.equal(armed(held()), false); g.inp.held.fire = true; g.step(0.2); assert.ok(gun.shots > shots);
});
test('an empty pistol with no rounds left hands you the katana', () => { reset([GUN.pistol]); gun.ammo[GUN.pistol].mag = gun.ammo[GUN.pistol].res = 0; const g = run(); g.inp.held.fire = true; g.step(1); assert.ok(armed(held())); });
test('with two guns, swap goes between the guns as before', () => { reset([GUN.pistol, GUN.shotgun]); const g = run(); g.press.swap = true; g.step(0.6); assert.equal(gun.at, 1); assert.equal(gun.knife, false); g.press.swap = true; g.step(0.6); assert.equal(gun.at, 0); assert.equal(gun.knife, false); });
