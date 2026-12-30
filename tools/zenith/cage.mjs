// The work lift on the blank east wall: a builders' cage on two ropes, its gates, the fenced landing on Sixth Avenue and the gate in the parapet.
// MAP=zenith node tools/patch.mjs cage rebuilds it. Sizes come from shared/zenith.js, so what you see is what stops you. y 0 is the cage's floor; z runs along the wall, the tower is on the -x side.
import { Mesh, LAMP, TILE } from '../bake/lib.mjs';
TILE[22] ??= 2;
const METAL = 22, STEEL = 11, RUBBER = 9, CONCRETE = 2, SHINE = 0;      // layers of the city's sheet (MAT in tools/zenith.mjs)
const FRAME = [.56, .58, .61], BAR = [.78, .80, .82], DECK = [.72, .73, .74], DARK = [.24, .25, .27], SAFE = [.80, .52, .10], WORN = [.58, .40, .13], HOIST = [.42, .50, .55];
const HX = 1.1, HZ = 2.85, TALL = 2.5, GAP = .115;
const box = (m, a, b, layer, tint, o = {}) => m.box(...[0, 1, 2].map(k => Math.abs(b[k] - a[k])), layer, tint, [0, 1, 2].map(k => (a[k] + b[k]) / 2), o.rot || [0, 0, 0], o);
// a square bar without ends, thin enough that nobody misses them
function rod(m, a, b, r, layer, tint) { const up = Math.abs(b[1] - a[1]) > Math.hypot(b[0] - a[0], b[2] - a[2]); m.tube([[...a, r], [...b, r]], layer, tint, { seg: 4, cap: false, up: up ? [0, 0, 1] : [0, 1, 0] }); }
// Upright bars from p to q (x, z), between two heights
function bars(m, p, q, y0, y1, tint = BAR, r = .0085) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / GAP)); for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; rod(m, [x, y0, z], [x, y1, z], r, METAL, tint); } }
const rail = (m, p, q, y, h = .05, w = .045, tint = FRAME) => box(m, [Math.min(p[0], q[0]) - (p[0] === q[0] ? w / 2 : 0), y - h / 2, Math.min(p[1], q[1]) - (p[1] === q[1] ? w / 2 : 0)], [Math.max(p[0], q[0]) + (p[0] === q[0] ? w / 2 : 0), y + h / 2, Math.max(p[1], q[1]) + (p[1] === q[1] ? w / 2 : 0)], METAL, tint);
const post = (m, x, z, y0, y1, w = .07, tint = FRAME) => box(m, [x - w / 2, y0, z - w / 2], [x + w / 2, y1, z + w / 2], METAL, tint);
// One panel of cage between two posts: kick plate, three rails, bars
function panel(m, p, q, top = TALL, kick = SAFE) { rail(m, p, q, .09, .18, .02, kick); rail(m, p, q, 1.1, .05); rail(m, p, q, top - .06, .07); bars(m, p, q, .18, top - .09); }
// A leaf of a gate in the y, z plane from z0 to z1: a painted frame, a brace, bars
function leaf(m, x, z0, z1, y0, y1, handle) {
  const w = .05, t = .036, L = z1 - z0; for (const y of [y0 + w / 2, y1 - w / 2]) box(m, [x - t / 2, y - w / 2, z0], [x + t / 2, y + w / 2, z1], METAL, SAFE); for (const z of [z0 + w / 2, z1 - w / 2]) box(m, [x - t / 2, y0 + w, z - w / 2], [x + t / 2, y1 - w, z + w / 2], METAL, SAFE);
  box(m, [x - t / 2, 1.04, z0 + w], [x + t / 2, 1.09, z1 - w], METAL, WORN); bars(m, [x, z0 + w], [x, z1 - w], y0 + w, y1 - w); rod(m, [x + .012, y0 + w, z0 + w], [x + .012, 1.05, z1 - w], .012, METAL, WORN); box(m, [x - .012, y0 + w, z0 + w], [x + .012, y0 + .2, z1 - w], METAL, WORN); void L;
  if (handle) { const z = handle; for (const s of [-1, 1]) { box(m, [x + s * .02, .98, z - .012], [x + s * .06, 1.0, z + .012], STEEL, DARK); box(m, [x + s * .02, 1.2, z - .012], [x + s * .06, 1.22, z + .012], STEEL, DARK); box(m, [x + s * .05, .98, z - .012], [x + s * .066, 1.22, z + .012], STEEL, DARK); } }
}
// A push-button box looking along +x (s 1) or -x (s -1)
function buttons(m, x, y, z, s) {
  box(m, [x, y - .16, z - .1], [x + s * .09, y + .16, z + .1], METAL, [.62, .6, .55], { bevel: .008 }); box(m, [x + s * .088, y - .13, z - .075], [x + s * .094, y + .13, z + .075], STEEL, DARK);
  m.cyl(.026, .026, .022, METAL, [.12, .4, .2], [x + s * .1, y + .06, z], [0, 0, Math.PI / 2], 12); m.cyl(.03, .034, .03, METAL, [.62, .07, .05], [x + s * .104, y - .035, z], [0, 0, Math.PI / 2], 14); m.cyl(.01, .01, .012, SHINE, [.75, .62, .3], [x + s * .1, y + .108, z], [0, 0, Math.PI / 2], 8, { flag: LAMP });
}
function hoist(m, s) {      // a traction hoist hung on the end frame: gear case, motor with its fins, brake lever, the rope running through
  const z = s * (HZ + .2); for (const x of [-.24, .24]) box(m, [x - .03, .62, s * (HZ + .02)], [x + .03, 1.62, s * (HZ + .08)], METAL, FRAME);
  box(m, [-.3, .78, s * (HZ + .06)], [.3, .84, s * (HZ + .3)], METAL, FRAME); box(m, [-.17, .84, z - .11], [.17, 1.24, z + .11], METAL, HOIST, { bevel: .02 }); m.cyl(.1, .1, .3, METAL, HOIST, [.31, 1.05, z], [0, 0, Math.PI / 2], 14); for (let i = 0; i < 6; i++) m.cyl(.117, .117, .012, METAL, DARK, [.2 + i * .042, 1.05, z], [0, 0, Math.PI / 2], 14); m.cyl(.085, .06, .05, METAL, DARK, [.485, 1.05, z], [0, 0, -Math.PI / 2], 12);
  m.cyl(.035, .028, .16, STEEL, DARK, [0, 1.32, z], [0, 0, 0], 10); m.cyl(.045, .045, .03, METAL, SAFE, [0, 1.25, z], [0, 0, 0], 10); rod(m, [-.17, 1.16, z + s * .05], [-.34, 1.3, z + s * .05], .012, STEEL, DARK); m.cyl(.02, .02, .07, RUBBER, [.5, .08, .06], [-.36, 1.32, z + s * .05], [0, 0, .9], 8);
  box(m, [.33, 1.5, s * (HZ + .02)], [.43, 1.66, z + s * .03], METAL, WORN, { bevel: .01 });      // the catch on the safety rope, the still one that hangs to the street
}
function cabin() {
  const m = new Mesh(), X = HX, Z = HZ;
  // floor: ribbed plates on a frame, seen from below by everybody waiting on the street
  for (const [a, b] of [[-Z, -.955], [-.945, .945], [.955, Z]]) box(m, [-X, -.03, a], [X, 0, b], METAL, DECK, { seg: [5, 1, 5] }); for (let i = 0; i < 27; i++) box(m, [-X + .06, 0, -Z + .12 + i * .216], [X - .06, .004, -Z + .15 + i * .216], METAL, [.86, .87, .88], { seg: [5, 1, 1] });
  for (const x of [-X + .05, 0, X - .05]) box(m, [x - .045, -.17, -Z], [x + .045, -.03, Z], METAL, FRAME); for (let i = 0; i < 6; i++) box(m, [-X, -.13, -Z + .03 + i * (2 * Z - .1) / 5], [X, -.03, -Z + .09 + i * (2 * Z - .1) / 5], METAL, DARK);
  for (const x of [-X, X]) for (const z of [-Z, Z]) post(m, x, z, -.17, TALL); for (const z of [-1.24, 1.24]) post(m, -X, z, 0, TALL, .06); for (const z of [-2.39, -1.01, .95]) post(m, X, z, 0, TALL, .06);
  panel(m, [-X, -Z], [-X, -1.24]); panel(m, [-X, 1.24], [-X, Z]); panel(m, [X, -Z], [X, -2.39]); panel(m, [X, -1.01], [X, .95]); panel(m, [X, .95], [X, Z]); for (const s of [-1, 1]) panel(m, [-X, s * Z], [X, s * Z]);
  rail(m, [-X, -1.24], [-X, 1.24], TALL - .06, .07); rail(m, [X, -2.39], [X, -1.01], TALL - .06, .07); box(m, [-X - .11, TALL - .06, -2.5], [-X - .03, TALL + .01, 2.5], METAL, FRAME); box(m, [X + .03, TALL - .06, -2.45], [X + .11, TALL + .01, .4], METAL, FRAME);      // the tracks the gates hang on
  // cover: sheet on three bows, snow on top, one work lamp in its cage
  box(m, [-X - .04, TALL, -Z - .04], [X + .04, TALL + .025, Z + .04], METAL, [.44, .46, .48]); const snow = m.v.length; box(m, [-X - .02, TALL + .025, -Z - .02], [X + .02, TALL + .05, Z + .02], 19, [1, 1, 1], { bevel: .012 }); for (const v of m.v.slice(snow)) v.s = 1; for (const z of [-1.9, 0, 1.9]) box(m, [-X, TALL - .06, z - .03], [X, TALL, z + .03], METAL, DARK);
  box(m, [-.08, TALL - .1, -.34], [.08, TALL - .06, .34], METAL, DARK); box(m, [-.055, TALL - .118, -.31], [.055, TALL - .1, .31], SHINE, [1, .93, .8], { flag: LAMP }); for (let i = 0; i < 5; i++) rod(m, [-.09, TALL - .13, -.3 + i * .15], [.09, TALL - .13, -.3 + i * .15], .004, STEEL, DARK);
  for (const s of [-1, 1]) hoist(m, s); post(m, -X + .13, 1.36, 0, 1.44, .045); buttons(m, -X + .15, 1.26, 1.36, 1);
  m.tube([[-X + .13, 1.4, 1.36, .012], [-X + .07, 1.7, 1.33, .012], [-X + .06, TALL - .12, 1.36, .012], [-X + .06, TALL - .12, 2.5, .012], [-.3, TALL - .12, Z - .06, .012], [-.12, 1.9, Z + .04, .012], [.05, 1.3, Z + .12, .012]], RUBBER, [.3, .3, .32], { seg: 5 });
  // rubber wheels that keep it off the concrete
  for (const z of [-2.2, 2.2]) for (const y of [.02, 1.9]) { for (const s of [-1, 1]) box(m, [-X - .2, y - .015, z + s * .055 - .008], [-X, y + .015, z + s * .055 + .008], METAL, DARK); m.cyl(.1, .1, .08, RUBBER, [.32, .32, .33], [-X - .19, y, z], [Math.PI / 2, 0, 0], 16); m.cyl(.03, .03, .13, STEEL, BAR, [-X - .19, y, z], [Math.PI / 2, 0, 0], 8); }
  // The lamp moves with the cage, so its light is part of the paint: strongest on the floor under it, gone at the ends
  for (const v of m.v) { if (v.flag === LAMP || v.layer === 19) continue; const [x, y, z] = v.p, d = [-x, TALL - .15 - y, -z], l = Math.hypot(...d) || 1, k = Math.abs(x) < X + .03 && Math.abs(z) < Z + .03 && y > -.04 ? Math.max(.12, (v.n[0] * d[0] + v.n[1] * d[1] + v.n[2] * d[2]) / l) * 3.4 / (1 + l * l * .55) : 0; if (y < TALL - .02) v.tint = v.tint.map((c, i) => Math.min(1.98, c * (1 + k * [1, .92, .78][i]))); }
  return m;
}
function landing() {      // y 0 is the street at the corner; the avenue falls away to the south, so the base grows
  const m = new Mesh(); box(m, [-1.4, -1.8, -3.2], [1.42, .02, 3.2], CONCRETE, [.92, .92, .94], { bevel: .02, tile: 3.2 }); for (const x of [-.7, .7]) box(m, [x - .09, .02, -2.8], [x + .09, .035, 2.8], RUBBER, [.3, .3, .3]);
  const X = 1.3, Z = 3.1, H = 2.2; for (const [x, z] of [[-X, -Z], [X, -Z], [-X, Z], [X, Z], [X, -2.38], [X, -1.02], [X, 1.04]]) post(m, x, z, 0, H, .07); for (const [p, q] of [[[-X, -Z], [X, -Z]], [[-X, Z], [X, Z]], [[X, -Z], [X, -2.38]], [[X, -1.02], [X, 1.04]], [[X, 1.04], [X, Z]]]) panel(m, p, q, H, WORN);
  rail(m, [X, -2.38], [X, -1.02], H - .06, .07); box(m, [X + .03, H - .08, -3.05], [X + .1, H, -.35], METAL, FRAME); post(m, X + .07, -.72, 0, 1.36, .05); buttons(m, X + .095, 1.2, -.72, 1); return m;
}
function sill() {      // the way through the parapet: two posts and a header, a call button on the roof side. x 0 is where the gate shuts
  const m = new Mesh(); for (const s of [-1, 1]) post(m, -.32, s * 1.24, 0, 2.3, .09); box(m, [-.365, 2.21, -1.285], [-.275, 2.3, 1.285], METAL, FRAME); box(m, [-.16, 2.06, -2.5], [-.1, 2.13, 2.5], METAL, FRAME); for (const s of [-1, 1]) box(m, [-.32, 2.06, s * 1.24 - .03], [-.1, 2.12, s * 1.24 + .03], METAL, FRAME);
  box(m, [-.52, -.005, -1.2], [-.18, .012, 1.2], METAL, DECK); box(m, [-.2, .012, -1.2], [-.18, .016, 1.2], METAL, SAFE); buttons(m, -.37, 1.25, 1.24, -1); return m;
}
export async function cage() {
  const gateW = new Mesh(), gateE = new Mesh(), flap = new Mesh(), rope = new Mesh(), meshes = { s_stage: cabin(), s_gatew: gateW, s_gatee: gateE, s_flap: flap, s_rope: rope, s_land: landing(), s_sill: sill() };
  leaf(gateW, 0, -.6, .6, .03, 2.42); leaf(gateE, 0, -.66, .66, .03, 2.42, .5); box(flap, [-.66, -.012, -1.15], [0, .006, 1.15], METAL, DECK); box(flap, [-.66, .006, -1.15], [-.6, .009, 1.15], METAL, SAFE); for (let i = 0; i < 7; i++) box(flap, [-.58 + i * .085, .006, -1.1], [-.56 + i * .085, .01, 1.1], METAL, [.6, .61, .62]);
  rope.tube([[0, 0, 0, .012], [0, 1, 0, .012]], STEEL, [.62, .64, .66], { seg: 5, cap: false });
  for (const [i, x, w, h] of [[15, -.09, 1.2, 2.02], [16, .055, .65, 2.12]]) for (const [k, s] of [['a', -1], ['b', 1]]) { const m = meshes[`s_door${i}${k}`] = new Mesh(); leaf(m, x, s < 0 ? 0 : -w, s < 0 ? w : 0, .035, h, s < 0 ? w - .12 : -w + .12); }
  for (const [k, m] of Object.entries(meshes)) { m.slip = .0001; for (const v of m.v) { v.ao = v.flag === LAMP ? 1 : k === 's_stage' && v.p[1] < 0 && v.n[1] < -.5 ? .5 : v.layer === RUBBER || v.p[1] < .1 && v.n[1] < .5 ? .7 : .92; } } return { meshes };
}
