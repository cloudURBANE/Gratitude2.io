// Pass volume to reuse bounced light from the high-resolution grid for the surface sheet.
// Builds Zenith City for the game: streets and rooms from tools/zenith (Blender's Python), then what can be seen from where, contact shade and light.
//   node tools/zenith.mjs [quick] [draft]   needs: pip install bpy, and a C compiler. quick keeps the last light, draft makes a coarse one in about a minute. Players never run this.
// Writes maps/zenith/{world.bin,light.webp,lightmap.webp} and shared/zenith-solid.js. The surfaces and the sky are tools/zenith/tex.py. WORK: a folder for what is half done
// The light on big flat surfaces is baked onto one sheet (lightmap.webp), ten spots to a metre inside; everything small takes it from a grid of the air (light.webp).
import { readFileSync, writeFileSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { Mesh } from './bake/lib.mjs';
import { facade } from './zenith/facade.mjs';
import { rays, fib } from './zenith/rays.mjs';
import { readWorld, writeWorld } from './bake/world.mjs';
const root = new URL('../', import.meta.url).pathname, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a), quick = process.argv.includes('quick'), draft = process.argv.includes('draft'), out = root + 'maps/zenith/', tmp = process.env.WORK || tmpdir() + '/zenith'; mkdirSync(tmp, { recursive: true }); mkdirSync(out, { recursive: true });
const py = (code, ...a) => execFileSync('python3', ['-I', '-c', code, ...a.map(String)], { stdio: ['ignore', 'inherit', 'inherit'] });
execFileSync('python3', [root + 'tools/zenith/make.py', tmp], { env: { ...process.env, PYTHONHASHSEED: '0' }, stdio: ['ignore', process.env.TALK ? 'inherit' : 'pipe', 'inherit'] }); log('rooms');

/* ---------- what you bump into ---------- */
writeFileSync(root + 'shared/zenith-solid.js', '// Written by tools/zenith.mjs from the walls and furniture in tools/zenith. kind, x, z, half width, half depth, bottom, top, turn\nexport const SOLID = [\n' + JSON.parse(readFileSync(tmp + '/solid.json')).map(r => '[' + r.map(v => +v.toFixed(3)).join() + '],').join('\n') + '\n];\n');
if (process.argv.includes('solid')) process.exit();      // only the walls the rules know, for a quick test
const { SHRINES, DOORS, RIDES, paths, cellPos, zoneOf, outside } = await import('../shared/zenith.js');

/* ---------- triangles ---------- */
const raw = readFileSync(tmp + '/zenith.tris'), hl = raw.readUInt32LE(0), H = JSON.parse(raw.subarray(4, 4 + hl)); let at = 4 + hl; const n = H.n, take = (T, k) => { const a = new T(raw.buffer.slice(raw.byteOffset + at, raw.byteOffset + at + n * k * 4)); at += n * k * 4; return a; };
const P = take(Float32Array, 9), N = take(Float32Array, 9), UV = take(Float32Array, 6), SN = take(Float32Array, 3), TI = take(Float32Array, 3), MA = take(Int32Array, 1), CK = take(Int32Array, 1);
// layer in the sheet, how much light it gives back, flag (1 wet and clear like ice, 3 shines by itself)
export const MAT = { concrete: [2, .24], block: [3, .3], plaster: [4, .3], wood: [5, .07], rust: [6, .06], floor: [7, .16], cloth: [8, .22], leather: [9, .04], steel: [11, .2], siding: [12, .22], bone: [13, .4], asphalt: [18, .05], snow: [19, .7], brick: [21, .1], metal: [22, .2], brownstone: [23, .1], carpet: [24, .08], tile: [25, .45], ceiling: [26, .6], sidewalk: [27, .2], gravel: [28, .12], drywall: [29, .5], terrazzo: [30, .3], sign: [31, .25], lino: [7, .2], earth: [0, .06], iron: [22, .04], ice: [19, .3, 1], glassdark: [11, .02, 1], gloss: [11, .1, 1], water: [11, .02, 1], lamp: [0, .5, 3], glow: [0, .5, 3], pane: [11, .02, 1], win: [0, .02, 1], flood: [22, .02, 3] };      // win: a window with a room drawn behind it, its frame too (flag 2), flood: steel washed by floodlights (far off only)
const chunks = H.chunks, nm = i => H.mats[MA[i]], PANE = chunks.indexOf('panes'), D0 = chunks.indexOf('door0'), FAR = ['far', 'city'].map(c => chunks.indexOf(c)), MOVES = c => c >= D0 || chunks[c] === 'car' || chunks[c] === 'stage', chunk = CK;
// a picture on the sign sheet that shines says so with its tint: above 1.3 it is lit from behind
const lit = i => MAT[nm(i)][2] === 3 || (nm(i) === 'sign' && Math.max(TI[i * 3], TI[i * 3 + 1], TI[i * 3 + 2]) > 1.3);
const alb = new Float32Array(n * 3), em = new Float32Array(n * 3), order = []; for (let i = 0; i < n; i++) { const m = nm(i), [, a] = MAT[m] || MAT.concrete, up = Math.max(0, (N[i * 9 + 1] - 0.25) * 1.6), s = Math.min(1, (SN[i * 3] + SN[i * 3 + 1] + SN[i * 3 + 2]) / 3 * up); for (let k = 0; k < 3; k++) { alb[i * 3 + k] = Math.min(.8, a * TI[i * 3 + k] ** 2) * (1 - s) + s * [0.6, 0.66, 0.74][k]; em[i * 3 + k] = lit(i) && !FAR.includes(chunk[i]) ? TI[i * 3 + k] ** 2 * (m === 'sign' ? .35 : 2.4) : 0; } }
void order;
// What takes no part in the light: the glass one sees through, and what moves (the doors, noted apart; the car and the stage)
const kept0 = []; for (let i = 0; i < n; i++) if (chunk[i] !== PANE && chunk[i] !== FAR[0] && (chunk[i] >= D0 || !MOVES(chunk[i]))) kept0.push(i);
const sub = (A, k) => { const o = new Float32Array(kept0.length * k); kept0.forEach((t, j) => { for (let e = 0; e < k; e++) o[j * k + e] = A[t * k + e]; }); return o; }, nb = kept0.length;

