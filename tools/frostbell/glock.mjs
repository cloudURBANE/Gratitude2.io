// Writes the G19 Switch for the Frostbell map: the same model as the bunker's, with a finer frame.   node tools/frostbell/glock.mjs   (textures: glock.py)
import { writeFileSync } from 'node:fs';
import { pistol } from '../bake/pistol.mjs';
import { LAMP } from '../bake/lib.mjs';
const out = new URL('../../maps/frostbell/m/', import.meta.url).pathname, P = pistol(9000);
function save(name, m) {
  const key = new Map(), V = [], groups = { gun: [], dot: [] }; for (let i = 0; i < m.t.length; i += 3) { const k = m.v[m.t[i]].flag === LAMP ? 'dot' : 'gun'; for (let j = 0; j < 3; j++) { const v = m.v[m.t[i + j]], id = [...v.p.map(x => Math.round(x * 50000)), ...v.n.map(x => Math.round(x * 90)), ...v.uv.map(x => Math.round(x * 4000)), Math.round(v.tint[1] * v.ao * 100)].join(); let q = key.get(id); if (q === undefined) { key.set(id, q = V.length); V.push(v); } groups[k].push(q); } }
  const lo = [0, 1, 2].map(a => Math.min(...V.map(v => v.p[a]))), hi = [0, 1, 2].map(a => Math.max(...V.map(v => v.p[a]))), us = Math.max(1, ...V.flatMap(v => v.uv.map(Math.abs))), H = { n: V.length, lo, hi, sub: [], bones: null, buf: [], us }, B = []; let at = 0;
  const put = (k, t, a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = -b.length & 3; H.buf.push([k, t, at, a.length]); B.push(b, Buffer.alloc(pad)); at += b.length + pad; };
  put('pos', '<u2', Uint16Array.from(V.flatMap(v => v.p.map((x, a) => Math.round((x - lo[a]) / Math.max(hi[a] - lo[a], 1e-9) * 65535))))); put('nor', '|i1', Int8Array.from(V.flatMap(v => v.n.map(x => Math.round(x * 127))))); put('uv', '<i2', Int16Array.from(V.flatMap(v => v.uv.map(x => Math.round(x / us * 32767)))));
  put('col', '|u1', Uint8Array.from(V.map(v => Math.min(255, Math.round(v.tint[1] * v.ao * 127.5))))); const I = []; for (const k in groups) if (groups[k].length) { H.sub.push([k, I.length, groups[k].length]); I.push(...groups[k]); } put('idx', '<u2', Uint16Array.from(I));
  let h = JSON.stringify(H); h += ' '.repeat(-Buffer.byteLength(h) & 3); const n = Buffer.alloc(4); n.writeUInt32LE(h.length); writeFileSync(`${out}${name}.fbm`, Buffer.concat([Buffer.from('FBM1'), n, Buffer.from(h), ...B])); console.log(name, V.length, 'verts', I.length / 3, 'tris');
}
save('glock', P.g); save('glock_s', P.s); save('glock_m', P.m);
