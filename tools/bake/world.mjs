// Reads and writes assets/world.bin: a JSON header, then meshopt-compressed vertex and index streams.
import { readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
import { MeshoptEncoder as ME, MeshoptSimplifier as MS } from 'meshoptimizer';
import { pack } from './lib.mjs';
await ME.ready; await MS.ready;
const STREAMS = ['P', 'N', 'U', 'C', 'B', 'W'];
export function readWorld(path) { const b = readFileSync(path), n = b.readUInt32LE(0); return { meta: JSON.parse(b.subarray(4, 4 + n)), body: b.subarray(4 + n) }; }
// fresh: name -> Mesh, built now. old: a world to keep every other mesh from, byte for byte.
export function writeWorld(path, meta, fresh, old, drop = []) {
  const { head, bin } = pack(fresh), out = [], mesh = {}; let at = 0; const put = b => { const o = [at, b.length]; out.push(Buffer.from(b)); at += b.length; return o; };
  if (old) for (const [name, h] of Object.entries(old.meta.mesh)) if (!head[name] && !drop.includes(name)) { const q = mesh[name] = { ...h }; for (const k of [...STREAMS, 'I', 'J']) if (h[k]) q[k] = put(old.body.subarray(h[k][0], h[k][0] + h[k][1])); }
  for (const [name, h] of Object.entries(head)) {              // reorder for locality, then the meshopt codec: about half the size of plain gzip
    const pos = fresh[name].lod && Float32Array.from({ length: h.n * 3 }, (_, i) => bin.readInt16LE(h.P + (i / 3 | 0) * 8 + i % 3 * 2) / 32767); const I32 = h.n < 65536 ? new Uint32Array(new Uint16Array(bin.buffer.slice(bin.byteOffset + h.I, bin.byteOffset + h.I + h.i * 2))) : new Uint32Array(bin.buffer.slice(bin.byteOffset + h.I, bin.byteOffset + h.I + h.i * 4)), [remap, n] = ME.reorderMesh(I32, true, true);
    const sz = h.n < 65536 ? 2 : 4; h.sz = sz; const re = (o, st) => { const a = new Uint8Array(n * st); for (let i = 0; i < h.n; i++) if (remap[i] !== 0xffffffff) a.set(bin.subarray(o + i * st, o + (i + 1) * st), remap[i] * st); return a; };
    for (const k of STREAMS) if (h[k] !== undefined) { const st = k === 'P' ? 8 : 4; h[k] = put(ME.encodeVertexBuffer(re(h[k], st), n, st)); }
    if (pos) { const at = new Float32Array(n * 3); for (let i = 0; i < h.n; i++) if (remap[i] !== 0xffffffff) at.set(pos.subarray(i * 3, i * 3 + 3), remap[i] * 3); const [far] = MS.simplify(I32, at, 3, fresh[name].lod * 3, 0.05, ['Prune']); h.f = far.length; h.J = put(ME.encodeIndexBuffer(new Uint8Array(sz === 2 ? new Uint16Array(far).buffer : far.buffer), h.f, sz)); }      // a coarser set of triangles over the same corners, for shadows and distance
    h.n = n; h.I = put(ME.encodeIndexBuffer(new Uint8Array(sz === 2 ? new Uint16Array(I32).buffer : I32.buffer), h.i, sz)); h.c = h.c.map(v => +v.toFixed(5)); h.s = +h.s.toFixed(6); h.us = +h.us.toFixed(5); mesh[name] = h;
  }
  meta.mesh = mesh; const js = Buffer.from(JSON.stringify(meta)), len = Buffer.alloc(4); len.writeUInt32LE(js.length); const file = Buffer.concat([len, js, ...out]); writeFileSync(path, file);
  return brotliCompressSync(file).length >> 10;
}