/* ---------- light, shade and sight ---------- */
// The grid has two parts, one above the other: the ground and what is under it, then the top of the tower. yFold: the first height of the upper part
const ST = draft ? 1 : 0.6, LOWER = Math.round((8.1 + 8.9) / ST) + 1, UPPER = Math.round((42.5 - 35.7) / ST) + 1, VOL = { x0: -31, y0: -8.9, z0: -30, step: ST, stepY: ST, nx: Math.ceil(74.4 / ST), ny: LOWER + UPPER, nz: Math.ceil(63.6 / ST), max: 5, cols: 6 }, GAP = +(35.7 - (VOL.y0 + LOWER * VOL.stepY)).toFixed(1); VOL.fold = [33, GAP, VOL.y0 + (LOWER - 1) * VOL.stepY];
const unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, SUN = unit([-0.62, 0.42, 0.66]), SUNC = [0.07, 0.1, 0.17], SKY = [0.05, 0.085, 0.16];      // the last light in the south-west, over the lake
const lamps = H.lamps.filter(l => l.k === 'fire').map(l => { const w = l.w * 1.9, R = Math.min(30, 8 + 4 * Math.sqrt(l.w)); return [l.p[0], l.p[2], -l.p[1], ...l.c.map(v => v * w), R, ...(l.d ? [...unit([l.d[0], l.d[2], -l.d[1]]), l.cone] : [0, 0, 0, -2])]; });
const seenAt = []; { const { count, walk } = paths(); for (let i = 0; i < count; i++) { const [x, z] = cellPos(i), y = walk[i]; if ((Math.floor(x) + Math.floor(z)) % (draft ? 4 : outside(x, z, y) ? 3 : 2)) continue; for (const h of [1.6, 2.9]) seenAt.push([x, y + h, z]); } for (const q of RIDES) if (!q.closed) for (let y = q.from[1] + 3; y < q.from[0]; y += 2) for (const dz of [-2, 0, 2]) seenAt.push([q.x, y + 1.6, q.z]); }
if (process.env.AREA) { const [x0, z0, x1, z1, y0, y1] = process.env.AREA.split(',').map(Number), k = seenAt.filter(([x, y, z]) => x > x0 && x < x1 && z > z0 && z < z1 && y > y0 && y < y1 + 1); seenAt.length = 0; seenAt.push(...k); }      // AREA: one place only, see make.py
const corner = new Map(), VX = [], who = new Int32Array(n * 3); for (let i = 0; i < n * 3; i++) { const p = [0, 1, 2].map(k => P[i * 3 + k]), m = [0, 1, 2].map(k => N[i * 3 + k]), k = p.map(v => Math.round(v * 60)) + '|' + m.map(v => Math.round(v * 6)); let q = corner.get(k); if (q === undefined) { corner.set(k, q = VX.length / 6); VX.push(...p, ...m); } who[i] = q; }
const nv = VX.length / 6, nw = seenAt.length, cells = VOL.nx * VOL.ny * VOL.nz, bin = tmp + '/baked', nc = chunks.length, fb = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
const scene = rays => Buffer.concat([fb(Int32Array.from([nb, lamps.length, nv, nw, VOL.nx, VOL.ny, VOL.nz, rays, nc, +process.env.SIGHT || (draft ? 700 : 5000), D0, LOWER | Math.round(GAP * 10) << 8])), fb(Float32Array.from([VOL.x0, VOL.y0, VOL.z0, VOL.step, VOL.stepY, ...SUN, ...SUNC, ...SKY])), fb(sub(P, 9)), fb(sub(alb, 3)), fb(sub(em, 3)), fb(Int32Array.from(kept0, t => chunk[t])), fb(Float32Array.from(lamps.flat())), fb(Float32Array.from(VX)), fb(Float32Array.from(seenAt.flat()))]);
if (!quick) {
  execFileSync('cc', ['-O3', ...(process.argv.includes('volume') ? ['-DVOLUME_BOUNCE'] : []), '-march=native', '-ffast-math', '-fopenmp', root + 'tools/school/light.c', '-o', tmp + '/light', '-lm'], { stdio: 'ignore' }); writeFileSync(tmp + '/scene', scene(draft ? 40 : 160));
  log('baking', nb, 'triangles', lamps.length, 'lamps', nw, 'places'); execFileSync(tmp + '/light', [tmp + '/scene', bin], { stdio: 'inherit' }); console.log(); log('air');
}
const B = readFileSync(bin), size = nv * 4 + nb + nw * nc * 16 + cells * 24; if (B.length !== size) throw new Error('The rooms have changed since the last light: run without quick'); let o = 0; const cut = (T, k) => { const w = T.BYTES_PER_ELEMENT, a = new T(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + k * w)); o += k * w; return a; }, ao = cut(Float32Array, nv), vis0 = cut(Uint8Array, nb), see = cut(Int32Array, nw * nc * 4), col = cut(Float32Array, cells * 3), dir = cut(Float32Array, cells * 3);
const vis = new Uint8Array(n).fill(1); kept0.forEach((t, j) => { vis[t] = vis0[j]; }); for (let i = 0; i < n; i++) if (FAR.includes(chunk[i])) vis[i] = 1;
// Where the eye can get to, by the cell of the table of what to draw
const TAB = { x0: -33, z0: -33, step: 3, w: 26, h: 22, y: [-4.6, -0.9, 8, 34, 39.6] }, level = y => TAB.y.filter(v => y >= v).length;
const cellsNear = (x, y, z, f) => { for (let j = Math.floor((z - 0.8 - TAB.z0) / 3); j <= Math.floor((z + 0.8 - TAB.z0) / 3); j++) for (let i = Math.floor((x - 0.8 - TAB.x0) / 3); i <= Math.floor((x + 0.8 - TAB.x0) / 3); i++) if (i >= 0 && j >= 0 && i < TAB.w && j < TAB.h) f(level(y) * TAB.w * TAB.h + j * TAB.w + i); };
// The baker looks from a few places and tries a few points of each triangle. What it misses is a hole in a wall or a room that pops into sight, so look again from
// every place a player can stand: whatever a ray from there meets first is drawn, and listed for that cell with the doors it was seen through (tools/zenith/leaks.mjs checks).
const extra = new Map(); if (!process.env.AREA) {
  const use = []; for (let i = 0; i < n; i++) if (chunk[i] !== PANE && chunk[i] !== FAR[0] && (chunk[i] >= D0 || !MOVES(chunk[i]))) use.push(i);
  // three looks from each cell: standing in the middle of it and off the middle, and from the top of a jump
  const tree = rays(P, use), R = draft ? 256 : 512, { count, walk } = paths(); let saved = 0, shut = 0; const doors = [], pass = (i, back, t) => { if (chunk[i] < D0) return true; if (!back) doors.push([t, i]); return false; };
  for (let c = 0, w = 0; c < count; c++) for (const [h, off] of [[1.6, 0], [1.6, 1], [2.9, 0]]) {
    const [cx, cz] = cellPos(c), x = cx + 0.013 + off * (w * 7 % 5 - 2) * 0.17, z = cz + 0.017 + off * (w * 3 % 5 - 2) * 0.17, y = walk[c] + h, got = new Set(); w++;
    for (let r = 0; r < R; r++) {
      const d = fib(r, R, w * 2.4); doors.length = 0; const q = tree.cast(x, y, z, d[0], d[1], d[2], 150, pass); let mask = 0;
      for (const [t, i] of doors) if (t < q.t) { const a = chunk[i] - D0; if (!vis[i]) vis[i] = 1; got.add((D0 + a) * 65536); mask |= 1 << a; }
      if (q.i < 0) continue; if (!vis[q.i]) { vis[q.i] = 1; saved++; } got.add(chunk[q.i] * 65536 + mask);
    }
    cellsNear(x, y, z, k => { let s = extra.get(k); if (!s) extra.set(k, s = new Set()); for (const g of got) s.add(g); }); shut++;
  }
  log('looked again from', shut, 'places:', saved, 'faces the baker would have thrown away');
}

