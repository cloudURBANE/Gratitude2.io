// Corner streams laid out so the site's own compression finds the pattern: about a quarter smaller than the meshopt codec for machined parts.
// P: each axis on its own, as steps from the last corner, low bytes then high. N: each axis on its own. U: all the u, then all the v. C: as it is.
const kind = { P: 0, N: 1, U: 2 };
export function toPlanes(k, src, n, st) {
  const o = new Uint8Array(src.length), v = new DataView(src.buffer, src.byteOffset, src.length), w = st / 2; if (kind[k] === undefined) return Uint8Array.from(src);
  if (k === 'N') { for (let j = 0; j < st; j++) for (let i = 0; i < n; i++) o[j * n + i] = src[i * st + j]; return o; }
  for (let j = 0; j < w; j++) for (let i = 0, last = 0; i < n; i++) { const x = v.getInt16(i * st + j * 2, true); if (k === 'U') { o[(j * n + i) * 2] = x & 255; o[(j * n + i) * 2 + 1] = x >> 8 & 255; continue; } const d = (x - last) << 16 >> 16, z = d << 1 ^ d >> 15; last = x; o[j * 2 * n + i] = z & 255; o[(j * 2 + 1) * n + i] = z >> 8 & 255; } return o;
}
export function fromPlanes(k, src, n, st) {
  if (kind[k] === undefined) return Uint8Array.from(src); const o = new Uint8Array(n * st), v = new DataView(o.buffer), w = st / 2;
  if (k === 'N') { for (let j = 0; j < st; j++) for (let i = 0; i < n; i++) o[i * st + j] = src[j * n + i]; return o; }
  for (let j = 0; j < w; j++) for (let i = 0, last = 0; i < n; i++) { if (k === 'U') { o[i * st + j * 2] = src[(j * n + i) * 2]; o[i * st + j * 2 + 1] = src[(j * n + i) * 2 + 1]; continue; } const z = src[j * 2 * n + i] | src[(j * 2 + 1) * n + i] << 8; last = last + (z >>> 1 ^ -(z & 1)) << 16 >> 16; v.setInt16(i * st + j * 2, last, true); } return o;
}
