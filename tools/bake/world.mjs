// Reads and writes assets/world.bin: a JSON header, then the corner streams in planes and meshopt-compressed indices.
import { readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
import { MeshoptEncoder as ME, MeshoptDecoder as MD, MeshoptSimplifier as MS } from 'meshoptimizer';
import { pack, Mesh, V } from './lib.mjs';
import { toPlanes, fromPlanes } from '../../shared/planes.js';
await ME.ready; await MD.ready; await MS.ready;
const STREAMS = ['P', 'N', 'U', 'C', 'B', 'W', 'L'];      // L: where a corner lies on the sheet of baked light
export function readWorld(path) { const b = readFileSync(path), n = b.readUInt32LE(0); return { meta: JSON.parse(b.subarray(4, 4 + n)), body: b.subarray(4 + n) }; }
// A mesh's own streams, the corners laid out in planes (shared/planes.js) whichever way they were stored. Nothing in them changes. The great map meshes (s_) keep the meshopt codec: they would be heavy to hold unpacked on a phone.
export function planes(h, body) { const q = { ...h, z: 1 }; for (const k of [...STREAMS, 'I', 'J']) if (h[k]) { q[k] = body.subarray(h[k][0], h[k][0] + h[k][1]); if (!h.z && STREAMS.includes(k)) { const st = k === 'P' ? 8 : 4, o = new Uint8Array(h.n * st); MD.decodeVertexBuffer(o, h.n, st, q[k]); q[k] = toPlanes(k, o, h.n, st); } } return q; }
// fresh: name -> Mesh, built now. old: a world to keep every other mesh from, unchanged.
export function writeWorld(path, meta, fresh, old, drop = []) {
  const { head, bin } = pack(fresh), out = [], mesh = {}; let at = 0; const put = b => { const o = [at, b.length]; out.push(Buffer.from(b)); at += b.length; return o; };
  if (old) for (const [name, h] of Object.entries(old.meta.mesh)) if (!head[name] && !drop.includes(name)) { const q = mesh[name] = name.startsWith('s_') ? { ...h, ...Object.fromEntries([...STREAMS, 'I', 'J'].filter(k => h[k]).map(k => [k, old.body.subarray(h[k][0], h[k][0] + h[k][1])])) } : planes(h, old.body); for (const k of [...STREAMS, 'I', 'J']) if (h[k]) q[k] = put(q[k]); }
  for (const [name, h] of Object.entries(head)) {              // reorder for locality, then planes: see shared/planes.js
    const big = name.startsWith('s_'); let I32 = h.n < 65536 ? new Uint32Array(new Uint16Array(bin.buffer.slice(bin.byteOffset + h.I, bin.byteOffset + h.I + h.i * 2))) : new Uint32Array(bin.buffer.slice(bin.byteOffset + h.I, bin.byteOffset + h.I + h.i * 4));
    // Fewer triangles over the same corners, minding paint as well as shape
    const { lod, top, slip = 0.2, one } = fresh[name], less = (lod || one) && { P: Float32Array.from({ length: h.n * 3 }, (_, i) => bin.readInt16LE(h.P + (i / 3 | 0) * 8 + i % 3 * 2) / 32767), A: Float32Array.from({ length: h.n * 8 }, (_, i) => { const v = i / 8 | 0, k = i % 8; return k > 5 ? bin.readInt16LE(h.U + v * 4 + k * 2 - 12) / 32767 * h.us : k < 3 ? bin[h.C + v * 4 + k] / 128 : bin.readInt8(h.N + v * 4 + k - 3) / 127; }) }, cut = (I, P, A, tris, err) => MS.simplifyWithAttributes(I, P, 3, A, 8, [0.12, 0.12, 0.12, 0.06, 0.06, 0.06, ...(fresh[name].slip ? [2.5 / h.s, 2.5 / h.s] : [0, 0])], lock(P), tris * 3, err, ['Prune'])[0], lock = P => fresh[name].keep ? Uint8Array.from({ length: P.length / 3 }, (_, i) => +fresh[name].keep.some(k => Math.hypot(...[0, 1, 2].map(e => P[i * 3 + e] * h.s + h.c[e] - k[e])) < k[3])) : null;      // keep: [x, y, z, reach] of what must stay round, such as a sight
    if (top && h.i > top * 3) { I32 = new Uint32Array(cut(I32, less.P, less.A, top, one ? slip : 0.02)); h.i = I32.length; } const [remap, n] = ME.reorderMesh(I32, true, true);      // remap stops at the last corner in use
    const sz = h.n < 65536 ? 2 : 4; h.sz = sz; const re = (o, st) => { const a = new Uint8Array(n * st); for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) a.set(bin.subarray(o + i * st, o + (i + 1) * st), remap[i] * st); return a; };
    h.C0 = h.C; for (const k of STREAMS) if (h[k] !== undefined) { const st = k === 'P' ? 8 : 4; const q = re(h[k], st); h[k] = put(big ? ME.encodeVertexBuffer(q, n, st) : toPlanes(k, q, n, st)); } if (!big) h.z = 1;
    if (lod) { const P = new Float32Array(n * 3), A = new Float32Array(n * 8); for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) { P.set(less.P.subarray(i * 3, i * 3 + 3), remap[i] * 3); A.set(less.A.subarray(i * 8, i * 8 + 8), remap[i] * 8); } const { whole } = fresh[name], K = new Uint8Array(n), Z = new Uint8Array(n * 3), plain = [], sure = []; if (whole) { for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) { K[remap[i]] = bin[h.C0 + i * 4 + 3]; Z.set(bin.subarray(h.C0 + i * 4, h.C0 + i * 4 + 3), remap[i] * 3); } for (let i = 0; i < I32.length; i += 3) (whole(K[I32[i]] & 31, K[I32[i]] >> 5, Z[I32[i] * 3], Z[I32[i] * 3 + 1]) ? sure : plain).push(I32[i], I32[i + 1], I32[i + 2]); }
      const far = whole ? new Uint32Array([...cut(new Uint32Array(plain), P, A, Math.round(Math.min(plain.length / 3, Math.max(lod - sure.length / 3, plain.length / 3 * .3))), slip), ...sure]) : cut(I32, P, A, lod, slip); h.f = far.length; h.J = put(ME.encodeIndexBuffer(new Uint8Array(sz === 2 ? new Uint16Array(far).buffer : far.buffer), h.f, sz)); }      // the light version, for shadows and distance. whole: what is never thinned out, by layer, flag, red and green, such as lettering
    delete h.C0; h.n = n; h.I = put(ME.encodeIndexBuffer(new Uint8Array(sz === 2 ? new Uint16Array(I32).buffer : I32.buffer), h.i, sz)); h.c = h.c.map(v => +v.toFixed(5)); h.s = +h.s.toFixed(6); h.us = +h.us.toFixed(5); mesh[name] = h;
  }
  meta.mesh = mesh; const js = Buffer.from(JSON.stringify(meta)), len = Buffer.alloc(4); len.writeUInt32LE(js.length); const file = Buffer.concat([len, js, ...out]); writeFileSync(path, file);
  return process.env.QUICK ? '?' : brotliCompressSync(file).length >> 10;
}
// A packed mesh back as an editable one, in metres
export function unpack({ meta, body }, name) {
  const h = meta.mesh[name], m = new Mesh(), get = (k, st) => { if (h.z) return fromPlanes(k, body.subarray(h[k][0], h[k][0] + h[k][1]), h.n, st).buffer; const o = new Uint8Array(h.n * st); MD.decodeVertexBuffer(o, h.n, st, body.subarray(h[k][0], h[k][0] + h[k][1])); return o.buffer; }, P = new Int16Array(get('P', 8)), N = new Int8Array(get('N', 4)), U = new Int16Array(get('U', 4)), C = new Uint8Array(get('C', 4)), ix = new Uint8Array(h.i * h.sz); MD.decodeIndexBuffer(ix, h.i, h.sz, body.subarray(h.I[0], h.I[0] + h.I[1]));
  for (let i = 0; i < h.n; i++) m.vert([0, 1, 2].map(k => P[i * 4 + k] / 32767 * h.s + h.c[k]), V.norm([N[i * 4], N[i * 4 + 1], N[i * 4 + 2]]), [U[i * 2] / 32767 * h.us, U[i * 2 + 1] / 32767 * h.us], [0, 1, 2].map(k => C[i * 4 + k] / 127.5), C[i * 4 + 3] & 31, { flag: C[i * 4 + 3] >> 5, ao: Math.max(0, N[i * 4 + 3]) / 124 });
  m.t = Array.from(h.sz === 2 ? new Uint16Array(ix.buffer) : new Uint32Array(ix.buffer)); return m;
}