// A pillow is made of pieces smaller than the gaps between those looks, so one the rays missed is a hole in it: a small face with two of its three sides against faces in sight, on the same smooth skin, is drawn too; for cloth and leather one side is enough.
{ const id = new Map(), at = i => { const k = [0, 1, 2].map(q => Math.round(P[i * 3 + q] * 1000)).join() + '|' + [0, 1, 2].map(q => Math.round(N[i * 3 + q] * 8)).join(); let v = id.get(k); if (v === undefined) id.set(k, v = id.size); return v; }, small = [], edges = [];
  for (let i = 0; i < n; i++) { if (chunk[i] >= D0 || FAR.includes(chunk[i])) continue; const q = i * 9, u = [0, 1, 2].map(k => P[q + 3 + k] - P[q + k]), v = [0, 1, 2].map(k => P[q + 6 + k] - P[q + k]); if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2 > 0.03) continue;
    const p = [0, 1, 2].map(k => at(i * 3 + k)); small.push(i); edges.push([0, 1, 2].map(k => { const a = p[k], b = p[(k + 1) % 3]; return (a < b ? a * 4294967 + b : b * 4294967 + a); })); }
  let filled = 0; for (let ring = 0; ring < 4; ring++) { const lit = new Set(); small.forEach((i, k) => { if (vis[i]) for (const e of edges[k]) lit.add(e); }); small.forEach((i, k) => { if (!vis[i] && edges[k].filter(e => lit.has(e)).length > (['cloth', 'leather', 'drywall'].includes(nm(i)) ? 0 : 1)) { vis[i] = 1; filled++; } }); } log('holes filled in small round things:', filled); }

