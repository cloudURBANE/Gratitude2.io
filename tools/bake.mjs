// Rebuilds everything in assets/ from the scans: `node tools/bake.mjs <poly haven folder>`. `models` leaves the map alone, `quick` keeps its light. Players never run this.
import { execFileSync } from 'node:child_process';
import { dragon, ninja } from './bake/creatures.mjs';
import { hand } from './bake/hands.mjs';
import { shell } from './bake/pistol.mjs';
import { guns } from './bake/guns.mjs';
import { guns2, NEW } from './bake/guns2.mjs';
import { MODELS } from './bake/models.mjs';
import { POWERUPS } from './bake/powerups.mjs';
import { scene } from './bake/scene.mjs';
import { gltf, xform, L } from './bake/lib.mjs';
import { readWorld, writeWorld } from './bake/world.mjs';
const src = process.argv[2], root = new URL('../', import.meta.url).pathname, dir = src + '/mod', only = process.argv[3];
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const { chest, lid } = scene(dir); log('chest');
const all = { chest, lid }, old = readWorld(root + 'assets/world.bin'), meta = { ...old.meta, rigs: {}, guns: {} };
for (const [n, f] of Object.entries({ dragon, ninja: () => ninja(dir) })) { const c = f(); all[n] = c.mesh; meta.rigs[n] = c.bones.map(b => [b.a, b.b, b.up].map(v => v.map(x => Math.round(x * 1e4) / 1e4))); }
for (const n of ['teacher', 'teacher2', 'sub', 'principal', 'bot', 'globe', 'femur', 'gear']) { const m = await MODELS[n](); Object.assign(all, m.meshes); if (m.rig) meta.rigs[n] = m.rig; }
all.katana = gltf(dir, 'antique_katana_01', /./, { antique_katana_01: L.katana }, 1100, xform([0, 0, 0], [-Math.PI / 2, 0, 0]));
all.handR = hand('R'); all.handC = hand('C'); all.handL = hand('L'); all.shell = shell(undefined, false, 9); for (const [id, g] of Object.entries({ ...guns(dir), ...Object.fromEntries(Object.keys(NEW).map(id => [id, guns2(id)])) })) { const { g: a, s, m, l, ...rest } = g; all[id] = a; if (s) all[id + '_s'] = s; if (m) all[id + '_m'] = m; if (l) all[id + '_l'] = l; meta.guns[id] = rest; } log('models');
for (const [n, f] of Object.entries(POWERUPS)) all[n] = f();
const size = writeWorld(root + 'assets/world.bin', meta, all, old); log('world.bin', size, 'KB brotli');
if (only !== 'models') execFileSync('node', [root + 'tools/scenery.mjs', ...(only === 'quick' ? ['quick'] : [])], { stdio: 'inherit' });      // the map, its light and its ground
