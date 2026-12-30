// Creature sculpts. Front is -z, up is +y, metres. Each returns { mesh, bones }: a bone is a segment a->b with an up hint,
// and the game poses creatures simply by moving those segment ends about.
import { Mesh, sculpt, mirror, L, GLOW, TEAM, V, fbm, noise3 } from './lib.mjs';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const chain = (pts, up, o = {}) => { let at = 0; return pts.slice(0, -1).map((p, i) => { const q = { a: p.slice(0, 3), b: pts[i + 1].slice(0, 3), up, at, ...o }; at += V.len(V.sub(q.b, q.a)); return q; }); };
const caps = (pts, first, o = {}) => pts.slice(0, -1).map((p, i) => ({ a: p.slice(0, 3), b: pts[i + 1].slice(0, 3), ra: p[3], rb: pts[i + 1][3], bone: first + i, k: 0.08, ...o }));
// Creature vertex colour channels: r = belly mask, g = shading, b = marking mask
const claw = (m, p, r, bone, layer = L.bone, tint = [0.55, 0.9, 0], seg = 6) => m.tube(p.map((q, i) => [...q, r * (1 - i / (p.length - 1)) + 0.0015]), layer, tint, { seg, tile: 0.4, bones: p.map(() => ({ b: [bone, 0, 0], w: [1, 0, 0] })) });

export function sphere(m, c, r, bone, layer, tint, flag, seg = 8, rings = 6) { const id = []; for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) { const t = j / rings * Math.PI, a = i / seg * 6.28319, n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]; id.push(m.vert([c[0] + n[0] * r[0], c[1] + n[1] * r[1], c[2] + n[2] * r[2]], V.norm([n[0] / r[0], n[1] / r[1], n[2] / r[2]]), [i / seg, j / rings], tint, layer, { flag, b: [bone, 0, 0], w: [1, 0, 0] })); } for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = id[j * (seg + 1) + i], b = id[j * (seg + 1) + i + 1], d = id[(j + 1) * (seg + 1) + i], e = id[(j + 1) * (seg + 1) + i + 1]; m.tri(a, b, e); m.tri(a, e, d); } return m; }