/* ---------- the sheet of light ---------- */
// Flat pieces become charts: triangles in one plane that share edges. Bevels and other slivers borrow the light of the flat piece they touch.
const SIDE = +process.env.SHEET || (draft ? 1024 : 2048), lm = new Float32Array(n * 6).fill(-1); let charts = []; {
  const base = [], id = new Map(), pid = new Int32Array(n * 3); for (let i = 0; i < n * 3; i++) { const k = Math.round(P[i * 3] * 200) + ',' + Math.round(P[i * 3 + 1] * 200) + ',' + Math.round(P[i * 3 + 2] * 200); let q = id.get(k); if (q === undefined) id.set(k, q = id.size); pid[i] = q; }
  const up = new Int32Array(n).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, FN = new Float32Array(n * 3), area = new Float32Array(n), use = new Uint8Array(n), edge = new Map();
  // The broad face of a cushion, a sheet or a curtain is one swell of cloth: a flat chart in its middle would show as a patch
  const bent = i => ['cloth', 'leather', 'drywall'].includes(nm(i)) && [0, 3, 6].some(q => FN[i * 3] * N[i * 9 + q] + FN[i * 3 + 1] * N[i * 9 + q + 1] + FN[i * 3 + 2] * N[i * 9 + q + 2] < .9998);
  for (let i = 0; i < n; i++) { const a = i * 9, u = [0, 1, 2].map(k => P[a + 3 + k] - P[a + k]), v = [0, 1, 2].map(k => P[a + 6 + k] - P[a + k]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c); area[i] = l / 2; for (let k = 0; k < 3; k++) FN[a / 3 + k] = c[k] / (l || 1); use[i] = +(vis[i] && !bent(i) && !lit(i) && nm(i) !== 'gloss' && !MOVES(chunk[i]) && chunk[i] !== PANE && chunk[i] !== FAR[0] && nm(i) !== 'win' && (nm(i) !== 'snow' || Math.abs(c[1]) > l * .9995) && l > 1e-6 && [0, 1, 2].every(e => N[a + e * 3] * c[0] + N[a + e * 3 + 1] * c[1] + N[a + e * 3 + 2] * c[2] > l * 0.985)); }      // what is rounded takes its light from the air
  const key = i => [0, 1, 2].map(k => Math.round(FN[i * 3 + k] * 50)).join() + '|' + Math.round((FN[i * 3] * P[i * 9] + FN[i * 3 + 1] * P[i * 9 + 1] + FN[i * 3 + 2] * P[i * 9 + 2]) * 50);
  for (let i = 0; i < n; i++) if (use[i]) { const k = key(i); for (let e = 0; e < 3; e++) { const a = pid[i * 3 + e], b = pid[i * 3 + (e + 1) % 3], q = (a < b ? a + '_' + b : b + '_' + a) + k, w = edge.get(q); if (w === undefined) edge.set(q, i); else up[find(i)] = find(w); } }
  const groups = new Map(); for (let i = 0; i < n; i++) if (use[i]) { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(i); }
  const mk = scale => { const L = []; for (const T of groups.values()) {
    const S = T.reduce((s, i) => s + area[i], 0); const sg = nm(T[0]) === 'sign'; if (S < (chunk[T[0]] === FAR[1] ? sg ? 0.4 : 5 : 0.05)) continue; const i0 = T[0], F = [FN[i0 * 3], FN[i0 * 3 + 1], FN[i0 * 3 + 2]], flat = Math.abs(F[1]) > 0.9, hl = Math.hypot(F[0], F[2]) || 1, U = flat ? [F[1] / Math.hypot(F[0], F[1]), -F[0] / Math.hypot(F[0], F[1]), 0] : [F[2] / hl, 0, -F[0] / hl], W = [F[1] * U[2] - F[2] * U[1], F[2] * U[0] - F[0] * U[2], F[0] * U[1] - F[1] * U[0]];
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const i of T) for (let e = 0; e < 3; e++) { const p = i * 9 + e * 3, a = P[p] * U[0] + P[p + 1] * U[1] + P[p + 2] * U[2], b = P[p] * W[0] + P[p + 1] * W[1] + P[p + 2] * W[2]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const m = [P[i0 * 9], P[i0 * 9 + 1], P[i0 * 9 + 2]], z = zoneOf(m[0], m[2], m[1]), c = chunks[chunk[i0]], tower = c === 'tower', high = tower && m[1] > 7 && m[1] < 35, r = (c === 'city' ? sg ? 5 : 1.6 : tower ? high ? 3.2 : 5 : c === 'street' || c === 'ave' || c === 'lot' ? 10 : c === 'z10' ? 5.5 : c === 'z6' || c === 'z9' ? 8 : 10) * scale; void z;
    L.push({ T, F, U, W, a0, b0, r, w: Math.max(2, Math.ceil((a1 - a0) * r) + 1) + 2, h: Math.max(2, Math.ceil((b1 - b0) * r) + 1) + 2 }); } return L; };
  // Skyline packing: each chart goes as low as it can. If the sheet is full, everything is drawn a little coarser
  let L, scale = 1; for (;; scale *= 0.94) { L = mk(scale * SIDE / 2048).sort((p, q) => q.h - p.h || q.w - p.w); let ok = true, sky = [[0, 0, SIDE]]; for (const c of L) { let best = null; for (let s = 0; s < sky.length; s++) { let x = sky[s][0], y = 0, w = c.w, k = s; if (x + c.w > SIDE) break; while (w > 0) { y = Math.max(y, sky[k][1]); w -= sky[k][2]; k++; } if (y + c.h <= SIDE && (!best || y < best[1])) best = [x, y]; } if (!best) { ok = false; break; } [c.x, c.y] = best; const nx = c.x + c.w, S = []; for (const [x, y, w] of sky) { if (x + w <= c.x || x >= nx) S.push([x, y, w]); else { if (x < c.x) S.push([x, y, c.x - x]); if (x + w > nx) S.push([nx, y, x + w - nx]); } } S.push([c.x, c.y + c.h, c.w]); S.sort((p, q) => p[0] - q[0]); sky = S.reduce((o, s) => { const l = o.at(-1); if (l && l[1] === s[1]) l[2] += s[2]; else o.push(s); return o; }, []); } if (ok) break; }
  charts = L; const own = new Map(); L.forEach((c, j) => { for (const i of c.T) for (let e = 0; e < 3; e++) { const p = i * 9 + e * 3, u = ((P[p] * c.U[0] + P[p + 1] * c.U[1] + P[p + 2] * c.U[2]) - c.a0) * c.r + 1.5, v = ((P[p] * c.W[0] + P[p + 1] * c.W[1] + P[p + 2] * c.W[2]) - c.b0) * c.r + 1.5; lm[i * 6 + e * 2] = (c.x + u) / SIDE; lm[i * 6 + e * 2 + 1] = (c.y + v) / SIDE; const q = pid[i * 3 + e]; (own.get(q) || own.set(q, new Set()).get(q)).add(j); } });
  let lent = 0; for (let i = 0; i < n; i++) if (use[i] && lm[i * 6] < 0) { const near = new Map(); for (let e = 0; e < 3; e++) for (const j of own.get(pid[i * 3 + e]) || []) near.set(j, (near.get(j) || 0) + 1); let best = -1, bs = 0; for (const [j, k] of near) { const c = L[j], d = c.F[0] * FN[i * 3] + c.F[1] * FN[i * 3 + 1] + c.F[2] * FN[i * 3 + 2], s = k + d; if (d > 0.2 && s > bs) { bs = s; best = j; } } if (best < 0) continue; lent++; const c = L[best]; for (let e = 0; e < 3; e++) { const p = i * 9 + e * 3, u = Math.min(c.w - 1.5, Math.max(1.5, ((P[p] * c.U[0] + P[p + 1] * c.U[1] + P[p + 2] * c.U[2]) - c.a0) * c.r + 1.5)), v = Math.min(c.h - 1.5, Math.max(1.5, ((P[p] * c.W[0] + P[p + 1] * c.W[1] + P[p + 2] * c.W[2]) - c.b0) * c.r + 1.5)); lm[i * 6 + e * 2] = (c.x + u) / SIDE; lm[i * 6 + e * 2 + 1] = (c.y + v) / SIDE; } }
  // Every spot of a chart: where it is in the world. A spot just past the edge takes the nearest place on the chart.
  if (!quick) {
    const spot = new Float32Array(SIDE * SIDE * 6), far = new Float32Array(SIDE * SIDE).fill(1e9); let count = 0;
    for (const c of L) for (const i of c.T) {
      const q = [0, 1, 2].map(e => [(lm[i * 6 + e * 2]) * SIDE, lm[i * 6 + e * 2 + 1] * SIDE]), x0 = Math.max(c.x, Math.floor(Math.min(...q.map(v => v[0])) - 1.2)), x1 = Math.min(c.x + c.w - 1, Math.ceil(Math.max(...q.map(v => v[0])) + 1.2)), y0 = Math.max(c.y, Math.floor(Math.min(...q.map(v => v[1])) - 1.2)), y1 = Math.min(c.y + c.h - 1, Math.ceil(Math.max(...q.map(v => v[1])) + 1.2)), det = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(det) < 1e-9) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const k = y * SIDE + x; if (far[k] === 0) continue; const px = x + 0.5, py = y + 0.5; let b1 = ((px - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (py - q[0][1])) / det, b2 = ((q[1][0] - q[0][0]) * (py - q[0][1]) - (px - q[0][0]) * (q[1][1] - q[0][1])) / det, d = 0, tx = px, ty = py;
        if (b1 < 0 || b2 < 0 || b1 + b2 > 1) { d = 1e9; for (let e = 0; e < 3; e++) { const a = q[e], b = q[(e + 1) % 3], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.min(1, Math.max(0, ((px - a[0]) * ex + (py - a[1]) * ey) / (ex * ex + ey * ey || 1))), sx = a[0] + ex * t, sy = a[1] + ey * t, dd = Math.hypot(px - sx, py - sy); if (dd < d) { d = dd; tx = sx; ty = sy; } } if (d > 1.6 || d >= far[k]) continue; }
        if (far[k] === 1e9) count++; far[k] = d; const a = c.a0 + (tx - c.x - 1.5) / c.r, b = c.b0 + (ty - c.y - 1.5) / c.r, h = c.F[0] * P[i * 9] + c.F[1] * P[i * 9 + 1] + c.F[2] * P[i * 9 + 2]; for (let m = 0; m < 3; m++) { spot[k * 6 + m] = c.U[m] * a + c.W[m] * b + c.F[m] * h; spot[k * 6 + 3 + m] = c.F[m]; }
      }
    }
    log('room on the sheet', Object.entries(L.reduce((o, c) => { const k = chunks[chunk[c.T[0]]]; o[k] = (o[k] || 0) + c.w * c.h / SIDE / SIDE * 100; return o; }, {})).sort((p, q) => q[1] - p[1]).map(([k, v]) => k + ' ' + v.toFixed(1) + '%').join(', ')); log('sheet', L.length, 'charts,', lent, 'slivers,', (scale * 10).toFixed(1), 'spots a metre,', count, 'spots'); writeFileSync(tmp + '/scene2', scene(draft ? 24 : 96)); writeFileSync(tmp + '/spots', fb(spot)); execFileSync(tmp + '/light', [tmp + '/scene2', bin, tmp + '/spots'], { stdio: 'inherit' }); console.log(); log('sheet lit');
    // Spots inside something, and those between the charts, take the light of their neighbours; then a light smoothing that keeps edges
    py(`import sys,numpy as np
from PIL import Image
S=int(sys.argv[2]); a=np.fromfile(sys.argv[1],'<f4').reshape(-1)[:S*S*4].reshape(S,S,4); c=np.clip(a[...,:3],0,None); ok=a[...,3]>0; c[~ok]=0
def sh(v,y,x): return np.roll(np.roll(v,y,0),x,1)
D=[(0,1),(1,0),(0,-1),(-1,0),(1,1),(1,-1),(-1,1),(-1,-1)]
for _ in range(6):
    s=np.zeros_like(c); w=np.zeros((S,S,1),np.float32)
    for d in D: k=sh(ok,*d)[...,None]; s+=sh(c,*d)*k; w+=k
    new=(~ok)&(w[...,0]>0); c[new]=(s/np.maximum(w,1))[new]; ok=ok|new
r=np.sqrt(c); y=r.mean(2,keepdims=True); s=r.copy(); w=np.ones((S,S,1),np.float32)
for d in D: q=sh(r,*d); k=np.exp(-((sh(y,*d)-y)/(.035+.12*y))**2)*(.7 if abs(d[0])+abs(d[1])==1 else .45); s+=q*k; w+=k
r=s/w; r=np.clip(r/np.sqrt(5.),0,1)**(2/3)      # the cube root: fine steps where it is dark. Kept without loss: ordinary WebP halves and blocks the colour, which left pink and green clouds on every wall and let one room's light bleed into the next
Image.fromarray((r*255+np.random.default_rng(3).random((S,S,1))).clip(0,255).astype(np.uint8)).save(sys.argv[3],lossless=True,quality=80,method=6)`, tmp + '/spots', SIDE, out + 'lightmap.webp'); log('lightmap.webp', statSync(out + 'lightmap.webp').size >> 10, 'KB');
  }
}
if (!existsSync(out + 'lightmap.webp')) throw new Error('No sheet of light yet: run without quick');

