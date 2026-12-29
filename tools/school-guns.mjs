// Copies the gun meshes and their figures from assets/world.bin into maps/frostbell/world.bin, which carries its own set, and touches nothing else.   node tools/school-guns.mjs
import { writeFileSync } from 'node:fs';
import { readWorld } from './bake/world.mjs';
const R = new URL('..', import.meta.url).pathname.replace(/\/$/, ''), a = readWorld(R + '/assets/world.bin'), path = R + '/maps/frostbell/world.bin', b = readWorld(path);
const ids = Object.keys(a.meta.guns), names = Object.keys(a.meta.mesh).filter(n => ids.some(i => n === i || [i + '_s', i + '_m', i + '_l'].includes(n))), out = [], mesh = {}; let at = 0;
for (const [n, h, src] of [...Object.entries(b.meta.mesh).filter(([n]) => !names.includes(n)).map(([n, h]) => [n, h, b.body]), ...names.map(n => [n, a.meta.mesh[n], a.body])]) { const q = mesh[n] = { ...h }; for (const k of 'PNUCBWIJ') if (h[k]) { out.push(src.subarray(h[k][0], h[k][0] + h[k][1])); q[k] = [at, h[k][1]]; at += h[k][1]; } }
Object.assign(b.meta.guns, a.meta.guns); b.meta.mesh = mesh; const js = Buffer.from(JSON.stringify(b.meta)), len = Buffer.alloc(4); len.writeUInt32LE(js.length); writeFileSync(path, Buffer.concat([len, js, ...out])); console.log(names.length, 'meshes', path);
