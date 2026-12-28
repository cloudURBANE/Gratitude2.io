// Models that are built from code alone, by name. patch.mjs rebuilds any of them without the scans.
// Each entry returns { meshes: { name: Mesh }, rig?: bones, gun?: grip data, meta?: extra header fields }.
import { dragon } from './creatures.mjs';
import { guns } from './guns.mjs';
import { hand } from './hands.mjs';
import { shell } from './pistol.mjs';
export const rigOf = bones => bones.map(b => [b.a, b.b, b.up].map(v => v.map(x => Math.round(x * 1e4) / 1e4)));
export const body = (name, f) => async () => { const c = f(); return { meshes: { [name]: c.mesh }, rig: rigOf(c.bones) }; };
const gun = id => async () => { const { g, s, m, l, ...rest } = guns(null)[id]; return { meshes: { [id]: g, ...(s && { [id + '_s']: s }), ...(m && { [id + '_m']: m }), ...(l && { [id + '_l']: l }) }, gun: rest }; };
export const MODELS = {
  dragon: body('dragon', dragon),
  hands: async () => ({ meshes: { handR: hand('R'), handC: hand('C'), handL: hand('L') } }),
  shell: async () => ({ meshes: { shell: Object.assign(shell(undefined, false, 9), { fine: true }) } }),
  ...Object.fromEntries(['pistol', 'ar', 'shotgun', 'minigun', 'smg', 'lmg', 'magnum', 'crossbow', 'storm'].map(id => [id, gun(id)])),
};