// The grid of the air as a picture: see tools/school.mjs, which does the same
{ const V = VOL, rows = Math.ceil(V.ny / V.cols), W = V.nx * V.cols, HH = V.nz * rows, img = Buffer.alloc(W * HH * 6), at3 = (i, j, k) => i + V.nx * (j + V.nz * k), Y = q => col[q] * 0.3 + col[q + 1] * 0.59 + col[q + 2] * 0.11, clip = v => Math.min(255, Math.max(0, Math.round(v)));
  for (let k = 0; k < V.ny; k++) for (let j = 0; j < V.nz; j++) for (let i = 0; i < V.nx; i++) { const q = at3(i, j, k) * 3, y0 = Y(q), s = [0, 0, 0]; for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, z = j + b, y = k + c; if (x < 0 || z < 0 || y < 0 || x >= V.nx || z >= V.nz || y >= V.ny || (y < LOWER) !== (k < LOWER)) continue; const p = at3(x, z, y) * 3, l = Y(p), w = 1 / (1 + 6 * Math.abs(l - y0) / (l + y0 + 1e-4)); for (let m = 0; m < 3; m++) s[m] += col[p + m] * w; } const t = s[0] + s[1] + s[2] + 1e-6, x = (k % V.cols) * V.nx + i, r = (k / V.cols | 0) * V.nz + j, put = (n, v) => { img[(r + HH * n) * W + x] = clip(v); }; put(0, Math.sqrt(y0 / V.max) * 255); put(1, s[0] / t * 255); put(2, s[2] / t * 255); for (let m = 0; m < 3; m++) put(3 + m, dir[q + m] * 127.5 + 127.5); }
  writeFileSync(tmp + '/l.raw', img); py('import sys;from PIL import Image;Image.frombytes("L",(int(sys.argv[2]),int(sys.argv[3])),open(sys.argv[1],"rb").read()).convert("RGB").save(sys.argv[4],quality=90,method=6)', tmp + '/l.raw', W, HH * 6, out + 'light.webp'); log('light.webp', statSync(out + 'light.webp').size >> 10, 'KB'); }

