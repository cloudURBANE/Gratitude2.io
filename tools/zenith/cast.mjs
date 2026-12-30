import { ninja } from '../bake/creatures.mjs';
import { MODELS, body } from '../bake/models.mjs';
import { armor } from './armor.mjs';

export async function cast(meshes, rigs) {
  for (const name of ['teacher','teacher2','sub','principal','ninja']) {
    const build = name === 'ninja' ? body(name, () => ninja(null, armor)) : MODELS[name];
    const model = await build();
    Object.assign(meshes, model.meshes);
    rigs[name] = model.rig;
  }
}
