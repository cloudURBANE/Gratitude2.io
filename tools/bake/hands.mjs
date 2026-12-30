// First person hands in fitted ninja gloves with wrapped forearms. Millimetres; the origin is the middle of a gun's grip, the arm runs back toward the player.
//   handR  holds any grip, finger on the trigger     handC  the support hand folded over handR on a handgun     handL  palm up under a handguard or a magazine
import { Mesh, L, TEAM, sculpt, noise3, fbm } from './lib.mjs';
const MM = 0.001, GLOVE = { layer: L.cloth, tint: [0.62, 0.63, 0.7] }, PAD = { layer: L.scales, tint: [0.46, 0.47, 0.54] }, WRAP = { layer: L.cloth, tint: [0.62, 0.6, 0.6] }, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function hand(kind, winter=false) {
  const P = [], s = kind === 'L' || kind === 'C' ? -1 : 1, V = (v, m) => [v[0] * (m ? s : 1) * MM, v[1] * MM, v[2] * MM], flip = kind === 'L', joints = [];
  const c = (a, b, ra, rb, o = {}) => P.push({ a: V(a, flip), b: V(b, flip), ra: ra * MM, rb: rb * MM, ...GLOVE, ...o, k: (o.k ?? 4) * MM }), e = (at, r, rot, o = {}) => P.push({ c: V(at, flip), r: r.map(v => v * MM), rot, ...GLOVE, ...o, k: (o.k ?? 6) * MM });
  // a finger through its joints: each bone narrows at the middle, each joint swells, the tip is a soft pad
  const finger = (J, R, k = 3.5) => { for (let i = 0; i < J.length - 1; i++) { const a = J[i], b = J[i + 1], m = a.map((v, q) => (v + b[q]) / 2), rm = (R[i] + R[i + 1]) / 2 * 0.955; c(a, m, R[i], rm, { k }); c(m, b, rm, R[i + 1], { k }); if (i) joints.push([V(a, flip), R[i] * MM]); } };
  if (kind === 'R') {
    const Y = [1, -18.5, -36.5], t = y => -y * 0.36;
    finger([[25, 19, 6], [24.5, 26, -32], [15.5, 28.5, -60], [1, 28, -76]], [10.6, 9.8, 8.8, 7.6]);
    Y.forEach((y, i) => finger([[26, y, 6 + t(y)], [25.5, y - 1, -29 + t(y)], [1, y - 2.5, -38 + t(y)], [-19, y - 2.5, -27 + t(y)]], [10.4, 10, 9.4, 8].map(r => r * (i === 2 ? 0.9 : 1))));
    [[25, 19, 6], ...Y.map(y => [26, y, 6 + t(y)])].forEach((p, i) => { c(p, [13, -4 - i * 7, 62], 10.6, 13, { k: 9 }); e([p[0] + 6.8, p[1] + 0.5, p[2] + 1], [7.4, 9.2, 13], [0.35, 0.1, 0], { ...PAD, k: 1.2 }); }); e([25.5, -7, 36], [10, 27, 21], [0.35, 0.28, 0.12], { ...PAD, k: 1.5 });
    c([-4, 6, 40], [6, -26, 58], 14, 16, { k: 12 }); c([-6, 8, 40], [-21, 24, 20], 13.5, 10.8, { k: 8 }); finger([[-21, 24, 20], [-25, 31.5, -8], [-23, 33, -33]], [10.8, 9.8, 7.8]);
    c([10, -10, 62], [16, -18, 92], 21, 21.5, { k: 12 }); arm([16, -18, 92], [118, -150, 372]);
  } else if (kind === 'C') {
    const Y = [-1, -19.5, -37.5, -54], t = y => -y * 0.33;
    Y.forEach((y, i) => finger([[-37, y - 1, -10 + t(y)], [-31, y, -47 + t(y)], [-3, y, -58 + t(y)], [19, y - 1, -51 + t(y)], [30, y - 2, -40 + t(y)]], [10.6, 10, 9.6, 9, 7.8].map(r => r * (i === 3 ? 0.88 : 1))));
    Y.forEach((y, i) => { const p = [-37, y - 1, -10 + t(y)]; c(p, [-36, -28 - i * 5, 52], 10.6, 13, { k: 9 }); e([p[0] - 6.8, p[1], p[2] + 1], [7.4, 9.2, 13], [0.35, -0.15, 0], { ...PAD, k: 1.2 }); }); e([-43.5, -24, 28], [10, 31, 20], [0.3, -0.05, 0], { ...PAD, k: 1.5 });
    c([-31, -4, 22], [-33, -34, 44], 14, 16, { k: 12 }); c([-31, 0, 26], [-33, 11, 6], 13, 11, { k: 8 }); finger([[-33, 11, 6], [-32, 17.5, -26], [-26, 23, -55]], [11, 10, 7.8]);
    c([-37, -34, 50], [-46, -44, 80], 20, 21.5, { k: 12 }); arm([-46, -44, 80], [-176, -190, 340]);
  } else {                                                 // built for the right side and mirrored
    e([4, -35, 0], [36, 14, 43], [0, 0, 0], { k: 10 });
    for (let i = 0; i < 4; i++) { const z = -36 + i * 22.5, l = i === 3 ? 0.88 : 1; finger([[-20, -37, z], [-42 * l, -22, z - 2], [-45 * l, 0, z - 4], [-34 * l, 16 * l, z - 5]], [11, 10.6, 9.6, 8].map(r => r * (i === 3 ? 0.9 : 1))); e([-22, -43, z], [9.5, 7, 7.8], [0, 0, -0.5], { ...PAD, k: 1.2 }); }
    finger([[24, -34, 14], [40, -16, -8], [38, 12, -28]], [13, 11, 8.5], 6); c([12, -38, 28], [48, -72, 96], 24, 22, { k: 18 }); arm([48, -72, 96], [172, -222, 360]);
  }
  function arm(a, b) {
    const at = u => a.map((v, i) => v + (b[i] - v) * u); c(at(0), at(0.1), 23, 26, { k: 8 }); c(at(0.075), at(0.105), 31.5, 32.5, { flag: TEAM, tint: [1, 1, 1], layer: L.cloth, k: 1.5 }); c(at(0.1), at(1), winter ? 35 : 27, winter ? 56 : 45, { ...WRAP, k: 2, arm: true });
    const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d); wrap = { a: V(a, flip), d: d.map((v, i) => v / l * (flip && !i ? s : 1)), l: l * MM };
  }
  var wrap;
  // cloth bands wound up the forearm, each one overlapping the last; creases where the glove bends
  const along = (x, y, z) => (x - wrap.a[0]) * wrap.d[0] + (y - wrap.a[1]) * wrap.d[1] + (z - wrap.a[2]) * wrap.d[2], band = (x, y, z) => { const u = along(x, y, z), g = Math.atan2(y - wrap.a[1] - wrap.d[1] * u, x - wrap.a[0] - wrap.d[0] * u) / 6.28319, q = u / 0.027 + g; return [u, q - Math.floor(q)]; };
  const detail = (x, y, z) => { const [u, f] = band(x, y, z); if (winter && u>.036) return .0022*Math.sin(80*u+noise3(x*16,y*16,z*16)*4); if (u > 0.036) return (0.0030 * Math.pow(f, 0.6) - 0.0030 * clamp((f - 0.93) / 0.07)) + noise3(x * 130, y * 130, z * 130) * 0.0007; let k = noise3(x * 90, y * 90, z * 90) * 0.0005; for (const [p, r] of joints) { const d = Math.hypot(x - p[0], y - p[1], z - p[2]); if (d < r * 1.7) k -= 0.0007 * Math.cos((x - p[0] + y - p[1] + z - p[2]) * 1500) ** 2 * (1 - d / (r * 1.7)); } return k; };
  // glove, armour and cuff are carved one by one, so each keeps a clean edge where they overlap
  const cut = (list, tris, cell, det) => sculpt(list, { cell, tris, pad: 0.02, uv: 'box', detail: det, color: (p, n, q, ao) => { const [u, f] = band(...p), w = !winter && u > 0.04 && !q.flag ? 0.45 + 0.55 * clamp(f * 2.2) - 0.35 * clamp((f - 0.9) / 0.1) : 1, dirt = 0.86 + 0.3 * fbm(p[0] * 40, p[1] * 40, p[2] * 40, 3); return q.tint.map(t => t * w * dirt * (0.3 + 0.7 * ao)); } }), is = l => P.filter(p => (p.flag ? 2 : p.layer === L.scales ? 1 : 0) === l), m = new Mesh();
  m.add(cut(is(0), winter ? 3150 : kind === 'L' ? 1700 : 2100, winter?.0021:.0026, detail)); m.add(cut(is(1), 420, 0.0014)); m.add(cut(is(2), 130, 0.0026, (x, y, z) => noise3(x * 60, y * 60, z * 60) * 0.0012));
  for (const v of m.v) { const k = v.layer === L.leather ? 4.5 : v.layer === L.scales ? 2.6 : v.flag || Math.hypot(...v.p) > 0.115 ? 3 : 5.5; v.uv = v.uv.map(q => q * k); }                       // the scans are of furniture; a glove needs a finer weave
  return m;
}
