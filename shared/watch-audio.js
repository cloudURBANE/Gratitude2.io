// The three pieces of the watchman's recording. Coordinates are floor-level.
export const watchEchoes = [
  { x: -3.9, y: 0, z: -5.4, label: 'Take the tape reel' },
  { x: 9.2, y: 36.2, z: -.32, label: 'Take the tape splice' },
  { x: 9.8, y: 39.2, z: 1.1, label: 'Take the reel hub' },
];
const complete = (1 << watchEchoes.length) - 1;

export function canCollectEcho(p, w, i, visible) {
  const q = watchEchoes[i];
  return !!q && !p.down && !p.away && !(w.echoes >> i & 1) && Math.abs(p.y - q.y) < 1.1 &&
    Math.hypot(p.x - q.x, p.z - q.z) < 1.25 && visible(q);
}

export function collectEcho(g, p, i, visible) {
  if (g.phase === 'over' || !canCollectEcho(p, g.watch, i, visible)) return;
  g.watch.echoes = (g.watch.echoes | 0) | (1 << i);
  g.ev('watchEcho', p.id, g.watch.echoes === complete, g.watch.elapsed);
}
