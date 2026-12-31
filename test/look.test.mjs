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
// 31 December 2026: on plain phones the worktop of a kitchen stood up like a tent, because the lighter list of triangles could move a corner half a metre
test('On the weakest phone the kitchens on the 14th floor keep their worktops', async () => {
  const { MeshoptDecoder: D } = await import('meshoptimizer'); await D.ready; const b = read('maps/zenith/world.bin'), n = b.readUInt32LE(0), { mesh } = JSON.parse(b.toString('utf8', 4, 4 + n)), at = q => b.subarray(4 + n + q[0], 4 + n + q[0] + q[1]), h = mesh.s_z9;
  const raw = new Uint8Array(h.n * 8); D.decodeVertexBuffer(raw, h.n, 8, at(h.P)); const Q = new Int16Array(raw.buffer), p = i => [0, 1, 2].map(k => Q[i * 4 + k] / 32767 * h.s + h.c[k]);
  const top = (q, i) => { const o = new Uint8Array(i * h.sz); D.decodeIndexBuffer(o, i, h.sz, at(q)); const I = h.sz === 2 ? new Uint16Array(o.buffer) : new Uint32Array(o.buffer); let s = 0; for (let t = 0; t < i; t += 3) { const [u, v, w] = [0, 1, 2].map(k => p(I[t + k])); if ([u, v, w].every(c => Math.abs(c[1] - 37.12) < .015 && c[0] > -17 && c[0] < -13.5 && c[2] > -1.85 && c[2] < -1.1)) s += Math.abs((v[0] - u[0]) * (w[2] - u[2]) - (w[0] - u[0]) * (v[2] - u[2])) / 2; } return s; };
  const all = top(h.I, h.i); assert.ok(all > 1, 'worktop ' + all); assert.ok(top(h.J, h.f) > all * .75, `${top(h.J, h.f).toFixed(2)} of ${all.toFixed(2)} square metres`);
});
test('The low sun does not shine through the inner walls of the 14th floor', () => {
  const cut = new RegExp(text('client/view.js').match(/parts\.filter\(n => !\/(_\([^/]*\)\$)\/\.test\(n\) \|\| !__ZENITH__/)[1]); for (const n of ['s_z9', 's_tower']) assert.ok(!cut.test(n), n + ' casts a shadow'); assert.ok(cut.test('s_city') && cut.test('s_panes'));
});

test('Both wings of the 14th floor count as indoors, right up to their outer walls', () => {
  const src = readFileSync(new URL('../client/gfx.js', import.meta.url), 'utf8'), body = src.match(/bool aloft\(vec3 p\)\{ (.*?) \}/)[1];
  const aloft = new Function('x', 'y', 'z', 'const p={x,y,z}, abs=Math.abs; ' + body.replace('float q', 'const q'));
  // the wings as tools/zenith/shell.py builds them: the west one out over the street, the east one out over the lot
  for (const [x, z] of [[-6, -10.5], [6, 10.5], [-20, 8], [20, -8], [0.5, 0]]) assert.ok(aloft(x, 37.8, z), `a room at ${x}, ${z} is lit as if it lay outdoors`);
  for (const [x, y, z] of [[6, 37.8, -10.5], [-6, 37.8, 10.5], [-6, 37.8, -12], [6, 30, 10.5], [24, 37.8, 0]]) assert.ok(!aloft(x, y, z), `the open air at ${x}, ${y}, ${z} is lit as a room`);
  for (const use of ['bool roofed=', 'bool open_()', 'bool open=', 'if(vL==29. && abs(N.y)<.25', '(vW.z<-8.3||vW.x<-21.8)']) assert.match(src.slice(src.indexOf(use), src.indexOf(use) + 200), /aloft\(/, use + ' has a limit of its own again');
});
test('On the weakest phone a pool of blood is not cut down to a red triangle, nor a covered sofa to a boulder', async () => {
  const { MeshoptDecoder: D } = await import('meshoptimizer'), blood = (r, g) => r < 54 && r > 2 * g, sheet = (r, g) => r === 116 && g === 112; await D.ready; const b = read('maps/zenith/world.bin'), n = b.readUInt32LE(0), { mesh } = JSON.parse(b.toString('utf8', 4, 4 + n)), at = q => b.subarray(4 + n + q[0], 4 + n + q[0] + q[1]);
  for (const [k, is] of [['s_z0', blood], ['s_z1', blood], ['s_z2', blood], ['s_z9', sheet]]) {
    const h = mesh[k], C = new Uint8Array(h.n * 4); D.decodeVertexBuffer(C, h.n, 4, at(h.C));
    const red = (q, i) => { const o = new Uint8Array(i * h.sz); D.decodeIndexBuffer(o, i, h.sz, at(q)); const I = h.sz === 2 ? new Uint16Array(o.buffer) : new Uint32Array(o.buffer); let s = 0; for (let t = 0; t < i; t += 3) { const a = I[t] * 4; s += (C[a + 3] & 31) === 29 && is(C[a], C[a + 1]); } return s; };
    const all = red(h.I, h.i); assert.ok(all > 20, `${k} has ${all}`); assert.equal(red(h.J, h.f), all, k); assert.ok(h.f < h.i * 0.75, k + ' is still lighter');
  }
});
test('The bed on the 14th floor has no holes in its sheet and blanket', async () => {
  const { MeshoptDecoder: D } = await import('meshoptimizer'); await D.ready; const b = read('maps/zenith/world.bin'), n = b.readUInt32LE(0), { mesh } = JSON.parse(b.toString('utf8', 4, 4 + n)), at = q => b.subarray(4 + n + q[0], 4 + n + q[0] + q[1]), h = mesh.s_z9;
  const p8 = new Uint8Array(h.n * 8), o = new Uint8Array(h.i * h.sz); D.decodeVertexBuffer(p8, h.n, 8, at(h.P)); D.decodeIndexBuffer(o, h.i, h.sz, at(h.I)); const Q = new Int16Array(p8.buffer), I = h.sz === 2 ? new Uint16Array(o.buffer) : new Uint32Array(o.buffer), pos = v => [0, 1, 2].map(k => Q[v * 4 + k] / 32767 * h.s + h.c[k]);
  const T = []; for (let t = 0; t < h.i; t += 3) { const f = [0, 1, 2].map(k => pos(I[t + k])); if (f.every(p => p[0] > 16.9 && p[0] < 19.4 && p[2] > 5.2 && p[2] < 6.6 && p[1] > 36.45 && p[1] < 37.6) && (f[1][2] - f[0][2]) * (f[2][0] - f[0][0]) - (f[1][0] - f[0][0]) * (f[2][2] - f[0][2]) > 0) T.push(f); }
  // look straight down on the bed: cloth everywhere, never the floor
  const holes = []; for (let x = 17.35; x < 18.26; x += 0.02) for (let z = 5.52; z < 6.28; z += 0.02) if (!T.some(([a, c, d]) => { const s = (p, q) => (q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0]), u = s(a, c), v = s(c, d), w = s(d, a); return Math.min(u, v, w) > -1e-5 || Math.max(u, v, w) < 1e-5; })) holes.push([x.toFixed(2), z.toFixed(2)]);
  assert.ok(T.length > 100, 'the bed is there: ' + T.length); assert.equal(holes.length, 0, holes.length + ' at ' + holes.slice(0, 40).join(' '));
});
