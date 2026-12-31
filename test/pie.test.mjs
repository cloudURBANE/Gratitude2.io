import test from 'node:test';
import assert from 'node:assert/strict';
import { SLICES, slices, run } from '../client/pie.js';
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// a town all round the middle: small triangles near and far, and a few that reach across many slices
const P = [], I = []; for (let t = 0; t < 4000; t++) { const a = R() * 6.2832, d = 80 + R() * R() * 1500, r = t % 1000 ? 6 : 300; for (let k = 0; k < 3; k++) { I.push(P.length); P.push([Math.cos(a) * d + (R() - 0.5) * r, Math.sin(a) * d + (R() - 0.5) * r]); } }
const list = new Uint32Array(I), q = slices(list, i => P[i], 0, 0), key = (l, i) => l[i] + ',' + l[i + 1] + ',' + l[i + 2];
test('Sorted into slices, every triangle is still there, once in each half', () => {
  const all = new Set(); for (let i = 0; i < list.length; i += 3) all.add(key(list, i)); for (const h of [0, list.length]) { const got = new Set(); for (let i = 0; i < list.length; i += 3) got.add(key(q.out, h + i)); assert.deepEqual([...got].sort(), [...all].sort()); }
});
test('Whatever way you look, nothing in view is left out, and most of what lies behind you is', () => {
  let most = 0, sum = 0, n = 0; for (let v = 0; v < 400; v++) {
    const e = [(R() - 0.5) * 80, (R() - 0.5) * 80], yaw = R() * 6.2832, half = 0.75, sides = [yaw - half + Math.PI / 2, yaw + half - Math.PI / 2].map(a => [Math.cos(a), Math.sin(a)]), inside = p => sides.every(s => (p[0] - e[0]) * s[0] + (p[1] - e[1]) * s[1] > 0), box = b => sides.every(s => ((s[0] > 0 ? b[2] : b[0]) - e[0]) * s[0] + ((s[1] > 0 ? b[3] : b[1]) - e[1]) * s[1] > 0);
    const [a, c] = run(q.first, i => box(q.B[i])); assert.ok(a >= 0 && a + c <= q.out.length && c <= list.length); const drawn = new Set(); for (let i = a; i < a + c; i += 3) { const k = key(q.out, i); assert.ok(!drawn.has(k), 'drawn twice'); drawn.add(k); }
    for (let i = 0; i < list.length; i += 3) if ([0, 1, 2].some(k => inside(P[list[i + k]]))) assert.ok(drawn.has(key(list, i)), 'missing in view ' + v); most = Math.max(most, c); sum += c / list.length; n++;
  } assert.ok(sum / n < 0.6, 'on average ' + sum / n);
});
test('The run of slices goes round the end of the list, and is empty or whole when it must be', () => {
  const on = s => run(q.first, i => s.includes(i)); assert.deepEqual(on([]), [0, 0]); assert.equal(on([...Array(SLICES).keys()])[1], list.length);
  const wrap = on([SLICES - 1, 0]), size = i => (q.first[i + 1] - q.first[i]) * 3; assert.equal(wrap[1], size(SLICES - 1) + size(0)); assert.equal(on([5])[1], size(5)); assert.equal(on([5])[0], q.first[5] * 3); assert.equal(on([3, 9])[1], (q.first[10] - q.first[3]) * 3);
});