/* ---------- what each spot can see ---------- */
// A cell of the table lists the pieces to draw there. A piece seen only through shut doors names the doors that must be open.
const table = {}, ALWAYS = ['far', 'city', 'car', 'stage', 'panes'].map(c => chunks.indexOf(c));
{ const by = new Map(); seenAt.forEach(([x, y, z], w) => cellsNear(x, y, z, k => (by.get(k) || by.set(k, []).get(k)).push(w))); for (const k of extra.keys()) if (!by.has(k)) by.set(k, []);
  for (const [k, list] of by) { const need = Array.from({ length: nc }, () => new Set()); for (const w of list) for (let c = 0; c < nc; c++) for (let e = 0; e < 4; e++) { const m = see[(w * nc + c) * 4 + e]; if (m >= 0) need[c].add(m); } for (const g of extra.get(k) || []) need[g >>> 16].add(g & 65535); for (const c of ALWAYS) if (c >= 0) need[c].add(0);
    table[k] = need.flatMap((s, c) => { const a = [...s].filter(m => ![...s].some(q => q !== m && (q & m) === q)); return a.length ? [[c, ...(a.includes(0) ? [] : a.sort((p, q) => p - q).slice(0, 6))]] : []; }); } }
log('places', Object.keys(table).length, 'mean pieces', (Object.values(table).reduce((s, t) => s + t.filter(q => q.length === 1).length, 0) / Object.keys(table).length).toFixed(1));

