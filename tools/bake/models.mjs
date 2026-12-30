// Models that are built from code alone, by name. patch.mjs rebuilds any of them without the scans.
// Each entry returns { meshes: { name: Mesh }, rig?: bones, gun?: grip data, meta?: extra header fields }.
import { dragon } from './creatures.mjs';
import { ninja } from './ninja.mjs';
import { master, matron, trainer, marrow, sharpener, globe, femur, gear } from './staff.mjs';
import { guns } from './guns.mjs';
import { guns2, NEW } from './guns2.mjs';
import { POWERUPS } from './powerups.mjs';
import { hand } from './hands.mjs';
import { shell } from './pistol.mjs';
import { body as crate, lid, lock } from './box.mjs';
export const rigOf = bones => bones.map(b => [b.a, b.b, b.up].map(v => v.map(x => Math.round(x * 1e4) / 1e4)));
export const body = (name, f) => async () => { const c = f(); c.mesh.lod = c.lod; c.mesh.top = c.top; return { meshes: { [name]: c.mesh }, rig: rigOf(c.bones) }; };
const gun = (id, from = id => guns(null, id)[id]) => async () => { const { g, s, m, l, ...rest } = from(id); return { meshes: { [id]: g, ...(s && { [id + '_s']: s }), ...(m && { [id + '_m']: m }), ...(l && { [id + '_l']: l }) }, gun: rest }; };
export const MODELS = {
  cage: async () => (await import('../zenith/cage.mjs')).cage(),      // Zenith City's work lift
  dragon: body('dragon', dragon), ninja: body('ninja', ninja), teacher: body('teacher', master), teacher2: body('teacher2', matron), sub: body('sub', trainer), principal: body('principal', marrow), bot: body('bot', sharpener), globe: async () => ({ meshes: { globe: globe() } }), femur: async () => ({ meshes: { femur: femur() } }), gear: async () => ({ meshes: { gear: gear() } }),
  hands: async () => ({ meshes: { handR: hand('R'), handC: hand('C'), handL: hand('L') } }),
  box: async () => ({ meshes: { chest: crate(), lid: lid(), boxlock: Object.assign(lock(), { fine: true }) } }),
  shell: async () => ({ meshes: { shell: Object.assign(shell(undefined, false, 9), { fine: true }) } }),
  ...Object.fromEntries(['pistol', 'ar', 'shotgun', 'minigun', 'smg', 'lmg', 'magnum', 'crossbow', 'storm'].map(id => [id, gun(id)])),
  ...Object.fromEntries(Object.keys(NEW).map(id => [id, gun(id, guns2)])),
  ...Object.fromEntries(Object.entries(POWERUPS).map(([id, f]) => [id, async () => ({ meshes: { [id]: f() } })])),
};
