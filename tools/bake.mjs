// Rebuilds everything in assets/ from the scans: `node tools/bake.mjs <poly haven folder>`. Players never run this.
import { writeFileSync, mkdtempSync, rmSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { MeshoptEncoder as ME } from 'meshoptimizer';
import { naga, serpent, dragon, ninja, hand } from './bake/creatures.mjs';
import { guns } from './bake/guns.mjs';
import { scene, LAMPS } from './bake/scene.mjs';
import { pack, gltf, xform, L } from './bake/lib.mjs';
import { bake, VOL, SUN, SUNC } from './bake/light.mjs';
const src = process.argv[2], root = new URL('../', import.meta.url).pathname, dir = src + '/mod', only = process.argv[3]; await ME.ready;
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const world = scene(dir); log('scene'); const stat = ['bunker', 'court', 'canyon', 'cliff', 'ground'];
const cache = root + 'node_modules/.bake-light.json';
if (only === 'quick') { try { const c = JSON.parse(readFileSync(cache)); for (const k of stat) if (c[k]?.length === world[k].v.length) world[k].v.forEach((v, i) => { v.ao = c[k][i]; }); } catch {} }
else { const L = await bake(stat.map(k => world[k]), LAMPS, 96); log('light'); writeFileSync(cache, JSON.stringify(Object.fromEntries(stat.map(k => [k, world[k].v.map(v => Math.round(v.ao * 1000) / 1000)])))); const tmp = mkdtempSync(tmpdir() + '/light-'); writeFileSync(tmp + '/l.raw', L.img); execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.frombytes("RGB",(int(sys.argv[2]),int(sys.argv[3])),open(sys.argv[1],"rb").read()).save(sys.argv[4],quality=88,method=6)', tmp + '/l.raw', String(L.W), String(L.H), root + 'assets/light.webp']); rmSync(tmp, { recursive: true }); }
const all = { ...world }, meta = { vol: VOL, sun: SUN, sunc: SUNC, lamps: LAMPS, rigs: {}, guns: {} };
for (const [n, f] of Object.entries({ naga, viper: () => serpent(false), cobra: () => serpent(true), dragon, ninja: () => ninja(dir) })) { const c = f(); all[n] = c.mesh; meta.rigs[n] = c.bones.map(b => [b.a, b.b, b.up].map(v => v.map(x => Math.round(x * 1e4) / 1e4))); }
all.katana = gltf(dir, 'antique_katana_01', /./, { antique_katana_01: L.katana }, 1100, xform([0, 0, 0], [-Math.PI / 2, 0, 0]));
all.handR = hand(false); all.handL = hand(true); for (const [id, g] of Object.entries(guns(dir))) { const { g: a, s, m, ...rest } = g; all[id] = a; if (s) all[id + '_s'] = s; if (m) all[id + '_m'] = m; meta.guns[id] = rest; } log('models');
const { head, bin } = pack(all), out = []; let at = 0; const put = b => { const o = [at, b.length]; out.push(Buffer.from(b)); at += b.length; return o; };
for (const h of Object.values(head)) {                      // reorder for locality, then the meshopt codec: about half the size of plain gzip
  const I32 = h.n < 65536 ? new Uint32Array(new Uint16Array(bin.buffer.slice(bin.byteOffset + h.I, bin.byteOffset + h.I + h.i * 2))) : new Uint32Array(bin.buffer.slice(bin.byteOffset + h.I, bin.byteOffset + h.I + h.i * 4)), [remap, n] = ME.reorderMesh(I32, true, true);
  const sz = h.n < 65536 ? 2 : 4; h.sz = sz; const re = (o, st) => { const a = new Uint8Array(n * st); for (let i = 0; i < h.n; i++) if (remap[i] !== 0xffffffff) a.set(bin.subarray(o + i * st, o + (i + 1) * st), remap[i] * st); return a; }; for (const [k, st] of [['P', 8], ['N', 4], ['U', 4], ['C', 4], ['B', 4], ['W', 4]]) if (h[k] !== undefined) h[k] = put(ME.encodeVertexBuffer(re(h[k], st), n, st)); h.n = n; h.I = put(ME.encodeIndexBuffer(new Uint8Array(sz === 2 ? new Uint16Array(I32).buffer : I32.buffer), h.i, sz)); h.c = h.c.map(v => +v.toFixed(5)); h.s = +h.s.toFixed(6); h.us = +h.us.toFixed(5);
}
meta.mesh = head; const js = Buffer.from(JSON.stringify(meta)), len = Buffer.alloc(4); len.writeUInt32LE(js.length); const file = Buffer.concat([len, js, ...out]); writeFileSync(root + 'assets/world.bin', file); log('world.bin', file.length >> 10, 'KB, gzip', gzipSync(file, { level: 9 }).length >> 10, 'KB');
try { log('light.webp', statSync(root + 'assets/light.webp').size >> 10, 'KB'); } catch {}
