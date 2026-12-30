// The close-up sheets and the signs: the code, the tools that draw them and the pictures must name the same surfaces in the same order
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url)), text = f => read(f).toString();
// width and height out of a webp file, lossy or lossless or with alpha
const size = b => { const k = b.toString('latin1', 12, 16); if (k === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, (v >>> 14 & 0x3fff) + 1]; };
const [zen, frost, desert] = text('client/gfx.js').match(/const HI = __ZENITH__ \? (\[\[.*?\]\])\s*: __SCHOOL__ \? (\[\[.*?\]\])\s*: (\[\[.*?\]\]);/s).slice(1).map(v => JSON.parse(v.replace(/(?<![\d])\.(\d)/g, '0.$1')));
test('The close-up sheet of the city is drawn in the order the shader reads it', () => {
  const tex = text('tools/zenith/tex.py'), names = tex.match(/^FINE = \((.*?)\)/m)[1].match(/\w+/g), lay = Object.fromEntries([...tex.matchAll(/(\d+): \('(\w+)'/g)].map(m => [m[2], +m[1]]));
  assert.deepEqual(names.map(n => lay[n]), zen.map(v => v[0]));
});
test('So are those of the bunker and Frostbell', () => {
  const py = text('tools/fine.py'), list = m => [...py.match(new RegExp(`${m}=\\[(.*?)\\][,)]`, 's'))[1].matchAll(/\((\d+), '/g)].map(q => +q[1]);
  assert.deepEqual(list('bunker'), desert.map(v => v[0])); assert.deepEqual(list('frostbell'), frost.map(v => v[0]));
});
test('Every close-up sheet is there, holds all its surfaces, and no relief is deeper than a hand', () => {
  for (const [map, hi] of [['zenith', zen], ['frostbell', frost], ['bunker', desert]]) {
    for (const k of ['albedo', 'h', 'nx', 'ny', 'rough']) assert.deepEqual(size(read(`maps/${map}/hi_${k}.webp`)), [4096, Math.ceil(hi.length / 4) * 1024], map + ' ' + k);
    for (const [l, d] of hi) assert.ok(d >= 0 && d <= .06, `${map} ${l}`);
  }
});
test('The pictures of the signs lie on their sheet and not on each other', () => {
  assert.deepEqual(size(read('maps/zenith/signs.webp')), [2048, 4096]);
  const at = [...text('tools/zenith/signage_art.py').match(/^AT = dict\((.*?)\)\nWALL/ms)[1].matchAll(/(\w+)=\((\d+), (\d+), (\d+), (\d+)\)/g)].map(m => [m[1], ...m.slice(2).map(Number)]); assert.ok(at.length > 20);
  for (const [i, [n, x, y, w, h]] of at.entries()) { assert.ok(x + w <= 2048 && y + h <= 2048, n); for (const [k, a, b, c, d] of at.slice(i + 1)) assert.ok(x >= a + c || a >= x + w || y >= b + d || b >= y + h, `${n} lies on ${k}`); }
});
test('On the weakest phone the city keeps every triangle of its signs and lit letters', async () => {
  const { MeshoptDecoder: D } = await import('meshoptimizer'); await D.ready; const b = read('maps/zenith/world.bin'), n = b.readUInt32LE(0), { mesh } = JSON.parse(b.toString('utf8', 4, 4 + n)), at = q => b.subarray(4 + n + q[0], 4 + n + q[0] + q[1]);
  for (const k of ['s_city', 's_far', 's_street']) {
    const h = mesh[k], C = new Uint8Array(h.n * 4); D.decodeVertexBuffer(C, h.n, 4, at(h.C));
    const signs = (q, i) => { const o = new Uint8Array(i * h.sz); D.decodeIndexBuffer(o, i, h.sz, at(q)); const I = h.sz === 2 ? new Uint16Array(o.buffer) : new Uint32Array(o.buffer); let s = 0; for (let t = 0; t < i; t += 3) { const a = C[I[t] * 4 + 3]; s += (a & 31) === 31 || a >> 5 === 3 || (k === 's_city' && (a & 31) === 29); } return s; };
    const all = signs(h.I, h.i); assert.ok(all > 50, k); assert.equal(signs(h.J, h.f), all, k); assert.ok(h.f < h.i * 0.75, k + ' is still lighter');
  }
});