/* ---------- dragons ---------- */
export function dragon() {
  const sp = [[0, 1.12, -3.35, 0.24], [0, 0.98, -2.7, 0.27], [0, 0.6, -2.0, 0.36], [0, 0.2, -1.3, 0.62], [0, 0.02, -0.3, 0.78], [0, 0.05, 0.75, 0.58], [0, 0.12, 1.65, 0.4], [0, 0.14, 2.6, 0.28], [0, 0.13, 3.6, 0.19], [0, 0.15, 4.6, 0.11], [0, 0.2, 5.7, 0.03]], up = [0, 1, 0];
  const bones = chain(sp, up, { wrap: 5.2, tile: 3.4 }); bones.push({ a: [0, 1.16, -3.35], b: [0, 1.14, -4.85], up, wrap: 2.4, tile: 1.7 }, { a: [0, 1.0, -3.5], b: [0, 0.93, -4.7], up, wrap: 2.4, tile: 1.7 });      // 10 head, 11 jaw
  const wing = s => { const X = (x, y, z) => [s * x, y, z], r = X(0.5, 0.5, -0.95), e = X(2.1, 1.0, -0.9), w = X(3.4, 0.95, -1.75), t = [X(6.3, 0.6, -0.7), X(5.5, 0.45, 1.25), X(4, 0.35, 2.3), X(2.3, 0.3, 2.3)]; return [[r, e], [e, w], [w, t[0]], [w, t[1]], [w, t[2]], [e, t[3]]].map(([a, b]) => ({ a, b, up: [0, 1, 0], wrap: 0.9, tile: 2 })); };
  const leg = (s, z, hind) => { const p = hind ? [[0.5, -0.1, z], [0.86, -0.62, z - 0.22], [0.8, -0.95, z + 0.38], [0.8, -1.3, z + 0.12]] : [[0.5, -0.12, z], [0.84, -0.6, z + 0.3], [0.78, -1.08, z + 0.08], [0.78, -1.3, z - 0.12]]; return p.slice(0, 3).map((a, i) => ({ a: [s * a[0], a[1], a[2]], b: [s * p[i + 1][0], p[i + 1][1], p[i + 1][2]], up: [0, 0, 1], wrap: 1.2, tile: 2 })); };
  const W0 = bones.length; bones.push(...wing(1), ...wing(-1)); const F0 = bones.length; bones.push(...leg(1, -1.05), ...leg(-1, -1.05)); const H0 = bones.length; bones.push(...leg(1, 0.75, true), ...leg(-1, 0.75, true));
  const bp = (i, ra, rb, o) => ({ a: bones[i].a, b: bones[i].b, ra, rb, bone: i, k: 0.14, ...o });
  const S = mirror([
    ...caps(sp, 0, { k: 0.3 }), { c: [0, 0.02, -1.05], r: [0.66, 0.68, 0.75], bone: 3, k: 0.3 }, { c: [0, -0.48, -0.95], r: [0.2, 0.3, 0.75], bone: 3, k: 0.25 }, { c: [0.42, 0.35, -0.85], r: [0.32, 0.3, 0.5], rot: [0, 0, 0.5], bone: 3, k: 0.22, lr: true }, { c: [0.4, 0.02, 0.75], r: [0.36, 0.45, 0.5], bone: [[4, 1], [5, 0.7]], k: 0.22, lr: true },
    // head
    { c: [0, 1.22, -3.62], r: [0.34, 0.29, 0.44], bone: 10, k: 0.16 }, { c: [0, 1.16, -4.3], r: [0.235, 0.17, 0.52], bone: 10, k: 0.16 }, { a: [0.13, 1.26, -4.68], b: [0.08, 1.3, -4.3], ra: 0.075, rb: 0.05, bone: 10, k: 0.06, lr: true }, { a: [0.3, 1.38, -3.6], b: [0.19, 1.33, -4.15], ra: 0.095, rb: 0.055, bone: 10, k: 0.06, lr: true }, { c: [0.29, 1.08, -3.65], r: [0.13, 0.17, 0.27], bone: 10, k: 0.1, lr: true }, { a: [0, 1.38, -3.7], b: [0, 1.32, -4.5], ra: 0.05, rb: 0.035, bone: 10, k: 0.07 },
    { a: [0.24, 0.96, -3.55], b: [0.1, 0.92, -4.68], ra: 0.1, rb: 0.065, bone: 11, k: 0.09, lr: true }, { c: [0, 0.93, -4.15], r: [0.15, 0.075, 0.55], bone: 11, k: 0.09 }, { a: [0, 0.88, -4.65], b: [0, 0.78, -4.6], ra: 0.05, rb: 0.02, bone: 11, k: 0.06 },
    { a: [0.36, 1.03, -4.0], b: [0, 1.035, -4.95], ra: 0.035, rb: 0.03, cut: true, k: 0.03, lr: true }, { c: [0.285, 1.27, -3.98], r: [0.07, 0.06, 0.1], cut: true, k: 0.035, lr: true }, { c: [0.1, 1.27, -4.8], r: [0.035, 0.03, 0.05], cut: true, k: 0.02, lr: true },
    // legs
    bp(F0, 0.3, 0.19, { lr: 3 }), bp(F0 + 1, 0.19, 0.11, { lr: 3 }), bp(F0 + 2, 0.12, 0.13, { k: 0.08, lr: 3 }), { c: [0.62, -0.32, -0.95], r: [0.26, 0.36, 0.28], rot: [0.4, 0, 0.4], bone: F0, k: 0.12, lr: 3 }, bp(H0, 0.42, 0.24, { lr: 3 }), bp(H0 + 1, 0.23, 0.12, { lr: 3 }), bp(H0 + 2, 0.13, 0.15, { k: 0.08, lr: 3 }), { c: [0.66, -0.3, 0.62], r: [0.3, 0.46, 0.4], rot: [-0.3, 0, 0.4], bone: H0, k: 0.12, lr: 3 },
    ...[-0.13, 0, 0.13].flatMap(o => [{ a: [0.78 + o * 0.6, -1.3, -1.18], b: [0.78 + o * 1.5, -1.36, -1.48], ra: 0.075, rb: 0.05, bone: F0 + 2, k: 0.05, lr: 3 }, { a: [0.8 + o * 0.6, -1.3, 0.86], b: [0.8 + o * 1.5, -1.36, 0.52], ra: 0.085, rb: 0.055, bone: H0 + 2, k: 0.05, lr: 3 }]),
    // wing arms
    bp(W0, 0.24, 0.13, { lr: 6 }), bp(W0 + 1, 0.14, 0.085, { lr: 6 }), { c: [1.15, 0.72, -0.95], r: [0.5, 0.18, 0.17], rot: [0, 0, 0.3], bone: W0, k: 0.12, lr: 6 },
  ]);
  const m = sculpt(S, { cell: 0.062, tris: 5600, bones, soft: 0.16, pad: 0.3, detail: (x, y, z) => fbm(x * 5, y * 5, z * 5, 2) * 0.022, color: (p, n, q, ao) => [typeof q.bone === 'number' && q.bone >= W0 ? 0.15 : clamp(-n[1] * 2 - 0.35), 0.35 + 0.65 * ao, clamp(fbm(p[0] * 1.6, p[1] * 1.6, p[2] * 1.6 + 9, 3) * 4 + n[1] * 0.5)] });
  const R = (i, w = 1) => ({ b: [i, 0, 0], w: [w, 0, 0] }), horn = [0.35, 0.95, 0];
  for (const s of [1, -1]) {
    const X = (x, y, z) => [s * x, y, z], B = W0 + (s < 0 ? 6 : 0); sphere(m, X(0.262, 1.27, -3.99), [0.06, 0.052, 0.08], 10, L.steel, [1, 1, 1], GLOW, 10, 7);
    claw(m, [X(0.2, 1.42, -3.45), X(0.33, 1.68, -3.1), X(0.4, 1.8, -2.65), X(0.34, 2.02, -2.25)], 0.105, 10, L.bone, horn, 9); claw(m, [X(0.33, 1.2, -3.42), X(0.55, 1.22, -3.1), X(0.62, 1.38, -2.8)], 0.07, 10, L.bone, horn, 7); claw(m, [X(0.3, 1.0, -3.5), X(0.46, 0.92, -3.22), X(0.52, 0.98, -3.0)], 0.05, 10, L.bone, horn, 6);
    for (let i = 0; i < 7; i++) { const z = -4.72 + i * 0.13, x = 0.07 + i * 0.027, l = i === 1 ? 0.17 : 0.1; claw(m, [X(x, 1.055, z), X(x, 1.055 - l * 0.6, z - 0.01), X(x * 0.95, 1.055 - l, z + 0.02)], i === 1 ? 0.03 : 0.022, 10, L.bone, [1, 1, 0], 5); claw(m, [X(x * 0.86, 0.985, z + 0.06), X(x * 0.86, 1.05, z + 0.06)], 0.019, 11, L.bone, [1, 1, 0], 5); }
    for (const [b, z] of [[F0, -1.48], [H0, 0.52]]) for (const o of [-0.13, 0, 0.13]) claw(m, [X(0.79 + o * 1.5, -1.36, z + 0.02), X(0.79 + o * 1.65, -1.37, z - 0.14), X(0.79 + o * 1.7, -1.46, z - 0.25)], 0.05, b + 2 + (s < 0 ? 3 : 0), L.bone, horn, 6);
    for (let i = 2; i < 6; i++) { const q = bones[B + i], a = q.a, b = q.b, M = V.add(V.mix(a, b, 0.5), [0, 0.12, 0]); m.tube([[...a, 0.075], [...M, 0.05], [...b, 0.012]], L.scales, [0.1, 0.8, 0.3], { seg: 6, tile: 0.7, bones: [R(B + i), R(B + i), R(B + i)] }); claw(m, [b, V.add(b, V.mul(V.norm(V.sub(b, a)), 0.16))], 0.02, B + i, L.bone, horn, 4); }
    claw(m, [X(3.4, 1.0, -1.8), X(3.5, 1.15, -2.1), X(3.45, 1.05, -2.35)], 0.06, B + 1, L.bone, horn, 6);
    // membrane between fingers: sags, scallops at the hem, follows both neighbours
    const F = [bones[B + 2], bones[B + 3], bones[B + 4], bones[B + 5]], body = { a: X(0.45, 0.35, -0.7), b: X(0.4, 0.2, 1.5) }, web = (f, g, bi, bj, NU, NV, g0) => { const id = [[], []]; for (let u = 0; u <= NU; u++) for (let v = 0; v <= NV; v++) { const t = u / NU, h = v / NV * (1 - 0.2 * Math.sin(t * Math.PI)), A = V.mix(f.a, f.b, h), C = V.mix(g0 || g.a, g.b, h), p = V.add(V.mix(A, C, t), [0, -0.16 * Math.sin(t * Math.PI) * h, 0]), e = 0.02, dA = V.sub(V.mix(V.mix(f.a, f.b, h + e), V.mix(g0 || g.a, g.b, h + e), t), V.mix(A, C, t)), dB = V.sub(C, A); let n = V.norm(V.cross(dA, dB)); if (n[1] < 0) n = V.mul(n, -1); for (const k of [0, 1]) id[k].push(m.vert(p, k ? V.mul(n, -1) : n, [t * 1.5, h * V.len(V.sub(f.b, f.a)) * 0.4], [0.5 + 0.35 * h, 0.8 + 0.2 * Math.abs(Math.sin(t * 3.14)), 1], L.leather, { flag: 0, b: [bi, bj, 0], w: [1 - t, t, 0] })); } for (let u = 0; u < NU; u++) for (let v = 0; v < NV; v++) for (const k of [0, 1]) { const q = i => id[k][i], a = q(u * (NV + 1) + v), b = q((u + 1) * (NV + 1) + v), c = q((u + 1) * (NV + 1) + v + 1), d = q(u * (NV + 1) + v + 1); (s > 0) === !k ? (m.tri(a, b, c), m.tri(a, c, d)) : (m.tri(a, c, b), m.tri(a, d, c)); } };
    web(F[0], F[1], B + 2, B + 3, 5, 6); web(F[1], F[2], B + 3, B + 4, 5, 6); web(F[2], F[3], B + 4, B + 5, 5, 6); web(F[3], body, B + 5, 4, 5, 5);
  }
  for (let i = 0; i < 26; i++) { const z = -3.2 + i * 0.32; let k = 0; while (k < 9 && z > sp[k + 1][2]) k++; const t = clamp((z - sp[k][2]) / (sp[k + 1][2] - sp[k][2])), p = V.mix(sp[k], sp[k + 1], t), r = sp[k][3] + (sp[k + 1][3] - sp[k][3]) * t, y = p[1] + r * 0.93 + (k === 3 ? 0.04 : 0), h = 0.12 + r * 0.42; claw(m, [[0, y, z], [0, y + h * 0.7, z + h * 0.45], [0, y + h, z + h * 1.15]], 0.045 + r * 0.09, k, L.bone, horn, 5); }
  for (const s of [1, -1]) claw(m, [[0, 0.17, 5.1], [s * 0.42, 0.18, 5.5], [s * 0.12, 0.2, 6.3]], 0.1, 9, L.bone, horn, 5);
  sphere(m, [0, 1.0, -4.05], [0.13, 0.07, 0.45], 11, L.steel, [1, 1, 1], GLOW, 8, 5);
  return { mesh: m, bones };
}

