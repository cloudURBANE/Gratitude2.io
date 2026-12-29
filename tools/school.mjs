// Builds the mountain school for the game: walls and rooms from tools/school (Blender's Python), then what can be seen from where, contact shade and light.
//   node tools/school.mjs [quick]        needs: pip install bpy, and a C compiler. quick keeps the last light. Players never run this.
// Writes maps/frostbell/{world.bin,light.webp,sky.webp} and shared/school-solid.js. The surfaces are tools/school/tex.py.
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { Mesh } from './bake/lib.mjs';
import { altar } from './bake/scene.mjs';
import { readWorld, writeWorld } from './bake/world.mjs';
const root = new URL('../', import.meta.url).pathname, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a), quick = process.argv.includes('quick'), out = root + 'maps/frostbell/', tmp = process.env.WORK || tmpdir() + '/school'; mkdirSync(tmp, { recursive: true });
const py = (code, ...a) => execFileSync('python3', ['-I', '-c', code, ...a.map(String)], { stdio: ['ignore', 'inherit', 'inherit'] });
execFileSync('python3', [root + 'tools/school/make.py', tmp], { env: { ...process.env, PYTHONHASHSEED: '0' }, stdio: ['ignore', 'pipe', 'inherit'] }); log('rooms');

/* ---------- what you bump into ---------- */
writeFileSync(root + 'shared/school-solid.js', '// Written by tools/school.mjs from the walls and furniture in tools/school. kind, x, z, half width, half depth, bottom, top, turn\nexport const SOLID = [\n' + JSON.parse(readFileSync(tmp + '/solid.json')).map(r => '[' + r.map(v => +v.toFixed(3)).join() + '],').join('\n') + '\n];\n');
if (process.argv.includes('solid')) process.exit();      // only the walls the rules know, for a quick test
const { SHRINES, DOORS, paths, cellPos, zoneOf, YARD } = await import('../shared/school.js');

/* ---------- triangles ---------- */
const raw = readFileSync(tmp + '/school.tris'), hl = raw.readUInt32LE(0), H = JSON.parse(raw.subarray(4, 4 + hl)); let at = 4 + hl; const n = H.n, take = (T, k) => { const a = new T(raw.buffer.slice(raw.byteOffset + at, raw.byteOffset + at + n * k * 4)); at += n * k * 4; return a; };
const P = take(Float32Array, 9), N = take(Float32Array, 9), UV = take(Float32Array, 6), SN = take(Float32Array, 3), TI = take(Float32Array, 3), MA = take(Int32Array, 1), CK = take(Int32Array, 1);
// layer in the sheet, how much light it gives back, flag (1 wet and clear like ice, 3 shines by itself), and what it shines
const MAT = { ashlar: [3, .22], trim: [12, .27], cobble: [18, .11], snow: [19, .7], slate: [21, .05], iron: [22, .05], copper: [23, .04], rock: [2, .12], floor: [7, .14], wood: [5, .055], rust: [6, .06], plaster: [4, .17], earth: [0, .06], cloth: [8, .22], leather: [9, .04], bone: [13, .4], steel: [11, .2], ice: [19, .3, 1], glassdark: [11, .02, 1], lamp: [0, .5, 3], glass: [1, .1, 3], moon: [2, .1, 3] };
const GLOW = { glass: [1.5, 0.78, 0.3], moon: [0.95, 1.4, 2.25] }, LAMPLIGHT = [1.9, 1.02, 0.42];
const chunks = [...H.chunks.slice(0, 14), 'glass', ...H.chunks.slice(14)], GL = 14, D0 = 15, chunk = CK.map((c, i) => { const m = H.mats[MA[i]]; return c >= 14 ? c + 1 : m === 'glass' || m === 'moon' ? GL : c; });
const alb = new Float32Array(n * 3), em = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const m = H.mats[MA[i]], [, a] = MAT[m], up = Math.max(0, (N[i * 9 + 1] - 0.25) * 1.6), s = Math.min(1, (SN[i * 3] + SN[i * 3 + 1] + SN[i * 3 + 2]) / 3 * up); for (let k = 0; k < 3; k++) { alb[i * 3 + k] = (a * TI[i * 3 + k] ** 2 * [1.08, 1, 0.92][k]) * (1 - s) + s * [0.6, 0.66, 0.74][k]; em[i * 3 + k] = GLOW[m]?.[k] || 0; } if (chunk[i] >= D0) em.set([0, 0, 0], i * 3); }

