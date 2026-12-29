// Rebuilds chosen models inside assets/world.bin and leaves everything else as it is. Needs no scans and no light bake.
//   node tools/patch.mjs pistol ninja_x   rebuild these      node tools/patch.mjs --drop old_name   remove a mesh
import { MODELS } from './bake/models.mjs';
import { readWorld, writeWorld } from './bake/world.mjs';
// MAP=frostbell patches the school's copy instead
const path = new URL(process.env.MAP ? `../maps/${process.env.MAP}/world.bin` : '../assets/world.bin', import.meta.url).pathname, args = process.argv.slice(2), at = args.indexOf('--drop'), names = at < 0 ? args : args.slice(0, at), drop = at < 0 ? [] : args.slice(at + 1);
const old = readWorld(path), { meta } = old, fresh = {}, before = structuredClone(meta.mesh);
for (const n of names) { if (!MODELS[n]) throw new Error('unknown model ' + n + '. Known: ' + Object.keys(MODELS).join(' ')); const m = await MODELS[n](); Object.assign(fresh, m.meshes); if (m.rig) meta.rigs[n] = m.rig; if (m.gun) meta.guns[n] = m.gun; if (m.meta) Object.assign(meta, m.meta); }
for (const n of drop) { delete meta.rigs[n]; delete meta.guns[n]; }
const kb = writeWorld(path, meta, fresh, { meta: { mesh: before }, body: old.body }, drop); for (const n of Object.keys(fresh)) { const h = meta.mesh[n]; console.log(n, h.n, 'verts', h.i / 3, 'tris', ((['P', 'N', 'U', 'C', 'B', 'W', 'I', 'J'].reduce((s, k) => s + (h[k]?.[1] || 0), 0)) / 1024).toFixed(1), 'KB'); } console.log('world.bin', kb, 'KB brotli');
