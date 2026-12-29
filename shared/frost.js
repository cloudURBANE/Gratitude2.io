// The Elder Ice Dragon: a boss with two attacks of its own. It flies, lands and breathes by the same rules as the other dragons.
import { STAT } from './sim.js';
import { ground, walkable, zoneOf } from './world.js';

// Which rooms it visits on the maps we have now. A map of its own turns this on for itself: new Game(random, true)
export const iceRoom = room => /^ICE\d*$/.test(String(room || '').toUpperCase());
export const iceRound = w => w % 5 === 1;
export const elderHp = (w, n) => STAT.frost.hp * (1 + (w - 1) * 0.22) * (1 + 0.6 * (n - 1));

// Turn about: a wide fan of shards to dodge between, then a line of ice breaking up through the ground toward you, with a ring to warn of each
export function attack(g, e, p, x, y, z) {
  if (e.n % 2 === 0) { for (let i = -2; i <= 2; i++) g.shoot('ice', x, y, z, p, STAT.frost.dmg, i * 0.13); return; }
  const dx = p.x - e.x, dz = p.z - e.z, l = Math.hypot(dx, dz) || 1; for (let i = -2; i <= 3; i++) {
    const X = p.x + dx / l * i * 2.3, Z = p.z + dz / l * i * 2.3; if (!walkable(X, Z, p.y) || zoneOf(X, Z, p.y) !== zoneOf(p.x, p.z, p.y)) continue;
    const o = { k: 'ice', x: X, z: Z, y: ground(X, Z, p.y + 0.3, g.mask), r: 1.5, t: 1.05 + (i + 2) * 0.14, dmg: STAT.frost.dmg * 1.3 }; g.zones.push(o); g.ev('Z', o.x, o.y, o.z, o.r, o.t);
  }
}