/* ---------- light, shade and sight ---------- */
const VOL = { x0: -34, y0: -4.8, z0: -31, step: 0.5, stepY: 0.49, nx: 137, ny: 36, nz: 101, max: 5, cols: 6 }, unit = v => { const l = Math.hypot(...v); return v.map(q => q / l); }, SUN = unit([-0.5, 0.695, 0.52]), SUNC = [0.62, 0.82, 1.2], SKY = [0.085, 0.12, 0.195];
const lamps = H.lamps.filter(l => l.k !== 'moon' && l.k !== 'win' && l.k !== 'blaze').map(l => { const p = [l.p[0], l.p[2], -l.p[1]]; if (l.k === 'flood') { const d = unit([l.t[0] - l.p[0], l.t[2] - l.p[2], -(l.t[1] - l.p[1])]); return [...p.map((v, k) => v + d[k] * 0.6), 13, 10.5, 7.5, 30, ...d, 0.62]; } const c = l.c || [1, 0.6, 0.27], w = (l.w || 1) * 1.9; return [...p, ...c.map(v => v * w), 13, 0, 0, 0, -2]; });
const seenAt = []; { const { count, walk } = paths(); for (let i = 0; i < count; i++) { const [x, z] = cellPos(i), y = walk[i]; if ((Math.floor(x) + Math.floor(z)) % 2) continue; for (const h of zoneOf(x, z, y) === YARD ? [1.6, 4.5, 8] : [1.6, 2.9]) seenAt.push([x, y + h, z]); } }
const corner = new Map(), VX = [], who = new Int32Array(n * 3); for (let i = 0; i < n * 3; i++) { const p = [0, 1, 2].map(k => P[i * 3 + k]), m = [0, 1, 2].map(k => N[i * 3 + k]), k = p.map(v => Math.round(v * 60)) + '|' + m.map(v => Math.round(v * 6)); let q = corner.get(k); if (q === undefined) { corner.set(k, q = VX.length / 6); VX.push(...p, ...m); } who[i] = q; }
const nv = VX.length / 6, nw = seenAt.length, cells = VOL.nx * VOL.ny * VOL.nz, bin = tmp + '/baked', nc = chunks.length;
if (!quick) {
  const f = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength); execFileSync('cc', ['-O3', '-march=native', '-ffast-math', '-fopenmp', root + 'tools/school/light.c', '-o', tmp + '/light', '-lm'], { stdio: 'ignore' });
  writeFileSync(tmp + '/scene', Buffer.concat([f(Int32Array.from([n, lamps.length, nv, nw, VOL.nx, VOL.ny, VOL.nz, +process.env.RAYS || 160, nc, +process.env.SIGHT || 6000, D0, 0])), f(Float32Array.from([VOL.x0, VOL.y0, VOL.z0, VOL.step, VOL.stepY, ...SUN, ...SUNC, ...SKY])), f(P), f(alb), f(em), f(chunk), f(Float32Array.from(lamps.flat())), f(Float32Array.from(VX)), f(Float32Array.from(seenAt.flat()))]));
  log('baking', n, 'triangles', lamps.length, 'lamps', nw, 'places'); execFileSync(tmp + '/light', [tmp + '/scene', bin], { stdio: 'inherit' }); console.log(); log('light');
}
const B = readFileSync(bin), size = nv * 4 + n + nw * nc * 16 + cells * 24; if (B.length !== size) throw new Error('The rooms have changed since the last light: run without quick'); let o = 0; const cut = (T, k) => { const w = T.BYTES_PER_ELEMENT, a = new T(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + k * w)); o += k * w; return a; }, ao = cut(Float32Array, nv), vis = cut(Uint8Array, n), see = cut(Int32Array, nw * nc * 4), col = cut(Float32Array, cells * 3), dir = cut(Float32Array, cells * 3);