/* ---------- pack ---------- */
for (const i of H.proxies) vis[i] = 0;
const w = Object.fromEntries(chunks.map(c => [c, new Mesh()])); let kept = 0; for (let i = 0; i < n; i++) {
  if (!vis[i] && chunk[i] < D0) continue;
  // The apartment snow drift blocks exterior light during baking only.
  if (chunks[chunk[i]] === 'z9' && nm(i) === 'snow') continue;
  kept++; const mt = nm(i), [layer, , fl = 0] = MAT[mt], flag = lit(i) ? 3 : mt === 'win' ? 2 : fl, m = mt === 'win' ? w.win ||= new Mesh() : w[chunks[chunk[i]]], TT = [0, 1, 2].map(k => TI[i * 3 + k] * (mt === 'glassdark' ? [0.16, 0.19, 0.24][k] : mt === 'ice' ? [0.34, 0.42, 0.5][k] : mt === 'water' ? .2 : 1));
  m.t.push(...[0, 1, 2].map(k => { const a = i * 9 + k * 3, b = m.vert([P[a], P[a + 1], P[a + 2]], [N[a], N[a + 1], N[a + 2]], [UV[i * 6 + k * 2], UV[i * 6 + k * 2 + 1] * (mt === 'siding' && chunks[chunk[i]] === 'z10' ? 2 : 1)], TT, layer, { flag, ao: flag === 3 ? 1 : 0.1 + 0.9 * ao[who[i * 3 + k]] }); m.v[b].s = mt === 'snow' ? 1 : Math.min(1, SN[i * 3 + k]); if (mt === 'win') { m.v[b].layer = Math.round(TI[i * 3]); m.v[b].tint = [SN[i * 3] * 97 % 1.98, TT[1], TT[2]]; m.v[b].ao = 1; } if (lm[i * 6] >= 0) m.v[b].l = [lm[i * 6 + k * 2], lm[i * 6 + k * 2 + 1]]; return b; }));
}
// The skin of the tower lies a hand's width before its walls and takes the light that falls on them
{ const walls = charts.filter(c => chunks[chunk[c.T[0]]] === 'tower' && Math.abs(c.F[1]) < .1 && (c.w - 3) * (c.h - 3) / c.r / c.r > 1.5).map(c => { const i = c.T[0] * 9; return { ...c, D: c.F[0] * P[i] + c.F[1] * P[i + 1] + c.F[2] * P[i + 2] }; });
  const sheet = (p, q) => { let best = null, bd = 1; for (const c of walls) { if (c.F[0] * q[0] + c.F[2] * q[2] < .98) continue; const d = Math.abs(c.F[0] * p[0] + c.F[1] * p[1] + c.F[2] * p[2] - c.D); if (d > .4) continue; const u = (p[0] * c.U[0] + p[1] * c.U[1] + p[2] * c.U[2] - c.a0) * c.r + 1.5, v = (p[0] * c.W[0] + p[1] * c.W[1] + p[2] * c.W[2] - c.b0) * c.r + 1.5, U = Math.min(c.w - 1.5, Math.max(1.5, u)), Q = Math.min(c.h - 1.5, Math.max(1.5, v)), out = d + Math.hypot(u - U, v - Q) / c.r * 2; if (out < bd) { bd = out; best = [(c.x + U) / SIDE, (c.y + Q) / SIDE]; } } return best; };
  w.win ||= new Mesh(); facade(w.tower, w.win, sheet); }
