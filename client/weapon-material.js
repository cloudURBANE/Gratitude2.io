// Forge state belongs to the receiver and its moving parts. No avatar node
// holds even a reference to the mutable colour uniform.
export function viewMaterial(role, uniforms) {
  const { uG2W, uTeam, uForge } = uniforms;
  if (role === 'blade') return [{ GUN: '' }, { uG2W }];      // plain steel: no glove cloth, no forge
  return role === 'weapon'
    ? [{ GUN: '', WEAPON: '' }, { uG2W, uForge }]
    : [{ GUN: '', TINTED: '' }, { uG2W, uTeam }];
}

export function magazinePose(mag, axis, out) {
  // The magazine must clear the well before the wrist turns it.
  const free = Math.max(0, Math.min(1, (out - .123) / .14));
  mag[0] = -.055 * free;
  mag[1] = axis[1] * out;
  mag[2] = axis[2] * out;
  mag[3] = -.46 * free;
}