// The grid as a picture: slices side by side, six to a row, in six grey sheets, one above the other: how bright (its root), how red, how blue, and where the light comes from.
// Grey, because a colour picture is stored with blurred, coarse colour, which shows on a wall as pink and green stains. The colour itself is evened out a little first.
{ const V = VOL, rows = Math.ceil(V.ny / V.cols), W = V.nx * V.cols, HH = V.nz * rows, img = Buffer.alloc(W * HH * 6), at3 = (i, j, k) => i + V.nx * (j + V.nz * k), Y = q => col[q] * 0.3 + col[q + 1] * 0.59 + col[q + 2] * 0.11, clip = v => Math.min(255, Math.max(0, Math.round(v)));
  for (let k = 0; k < V.ny; k++) for (let j = 0; j < V.nz; j++) for (let i = 0; i < V.nx; i++) { const q = at3(i, j, k) * 3, y0 = Y(q), s = [0, 0, 0]; for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, z = j + b, y = k + c; if (x < 0 || z < 0 || y < 0 || x >= V.nx || z >= V.nz || y >= V.ny) continue; const p = at3(x, z, y) * 3, l = Y(p), w = 1 / (1 + 6 * Math.abs(l - y0) / (l + y0 + 1e-4)); for (let m = 0; m < 3; m++) s[m] += col[p + m] * w; } const t = s[0] + s[1] + s[2] + 1e-6, x = (k % V.cols) * V.nx + i, r = (k / V.cols | 0) * V.nz + j, put = (n, v) => { img[(r + HH * n) * W + x] = clip(v); }; put(0, Math.sqrt(y0 / V.max) * 255); put(1, s[0] / t * 255); put(2, s[2] / t * 255); for (let m = 0; m < 3; m++) put(3 + m, dir[q + m] * 127.5 + 127.5); }
  writeFileSync(tmp + '/l.raw', img); py('import sys;from PIL import Image;Image.frombytes("L",(int(sys.argv[2]),int(sys.argv[3])),open(sys.argv[1],"rb").read()).convert("RGB").save(sys.argv[4],quality=90,method=6)', tmp + '/l.raw', W, HH * 6, out + 'light.webp'); log('light.webp', statSync(out + 'light.webp').size >> 10, 'KB'); }
// The night sky: the painted panorama down to 14 degrees under the horizon, lifted so clouds and mountains read
if (!quick) py('import sys,numpy as np;from PIL import Image;im=Image.open(sys.argv[1]);im=im.resize((2048,1024),Image.LANCZOS).crop((0,0,2048,592));a=np.asarray(im).astype(np.float32)/255;l=a.mean(2,keepdims=True);a=np.clip(a*2.05*(1-.12*l)+(a-l)*.35,0,1);Image.fromarray((a*255+np.random.default_rng(1).random(a.shape)).clip(0,255).astype(np.uint8)).save(sys.argv[2],quality=86,method=6)', root + 'tools/school/tex/sky.jpg', out + 'sky.webp');

/* ---------- what each spot can see ---------- */
// A cell of the table lists the pieces to draw there. A piece seen only through shut doors names the doors that must be open.
const TAB = { x0: -36, z0: -33, step: 3, w: 24, h: 18, y: [-0.4, 4.6, 9] }, level = y => TAB.y.filter(v => y >= v).length, table = {}; 
for (let j = 0; j < TAB.h; j++) for (let i = 0; i < TAB.w; i++) for (let l = 0; l < 4; l++) {
  const cx = TAB.x0 + (i + 0.5) * TAB.step, cz = TAB.z0 + (j + 0.5) * TAB.step, need = Array.from({ length: nc }, () => new Set()); let any = false;
  seenAt.forEach(([x, y, z], w) => { if (level(y) !== l || Math.abs(x - cx) > 2.3 || Math.abs(z - cz) > 2.3) return; any = true; for (let c = 0; c < nc; c++) for (let k = 0; k < 4; k++) { const m = see[(w * nc + c) * 4 + k]; if (m >= 0) need[c].add(m); } });
  if (any) table[l * TAB.w * TAB.h + j * TAB.w + i] = need.flatMap((s, c) => { const a = [...s].filter(m => ![...s].some(q => q !== m && (q & m) === q)); return a.length ? [[c, ...(a.includes(0) ? [] : a.sort((p, q) => p - q).slice(0, 6))]] : []; });
}
log('places', Object.keys(table).length, 'mean pieces', (Object.values(table).reduce((s, t) => s + t.filter(q => q.length === 1).length, 0) / Object.keys(table).length).toFixed(1));

