// Rebuilds everything in assets/ from the scans: `node tools/bake.mjs <poly haven folder>`. Players never run this.
import { writeFileSync, mkdtempSync, rmSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dragon, ninja } from './bake/creatures.mjs';
import { hand } from './bake/hands.mjs';
import { shell } from './bake/pistol.mjs';
import { guns } from './bake/guns.mjs';
import { MODELS } from './bake/models.mjs';
import { POWERUPS } from './bake/powerups.mjs';
import { scene, LAMPS } from './bake/scene.mjs';
import { gltf, xform, L } from './bake/lib.mjs';
import { writeWorld } from './bake/world.mjs';
import { bake, VOL, SUN, SUNC } from './bake/light.mjs';
const src = process.argv[2], root = new URL('../', import.meta.url).pathname, dir = src + '/mod', only = process.argv[3];
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const world = scene(dir); log('scene'); const stat = ['bunker', 'court', 'canyon', 'cliff', 'ground'];
const cache = root + 'node_modules/.bake-light.json';
if (only === 'quick') { try { const c = JSON.parse(readFileSync(cache)); for (const k of stat) if (c[k]?.length === world[k].v.length) world[k].v.forEach((v, i) => { v.ao = c[k][i]; }); } catch {} }
else { const L = await bake(stat.map(k => world[k]), LAMPS, 96); log('light'); writeFileSync(cache, JSON.stringify(Object.fromEntries(stat.map(k => [k, world[k].v.map(v => Math.round(v.ao * 1000) / 1000)])))); const tmp = mkdtempSync(tmpdir() + '/light-'); writeFileSync(tmp + '/l.raw', L.img); execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.frombytes("RGB",(int(sys.argv[2]),int(sys.argv[3])),open(sys.argv[1],"rb").read()).save(sys.argv[4],quality=88,method=6)', tmp + '/l.raw', String(L.W), String(L.H), root + 'assets/light.webp']); rmSync(tmp, { recursive: true }); }
const all = { ...world }, meta = { vol: VOL, sun: SUN, sunc: SUNC, lamps: LAMPS, rigs: {}, guns: {} };
for (const [n, f] of Object.entries({ dragon, ninja: () => ninja(dir) })) { const c = f(); all[n] = c.mesh; meta.rigs[n] = c.bones.map(b => [b.a, b.b, b.up].map(v => v.map(x => Math.round(x * 1e4) / 1e4))); }
for (const n of ['teacher', 'teacher2', 'sub', 'principal', 'bot', 'globe', 'femur', 'gear']) { const m = await MODELS[n](); Object.assign(all, m.meshes); if (m.rig) meta.rigs[n] = m.rig; }
all.katana = gltf(dir, 'antique_katana_01', /./, { antique_katana_01: L.katana }, 1100, xform([0, 0, 0], [-Math.PI / 2, 0, 0]));
all.handR = hand('R'); all.handC = hand('C'); all.handL = hand('L'); all.shell = shell(undefined, false, 9); for (const [id, g] of Object.entries(guns(dir))) { const { g: a, s, m, l, ...rest } = g; all[id] = a; if (s) all[id + '_s'] = s; if (m) all[id + '_m'] = m; if (l) all[id + '_l'] = l; meta.guns[id] = rest; } log('models');
for (const [n, f] of Object.entries(POWERUPS)) all[n] = f();
const size = writeWorld(root + 'assets/world.bin', meta, all); log('world.bin', size, 'KB brotli');
try { log('light.webp', statSync(root + 'assets/light.webp').size >> 10, 'KB'); } catch {}
