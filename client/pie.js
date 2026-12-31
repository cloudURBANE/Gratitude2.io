// A piece that lies all round the player is always partly in view, so the test by its box never leaves it out. Its triangles are sorted into slices of a pie, twice over, so that the slices
// in view always lie next to each other in the list and one call draws just those. Slices keep their true corners: a triangle that reaches into the next slice is still counted.
export const SLICES = 32;
export function slices(list, at, cx, cz) {
  const n = list.length / 3, cut = new Uint8Array(n), first = new Uint32Array(2 * SLICES + 1), B = Array.from({ length: SLICES }, () => [1e9, 1e9, -1e9, -1e9]);
  for (let t = 0; t < n; t++) { let x = 0, z = 0; const P = [0, 1, 2].map(k => at(list[t * 3 + k])); for (const p of P) { x += p[0] / 3; z += p[1] / 3; } const s = cut[t] = Math.min(SLICES - 1, (Math.atan2(z - cz, x - cx) / 6.283186 + 0.5) * SLICES | 0), b = B[s]; first[s + 1]++; for (const p of P) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); } }
  for (let s = 0; s < SLICES; s++) first[s + 1] += first[s]; for (let s = 0; s < SLICES; s++) first[SLICES + s + 1] = first[SLICES] + first[s + 1];
  const out = new list.constructor(list.length * 2), to = first.slice(0, SLICES); for (let t = 0; t < n; t++) { const o = to[cut[t]]++ * 3; for (let k = 0; k < 3; k++) out[o + k] = out[o + k + list.length] = list[t * 3 + k]; }
  return { out, first, B };
}
// The shortest run of slices, going round, that holds every one in view: [first corner, number of corners]
export function run(first, see) {
  let gap = 0, end = 0, n = 0; for (let i = 0; i < 2 * SLICES; i++) { if (see(i % SLICES)) n = 0; else if (++n > gap && n <= SLICES) { gap = n; end = i + 1; } } if (gap >= SLICES) return [0, 0];
  const a = end % SLICES; return [first[a] * 3, (first[a + SLICES - gap] - first[a]) * 3];
}
