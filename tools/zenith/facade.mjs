// The skin of the Gateway Tower, after its photographs: ribbed panels in narrow strips of blue and white, blue at the crown and white below, a dark flashing at
// every floor, six windows to a wing set back in the wall, painted concrete at the ends. The windows go into a mesh of their own: client/zenith.js draws a room behind each.
// The rooms on the ground and on the fourteenth floor keep their real openings. Every corner takes its light from the baked sheet of the wall behind it (sheet).
const HIGH = 36.2, TOP = 39.2, WING = 11.7, ROW = 2.88, FOOT = 4.2, SILL = 1.05, TALL = 1.6;
const BLUE = [.60, .98, 1.34], WHITE = [1.36, 1.40, 1.42], CONC = [1.38, 1.29, 1.29], DARK = [.20, .20, .21];
// middle and width of the windows of one storey, measured from the viewer's left
export const BAYS = p => Array.from({ length: 6 }, (_, i) => [(p ? 2.65 : 2.6) + 3.35 * i, i % 2 ? .95 : 2]);
const scale = (c, k) => c.map(v => v * k);
export function facade(mesh, win, sheet = () => null) {
  let seed = 581; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // A wall seen from outside: u runs to the viewer's right from (x, z), d stands out from it
  const wall = (x, z, nx, nz) => {
    const at = (u, y, d) => [x + u * nz + d * nx, y, z - u * nx + d * nz], lm = (u, y) => sheet(at(u, y, 0), [nx, 0, nz]);
    const quad = (P, n, uv, c, layer, o = {}) => { const s = mesh.v.length; P.forEach(([u, y, d], i) => { const k = mesh.vert(at(u, y, d), [nx * n[2] + nz * n[0], n[1], nz * n[2] - nx * n[0]], uv[i], c, layer, o), l = lm(u, y); if (o.snow) mesh.v[k].s = o.snow; if (l) mesh.v[k].l = l; }); mesh.tri(s, s + 1, s + 2); mesh.tri(s, s + 2, s + 3); };
    const face = (u, y, w, h, d, c, layer = 12, o) => { if (w > .002 && h > .002) quad([[u, y, d], [u + w, y, d], [u + w, y + h, d], [u, y + h, d]], [0, 0, 1], [[u, y], [u + w, y], [u + w, y + h], [u, y + h]].map(q => q.map(v => v / 2.4)), c, layer, o); };
    const up = (u, y, w, d0, d1, c, layer = 22, snow = 1) => quad([[u, y, d1], [u + w, y, d1], [u + w, y, d0], [u, y, d0]], [0, 1, 0], [[u, d1], [u + w, d1], [u + w, d0], [u, d0]], c, layer, { snow });
    const down = (u, y, w, d0, d1, c, layer = 22) => quad([[u, y, d0], [u + w, y, d0], [u + w, y, d1], [u, y, d1]], [0, -1, 0], [[u, d0], [u + w, d0], [u + w, d1], [u, d1]], c, layer);
    const side = (u, y, h, d0, d1, s, c, layer = 22) => quad(s > 0 ? [[u, y, d1], [u, y, d0], [u, y + h, d0], [u, y + h, d1]] : [[u, y, d0], [u, y, d1], [u, y + h, d1], [u, y + h, d0]], [s, 0, 0], s > 0 ? [[d1, y], [d0, y], [d0, y + h], [d1, y + h]] : [[d0, y], [d1, y], [d1, y + h], [d0, y + h]], c, layer);
    const bar = (u, y, w, h, d0, d1, c, layer = 22, snow = 1) => { face(u, y, w, h, d1, c, layer); up(u, y + h, w, d0, d1, c, layer, snow); down(u, y, w, d0, d1, c, layer); side(u, y, h, d0, d1, -1, c, layer); side(u + w, y, h, d0, d1, 1, c, layer); };
    const glass = (P, w, h, kind = 0) => { const s = win.v.length, a = random() * 1.98, b = Math.ceil(random() * 15) / 15; P.forEach(([u, y, d], i) => { win.vert(at(u, y, d), [nx, 0, nz], [[0, 0], [1, 0], [1, 1], [0, 1]][i], [a, w / 3, h / 3], kind, { flag: 1 }); win.v.at(-1).s = b; }); win.tri(s, s + 1, s + 2); win.tri(s, s + 2, s + 3); };
    // One storey of strips, cut round what is open. strips: how many narrow ones; ink: their colour on the ground colour
    const clad = (u0, u1, y0, y1, holes, strips, ink, ground, d) => {
      const n = Math.max(1, Math.round((u1 - u0) / .34)), on = new Set(); for (let i = 0; i < strips; i++) on.add(Math.min(n - 1, Math.max(0, Math.floor((i + .5 + (random() - .5) * .55) * n / strips))));
      const cuts = [u0, u1, ...holes.flatMap(q => [q[0] - q[1] / 2, q[0] + q[1] / 2])].filter(u => u >= u0 - 1e-6 && u <= u1 + 1e-6); let from = 0;
      for (let i = 1; i <= n; i++) if (i === n || on.has(i) !== on.has(from)) { const a = u0 + (u1 - u0) * from / n, b = u0 + (u1 - u0) * i / n, c = scale(on.has(from) ? ink : ground, .97 + random() * .06), X = [a, ...cuts.filter(u => u > a + 1e-4 && u < b - 1e-4), b].sort((p, q) => p - q); from = i;
        for (let k = 0; k + 1 < X.length; k++) { const m = (X[k] + X[k + 1]) / 2; let y = y0; for (const q of holes.filter(q => Math.abs(m - q[0]) < q[1] / 2).sort((p, q) => p[2] - q[2])) { face(X[k], y, X[k + 1] - X[k], q[2] - y, d, c); y = q[3]; } face(X[k], y, X[k + 1] - X[k], y1 - y, d, c); } }
    };
    // The lining of an opening, from the skin back to the frame
    const lining = (m, w, y0, y1, d0, d1) => { side(m - w / 2, y0, y1 - y0, d0, d1, 1, scale(DARK, 1.3)); side(m + w / 2, y0, y1 - y0, d0, d1, -1, scale(DARK, 1.3)); up(m - w / 2, y0, w, d0, d1, DARK, 22, .7); down(m - w / 2, y1, w, d0, d1, DARK); };
    const window_ = (m, w, y) => {
      const f = .065, a = m - w / 2, wide = w > 1.5, s = wide ? w * .64 : w, vent = random() < .11 && wide; lining(m, w, y, y + TALL, .06, .17);
      for (const [u, v, p, q] of [[a, y, w, f], [a, y + TALL - f, w, f], [a, y + f, f, TALL - 2 * f], [a + w - f, y + f, f, TALL - 2 * f], ...(wide ? [[a + s - f / 2, y + f, f, TALL - 2 * f]] : [])]) face(u, v, p, q, .085, DARK, 22);
      glass([[a, y, .055], [a + w, y, .055], [a + w, y + TALL, .055], [a, y + TALL, .055]], w, TALL);
      if (vent) { const u0 = a + s, u1 = a + w - f, y0 = y + f, y1 = y + TALL - f; glass([[u0, y0, .42], [u1, y0, .42], [u1, y1, .11], [u0, y1, .11]], u1 - u0, y1 - y0, 3); bar(u0, y0 - .03, u1 - u0, .045, .39, .44, DARK, 22, 0); side(u0, y0, .05, .1, .42, -1, DARK); }      // pushed open at the foot for air
    };
    return { face, bar, clad, lining, window_, up };
  };
  // How the colours thin out from the crown to the street: count of strips, their colour, the ground
  const PATTERN = [[8, WHITE, BLUE], [11, WHITE, BLUE], [14, WHITE, BLUE], [17, WHITE, BLUE], [20, WHITE, BLUE], [26, WHITE, BLUE], [24, BLUE, WHITE], [18, BLUE, WHITE], [13, BLUE, WHITE], [11, BLUE, WHITE], [13, BLUE, WHITE], [17, BLUE, WHITE], [23, BLUE, WHITE]];
  const concrete = (w, u0, u1, y0, y1, d) => { w.face(u0, y0, u1 - u0, .05, d - .015, DARK, 2); w.face(u0, y0 + .05, u1 - u0, y1 - y0 - .05, d, scale(CONC, .95 + random() * .08), 2); };
  // proud: the wing that stands forward. It has a concrete edge on both sides; the other one ends in the open slot beside the lifts
  function wing(x, z, nz, proud, sham) {
    const w = wall(x, z, 0, nz), bays = BAYS(proud), a = .9, b = proud ? 21.1 : 20.5;
    for (let r = 0; r < 12; r++) {
      const y = FOOT + (11 - r) * ROW, y1 = r ? y + ROW : TOP + 1.12, s = r ? y + .98 : HIGH - .3 + SILL;
      w.clad(a, b, y, y1, bays.map(([m, k]) => [m, k, s, s + TALL]), ...PATTERN[r], .17);
      for (const [i, [m, k]] of bays.entries()) if (r || i === sham) w.window_(m, k, s); else w.lining(m, k, s, s + TALL, 0, .17);
      w.bar(a, y - .07, b - a, .15, 0, .225, DARK); for (const [p, q] of proud ? [[0, a], [b, 22]] : [[0, a]]) concrete(w, p, q, y, y1, .19);
      if (!proud) { w.face(b, y, 22 - b, y1 - y, .012, [.09, .10, .11], 22); w.bar(b, y, 22 - b, r ? 1.28 : 4.4, 0, .11, scale(BLUE, .8), 12, .8); if (r) { w.bar(b, y + 1.5, 22 - b, .05, .06, .11, DARK, 22, 0); w.bar(b, y + ROW - .16, 22 - b, .16, 0, .13, scale(CONC, .7), 2, 0); } }
    }
    w.bar(0, TOP + 1.1, 22, .1, -.32, .27, DARK, 22, 1);
  }
  wing(22, -8.5, -1, false); wing(0, -WING, -1, true); wing(-22, 8.5, 1, false, 5); wing(0, WING, 1, true, 0);
  // The ground floor, both sides, as two bands so that doors and shop windows stay as they are
  const north = wall(22, -8.5, 0, -1), south = wall(-22, 8.5, 0, 1), N = [[21, 2.76, -.01, 2.9], ...[-4.6, 6.4, -11, -18, 12.4, 17.6].map(x => [22 - x, 2.04, .86, 3.12])], S = [[-5.2, 2.44], [6.1, 2.44], ...[-10, -14, -18, 12, 16].map(x => [x, 2.64])].map(([x, w]) => [x + 22, w, .88, 3.02]);
  for (const [w, H] of [[north, N], [south, S]]) for (const [u0, u1] of [[0, 22], [22, 44]]) { w.clad(u0, u1, .0, 3.9, H, 21, BLUE, WHITE, .05); w.bar(u0, 3.9, 22, .3, 0, .12, DARK, 22, 1); }
  // Ends of the slabs, and where the wings part
  for (const s of [-1, 1]) {
    const w = wall(s * 22, s > 0 ? WING : -WING, s, 0), long = WING + 8.5;
    for (let r = 0; r < 12; r++) { const y = FOOT + r * ROW, y1 = r < 11 ? y + ROW : TOP + 1.12;
      if (r < 11) concrete(w, 0, long, y, y1, .03);
      else if (s < 0) { concrete(w, 0, WING - .75, y, y1, .03); concrete(w, WING + .75, long, y, y1, .03); w.face(WING - .75, y, 1.5, HIGH - .3 + SILL - y, .03, CONC, 2); w.face(WING - .75, HIGH - .3 + SILL + TALL, 1.5, y1 - HIGH + .3 - SILL - TALL, .03, CONC, 2); }
      else { concrete(w, 0, long, y, 38.9, .03); w.face(0, 38.9, 15., y1 - 38.9, .03, CONC, 2); w.face(17.4, 38.9, long - 17.4, y1 - 38.9, .03, CONC, 2); }      // the swing stage reaches the gap in the parapet
    }
    const q = wall(0, s * (s > 0 ? 8.5 : 8.5), -s, 0); for (let r = 0; r < 12; r++) concrete(q, 0, 3.2, FOOT + r * ROW, r < 11 ? FOOT + (r + 1) * ROW : TOP + 1.12, .03);
  }
}