/* ---------- first person hands, gripping. Origin is the middle of the grip, the arm runs back toward the player ---------- */
export function hand(left) {
  const s = left ? -1 : 1, X = v => [v[0] * s, v[1], v[2]], G = { layer: L.leather, tint: [0.85, 0.85, 0.85] }, K = { layer: L.cloth, tint: [0.3, 0.31, 0.36] }, P = [];
  const c = (a, b, ra, rb, o) => P.push({ a: X(a), b: X(b), ra, rb, k: 0.008, ...G, ...o });
  if (left) {                                              // palm up under the handguard, fingers curling over the far side
    P.push({ c: X([0.004, -0.034, 0.0]), r: [0.036, 0.014, 0.044], k: 0.012, ...G });
    for (let i = 0; i < 4; i++) { const z = -0.036 + i * 0.0225, l = i === 3 ? 0.85 : 1; c([-0.018, -0.036, z], [-0.04 * l, -0.012, z - 0.003], 0.0115, 0.0105); c([-0.04 * l, -0.012, z - 0.003], [-0.034 * l, 0.014 * l, z - 0.005], 0.0105, 0.009); }
    c([0.026, -0.034, 0.012], [0.041, -0.01, -0.01], 0.0135, 0.0115); c([0.041, -0.01, -0.01], [0.037, 0.014, -0.028], 0.0115, 0.0095); c([0.012, -0.036, 0.03], [0.05, -0.075, 0.105], 0.026, 0.03, { k: 0.02 });
    c([0.05, -0.075, 0.105], [0.17, -0.22, 0.36], 0.035, 0.052, { ...K, k: 0.012 }); c([0.062, -0.09, 0.13], [0.115, -0.154, 0.245], 0.042, 0.047, { k: 0.006 });
  } else {                                                 // pistol grip: three fingers wrap, index along the trigger
    P.push({ c: [0.012, -0.005, 0.034], r: [0.017, 0.04, 0.03], rot: [0.3, 0, 0], k: 0.012, ...G });
    for (let i = 0; i < 3; i++) { const y = -0.008 - i * 0.0215, z = i * 0.007; c([0.024, y, 0.016 + z], [0.025, y - 0.002, -0.022 + z], 0.0115, 0.0108); c([0.025, y - 0.002, -0.022 + z], [-0.004, y - 0.003, -0.034 + z], 0.0108, 0.01); c([-0.004, y - 0.003, -0.034 + z], [-0.022, y - 0.003, -0.018 + z], 0.01, 0.0088); }
    c([0.022, 0.018, 0.012], [0.02, 0.02, -0.03], 0.0112, 0.01); c([0.02, 0.02, -0.03], [0.006, 0.019, -0.05], 0.01, 0.0085); c([0.004, 0.02, 0.04], [-0.022, 0.024, 0.018], 0.014, 0.0115); c([-0.022, 0.024, 0.018], [-0.022, 0.022, -0.012], 0.0115, 0.0095); c([0.014, -0.012, 0.045], [0.03, -0.045, 0.1], 0.026, 0.03, { k: 0.02 });
    c([0.03, -0.045, 0.1], [0.13, -0.18, 0.36], 0.035, 0.054, { ...K, k: 0.012 }); c([0.04, -0.058, 0.125], [0.085, -0.12, 0.24], 0.042, 0.048, { k: 0.006 });
  }
  const m = sculpt(P, { cell: 0.0042, tris: 1700, pad: 0.03, uv: 'box', detail: (x, y, z) => z > 0.12 ? Math.sin(z * 190 + noise3(x * 30, y * 30, z * 30) * 4) * 0.0018 : 0, color: (p, n, q, ao) => q.tint.map(t => t * (0.35 + 0.65 * ao)) });
  const w = left ? [[0.075, -0.106, 0.16], [0.09, -0.124, 0.192]] : [[0.053, -0.074, 0.16], [0.066, -0.092, 0.192]]; m.tube(w.map((p, i) => [...X(p), 0.052 + i * 0.001]), L.cloth, [1, 1, 1], { seg: 12, flag: TEAM, tile: 0.2 }); for (let i = 0; i < 2; i++) { const a = left ? [0.105, -0.142, 0.225] : [0.076, -0.107, 0.22]; void a; }
  return m;
}