/* ---------- pack ---------- */
const w = Object.fromEntries(chunks.map(c => [c, new Mesh()])); let kept = 0; for (let i = 0; i < n; i++) {
  if (!vis[i] && chunk[i] < D0) continue; kept++; const nm = H.mats[MA[i]], [layer, , flag = 0] = MAT[nm], m = w[chunks[chunk[i]]], tint = nm === 'lamp' && TI[i * 3 + 2] === 1 ? [1.12, 0.78, 0.42] : nm === 'glassdark' ? [0.16, 0.19, 0.24] : nm === 'ice' ? [0.66, 0.78, 0.88] : [0, 1, 2].map(k => TI[i * 3 + k]);
  m.t.push(...[0, 1, 2].map(k => { const a = i * 9 + k * 3, b = m.vert([P[a], P[a + 1], P[a + 2]], [N[a], N[a + 1], N[a + 2]], [UV[i * 6 + k * 2], UV[i * 6 + k * 2 + 1]], tint, layer, { flag, ao: flag === 3 ? 1 : 0.1 + 0.9 * ao[who[i * 3 + k]] }); m.v[b].s = nm === 'snow' ? 1 : Math.min(1, SN[i * 3 + k]); return b; }));
}
{ const q = new Mesh(); SHRINES.forEach((s, i) => { altar(q, { x: s.x, z: s.z, rot: s.rot || 0, perk: s.perk ?? i }); const k = 'z' + zoneOf(s.x, s.z, s.f), m = w[k]; for (let a = 0; a < q.t.length; a++) m.t.push(m.v.push({ ...q.v[q.t[a]], p: q.v[q.t[a]].p.map((v, e) => e === 1 ? v + s.f : v) }) - 1); q.v.length = q.t.length = 0; }); }      // the four altars
log('kept', kept, 'of', n, 'triangles'); for (const [k, m] of Object.entries(w)) { if (!m.t.length) delete w[k]; else if (!/door|glass/.test(k)) { m.lod = Math.round(m.tris * 0.4); m.slip = 0.004; } else m.slip = 0.0001; }
// Double doors are two leaves, each about its own hinge
DOORS.forEach((d, i) => { const m = w['door' + i]; if (!m) return; delete w['door' + i]; const ax = d.axis === 'x' ? 0 : 2; for (const [k, s] of i === DOORS.length - 1 ? [['a', 0]] : [['a', -1], ['b', 1]]) { const q = new Mesh(), h = [d.x + (ax ? 0 : (s || -1) * d.w), d.f, d.z + (ax ? (s || -1) * d.w : 0)]; for (let t = 0; t < m.t.length; t += 3) { const v = [0, 1, 2].map(e => m.v[m.t[t + e]]), c = (v[0].p[ax] + v[1].p[ax] + v[2].p[ax]) / 3 - (ax ? d.z : d.x); if (s && Math.sign(c || 1) !== s) continue; q.t.push(...v.map(o => { q.v.push({ ...o, p: o.p.map((e, j) => e - h[j]) }); return q.v.length - 1; })); } q.slip = 0.0001; w['door' + i + k] = q; } });
for (const k of Object.keys(w)) { w['s_' + k] = w[k]; delete w[k]; }
const OLD = ['bunker', 'bunker2', 'court', 'court2', 'canyon', 'canyon2', 'cliff', 'cliff2', 'cliff3', 'cliff4', 'edge', 'ground', 'cloth', 'door', 'rotor', 'tuft', 'pebble'], base = readWorld(root + 'assets/world.bin'), { mesh, vol, sun, sunc, at: a0, ...keep } = base.meta; void mesh; void vol; void sun; void sunc; void a0;
const meta = { ...keep, vol: VOL, sun: SUN, sunc: SUNC, skyRot: 0.628 - Math.atan2(SUN[2], SUN[0]) / 6.2831853, lamps: H.lamps.filter(l => l.k === 'fire' || l.k === 'lamp').map(l => ({ p: [l.p[0], l.p[2], -l.p[1]].map(v => +v.toFixed(2)), i: l.w || 1 })), chunks: chunks.slice(0, D0), fires: H.lamps.filter(l => l.k === 'blaze').map(l => [l.p[0], l.p[2], -l.p[1], l.w, l.h, l.c].map(v => +v.toFixed(2))), windows: H.lamps.filter(l => l.k === 'moon').map(l => { const r = v => +v.toFixed(2), x = r(l.p[0]), y = r(l.p[2]), z = r(-l.p[1]); return { p: [x, y, z], n: [r(l.n[0]), 0, r(-l.n[1])], w: l.w, h: l.h, f: y > 5 && (z > -18 || x < -13) ? 4.8 : z < -18 && x > -13 ? 1.4 : y < 0 ? -5 : 0 }; }), see: { ...TAB, at: table } }, kb = writeWorld(out + 'world.bin', meta, w, base, OLD); log('world.bin', kb, 'KB brotli');
for (const k of Object.keys(w)) { const h = meta.mesh[k]; console.log(' ', k, h.n, 'verts', h.i / 3, 'tris', h.f / 3 || '', 'far', (['P', 'N', 'U', 'C', 'I'].reduce((s, q) => s + h[q][1], 0) / 1024).toFixed(0), 'KB'); }
void DOORS; void LAMPLIGHT;
