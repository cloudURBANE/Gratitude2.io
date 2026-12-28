// Rebuilds the whole map inside assets/ without the scan library: scenery meshes, baked light, contact shading and the ground mask.
//   node tools/scenery.mjs           everything (two or three minutes)      node tools/scenery.mjs quick   geometry only, keeps the last light
import { writeFileSync, readFileSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { scene, LAMPS } from './bake/scene.mjs';
import { bake, VOL, SUN, SUNC } from './bake/light.mjs';
import { readWorld, writeWorld } from './bake/world.mjs';
import { Mesh } from './bake/lib.mjs';
const root = new URL('../', import.meta.url).pathname, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a), out = root + 'assets/', quick = process.argv[2] === 'quick';
const save = (raw, mode, w, h, file, q) => { const tmp = mkdtempSync(tmpdir() + '/map-'); writeFileSync(tmp + '/i.raw', raw); execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.frombytes(sys.argv[2],(int(sys.argv[3]),int(sys.argv[4])),open(sys.argv[1],"rb").read()).save(sys.argv[5],quality=int(sys.argv[6]),method=6)', tmp + '/i.raw', mode, String(w), String(h), out + file, String(q)]); rmSync(tmp, { recursive: true }); log(file, statSync(out + file).size >> 10, 'KB'); };
const w = scene(null), at = w.at; delete w.at; const lit = ['bunker', 'court', 'canyon', 'cliff', 'ground']; for (const [n, m] of Object.entries(w)) log(n, m.tris, 'triangles');
const cache = root + 'node_modules/.map-light.json';
if (quick) { try { const c = JSON.parse(readFileSync(cache)); for (const k of lit) if (c[k]?.length <= w[k].v.length) w[k].v.forEach((v, i) => { v.ao = c[k][i] ?? v.ao; }); } catch { } }
else { const l = await bake(lit.map(k => w[k]), LAMPS, 96, true); save(l.img, 'RGB', l.W, l.H, 'light.webp', 88); save(l.mask.img, 'RGB', l.mask.w, l.mask.h, 'ground.webp', 48); writeFileSync(cache, JSON.stringify(Object.fromEntries(lit.map(k => [k, w[k].v.map(v => Math.round(v.ao * 1000) / 1000)])))); }
// Cut the big ones in two so the camera and its culling can leave half of them out
const halve = (n, test) => { const m = w[n], a = new Mesh(), b = new Mesh(); a.v = b.v = m.v; for (let i = 0; i < m.t.length; i += 3) (test([0, 1, 2].map(k => (m.v[m.t[i]].p[k] + m.v[m.t[i + 1]].p[k] + m.v[m.t[i + 2]].p[k]) / 3)) ? a : b).t.push(m.t[i], m.t[i + 1], m.t[i + 2]); w[n] = a; w[n + '2'] = b; };
halve('bunker', p => !(Math.abs(p[0]) < 7.74 && p[2] > 8.26 && p[2] < 19.74 && p[1] < 3.29)); halve('court', p => p[2] > -4.7); halve('canyon', p => p[2] > -1.5); halve('cliff', p => p[0] > 7);
for (const n of ['bunker', 'court', 'canyon', 'cliff']) for (const k of [n, n + '2']) { w[k].lod = Math.round(w[k].tris * 0.5); w[k].slip = n === 'cliff' ? 0.012 : 0.005; }      // a lighter list of triangles for old phones and for the shadow map
const old = readWorld(out + 'world.bin'), meta = { ...old.meta, vol: VOL, sun: SUN, sunc: SUNC, lamps: LAMPS, at }, kb = writeWorld(out + 'world.bin', meta, w, old); log('world.bin', kb, 'KB brotli');
for (const n of Object.keys(w)) { const h = meta.mesh[n]; console.log(' ', n, h.n, 'verts', h.i / 3, 'tris', h.f / 3 || '', 'far', (['P', 'N', 'U', 'C', 'I'].reduce((s, k) => s + h[k][1], 0) / 1024).toFixed(0), 'KB'); }