for (const m of Object.values(w)) if (m.v.some(v => v.l)) for (const v of m.v) v.l ||= [0, 0];
// Supply lockers at the four existing upgrade stations.
for (const s of SHRINES) {
  const z = zoneOf(s.x,s.z,s.f), target = w[z===7?'street':'z'+z];
  const q=new Mesh(), turn=s.rot||0;
  const part=(x,y,d,a,b,c,layer,tint)=>q.box(a,b,c,layer,tint,
    [s.x+x*Math.cos(turn)+d*Math.sin(turn),s.f+y,s.z+d*Math.cos(turn)-x*Math.sin(turn)],
    [0,turn,0],{tile:.65,bevel:Math.min(.012,c/4)});
  part(0,.72,0,.73,1.44,.54,22,[.45,.49,.46]);
  part(0,.74,.27,.65,1.27,.048,6,[.52,.56,.49]);
  part(.24,.76,.317,.042,.24,.054,11,[.78,.76,.69]);
  part(0,1.22,.299,.47,.14,.016,4,[1,.95,.79]);
  for(let i=0;i<5;i++) part(0,.26+i*.048,.297,.48,.023,.032,22,[.22,.23,.24]);
  for (const index of q.t) target.t.push(target.v.push({...q.v[index],l:[0,0]})-1);
}
log('kept', kept, 'of', n, 'triangles');
for (const [k, m] of Object.entries(w)) {
  if (!m.t.length) delete w[k];
  else if (!/door|pane|car|stage|win/.test(k)) {
    // Bound the mobile target for furnished rooms. The Bowery has the densest trim; the flats on the 14th floor are the most furnished. The community room and the salon are full of thin chairs, which tear into triangles below this.
    const room = /^z[0-9]$/.test(k);
    m.lod = Math.min({ z9: 28000, z1: 15000, z2: 14000 }[k] || (room ? 8500 : Infinity), Math.round(m.tris * (k === 'far' ? 0.6 : 0.4)));
    m.slip = k === 'z6' ? 0.022 : k === 'z9' ? 0.005 : room ? 0.012 : k === 'far' ? 0.0003 : k === 'city' ? 0.002 : 0.004;      // a share of the piece's size: the far city is three kilometres wide, and the Lift Bridge must keep its struts
    if (/^(far|city|street|ave|lot)$/.test(k)) m.whole = (layer, flag) => layer === 31 || flag === 3 || (k === 'city' && layer === 29);      // signs, lit letters and the painted ring on Lake Hall keep their shape on the weakest phone too
    if (room) m.whole = (layer, flag, r, g) => layer === 29 && (r < 54 && r > 2 * g || k === 'z9' && r === 116 && g === 112);      // so do the pools, trails and handprints: a pool thinned out is a red triangle, a sofa under its dust sheet (floor14.py: dressed) a boulder
  } else m.slip = 0.0001;
}
// Double doors are two leaves, each about its own hinge; what rolls up is one piece about its middle
DOORS.forEach((d, i) => { const m = w['door' + i]; if (!m) return; delete w['door' + i]; const ax = d.axis === 'x' ? 0 : 2; for (const [k, s] of [['a', -1], ['b', 1]]) { const q = new Mesh(), h = [d.x + (ax ? 0 : s * d.w), d.f, d.z + (ax ? s * d.w : 0)]; for (let t = 0; t < m.t.length; t += 3) { const v = [0, 1, 2].map(e => m.v[m.t[t + e]]), c = (v[0].p[ax] + v[1].p[ax] + v[2].p[ax]) / 3 - (ax ? d.z : d.x); if (Math.sign(c || 1) !== s) continue; q.t.push(...v.map(o => { q.v.push({ ...o, l: undefined, p: o.p.map((e, j) => e - h[j]) }); return q.v.length - 1; })); } if (!q.t.length) continue; q.slip = 0.0001; w['door' + i + k] = q; } });
for (const [k, q] of [['car', RIDES[0]], ['stage', RIDES[1]]]) if (w[k]) for (const v of w[k].v) v.p = [v.p[0] - q.x, v.p[1] - q.from[0], v.p[2] - q.z];      // about the middle of their floor
for (const k of Object.keys(w)) { w['s_' + k] = w[k]; delete w[k]; }
const OLD = ['bunker', 'bunker2', 'court', 'court2', 'canyon', 'canyon2', 'cliff', 'cliff2', 'cliff3', 'cliff4', 'edge', 'ground', 'cloth', 'door', 'rotor', 'tuft', 'pebble'], base = readWorld(root + 'assets/world.bin'), { mesh, vol, sun, sunc, at: a0, ...keep } = base.meta; void mesh; void vol; void sun; void sunc; void a0;
// Load the character builders only after visibility and collisions are complete.
const { cast } = await import('./zenith/cast.mjs');
await cast(w, keep.rigs);
const r2 = v => +v.toFixed(2), meta = { ...keep, vol: VOL, sun: SUN, sunc: SUNC, skyRot: +process.env.SKYROT || 0, lamps: H.lamps.filter(l => l.k === 'halo').map(l => ({ p: [l.p[0], l.p[2], -l.p[1]].map(r2), c: l.c.map(r2), i: l.w })), stars: H.lamps.filter(l => l.k === 'star').flatMap(l => [l.p[0], l.p[2], -l.p[1], ...l.c, l.w].map((v, i) => +v.toFixed(i < 3 ? 1 : 2))), chunks: chunks.slice(0, D0), fires: H.lamps.filter(l => l.k === 'blaze').map(l => [l.p[0], l.p[2], -l.p[1], l.w, l.h, l.c].map(r2)), see: { ...TAB, at: table } }, kb = writeWorld(out + 'world.bin', meta, w, base, OLD); log('world.bin', kb, 'KB brotli');
for (const k of Object.keys(w)) { const h = meta.mesh[k]; console.log(' ', k, h.n, 'verts', h.i / 3, 'tris', h.f / 3 || '', 'far', (['P', 'N', 'U', 'C', 'I', 'L'].reduce((s, q) => s + (h[q]?.[1] || 0), 0) / 1024).toFixed(0), 'KB'); }
