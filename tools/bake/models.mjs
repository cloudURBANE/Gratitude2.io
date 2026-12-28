// Models that are built from code alone, by name. patch.mjs rebuilds any of them without the scans.
// Each entry returns { meshes: { name: Mesh }, rig?: bones, gun?: grip data, meta?: extra header fields }.
import { dragon } from './creatures.mjs';
import { tweed, chalk, coach, marrow, sharpener, globe, femur, gear } from './staff.mjs';
import { guns } from './guns.mjs';
import { POWERUPS } from './powerups.mjs';
export const rigOf = bones => bones.map(b => [b.a, b.b, b.up].map(v => v.map(x => Math.round(x * 1e4) / 1e4)));
export const body = (name, f) => async () => { const c = f(); c.mesh.lod = c.lod; c.mesh.top = c.top; return { meshes: { [name]: c.mesh }, rig: rigOf(c.bones) }; };
const gun = id => async () => { const { g, s, m, ...rest } = guns(null)[id]; return { meshes: { [id]: g, ...(s && { [id + '_s']: s }), ...(m && { [id + '_m']: m }) }, gun: rest }; };
export const MODELS = {
  dragon: body('dragon', dragon), teacher: body('teacher', tweed), teacher2: body('teacher2', chalk), sub: body('sub', coach), principal: body('principal', marrow), bot: body('bot', sharpener), globe: async () => ({ meshes: { globe: globe() } }), femur: async () => ({ meshes: { femur: femur() } }), gear: async () => ({ meshes: { gear: gear() } }),
  ...Object.fromEntries(['ar', 'shotgun', 'minigun', 'smg', 'lmg', 'magnum', 'crossbow', 'storm'].map(id => [id, gun(id)])),
  ...Object.fromEntries(Object.entries(POWERUPS).map(([id, f]) => [id, async () => ({ meshes: { [id]: f() } })])),
};
