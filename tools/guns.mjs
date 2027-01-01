// Repacks every gun into assets/world.bin, then puts the same models into each finished map, which carries its own copy. Needs no scans and no light bake.
// Surgical model update: node tools/patch.mjs scar && node tools/guns.mjs --sync --only scar
//   node tools/guns.mjs            all of them (the scanned sniper stays as it is)      node tools/guns.mjs ak gale   only these      node tools/guns.mjs --sync   just refresh the maps
import { execFileSync } from 'node:child_process';
import { readdirSync, writeFileSync, existsSync } from 'node:fs';
import { GUNS } from '../shared/guns.js';
import { MODELS } from './bake/models.mjs';
import { readWorld } from './bake/world.mjs';
const root = new URL('../', import.meta.url).pathname, args = process.argv.slice(2), ids = GUNS.map(g => g.id).filter(id => MODELS[id]), pick = args.filter(a => a[0] !== '-');
const onlyAt=args.indexOf('--only'), only=onlyAt>=0?new Set(args.slice(onlyAt+1).filter(a=>a[0]!=='-')):null;
if (!args.includes('--sync')) execFileSync('node', [root + 'tools/patch.mjs', ...(pick.length ? pick : [...ids, 'shell', 'hands'])], { stdio: 'inherit' });
const STREAMS = ['P', 'N', 'U', 'C', 'B', 'W', 'L', 'I', 'J'], base = readWorld(root + 'assets/world.bin'), guns = new Set(Object.keys(base.meta.guns).filter(id=>!only||only.has(id)).flatMap(id => [id, id + '_s', id + '_m', id + '_l']));
for (const map of readdirSync(root + 'maps')) {
  const path = `${root}maps/${map}/world.bin`; if (!existsSync(path)) continue; const { meta, body } = readWorld(path), mesh = {}, out = []; let at = 0, n = 0;
  // the order of the map's own meshes and every byte in them stay; only what the two files share is taken from assets/
  const add = (name, h, from) => { const q = mesh[name] = { ...h }; for (const k of STREAMS) if (h[k]) { const b = from.subarray(h[k][0], h[k][0] + h[k][1]); q[k] = [at, b.length]; out.push(b); at += b.length; } };
  for (const [name, h] of Object.entries(meta.mesh)) { const b = !name.startsWith('s_') && (!only || guns.has(name)) && base.meta.mesh[name]; if (b) { add(name, b, base.body); n++; } else if (!guns.has(name)) add(name, h, body); }
  for (const name of guns) if (!mesh[name] && base.meta.mesh[name]) { add(name, base.meta.mesh[name], base.body); n++; }
  meta.mesh = mesh; meta.guns = only ? {...meta.guns,...Object.fromEntries([...only].map(id=>[id,base.meta.guns[id]]))} : base.meta.guns; if(!only) meta.rigs = base.meta.rigs; const js = Buffer.from(JSON.stringify(meta)), len = Buffer.alloc(4); len.writeUInt32LE(js.length); writeFileSync(path, Buffer.concat([len, js, ...out])); console.log(map, n, 'shared models refreshed,', Object.keys(mesh).length - n, 'of its own kept');
}
