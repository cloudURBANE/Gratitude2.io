// Low-poly model kit. Everything in the game is made here from boxes, tubes and
// triangles with colour painted on the vertices: no image or model files to download.
import * as THREE from 'three';

export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();

export class Geo {
  constructor() { this.p = []; this.c = []; this.k = []; this.xf = null; }
  // color: hex number, [r,g,b], or (x,y,z) => [r,g,b]. part tags vertices for the creature shader.
  tri(a, b, c, color, part = 0) {
    const f = typeof color === 'function' ? color : null, col = f ? null : typeof color === 'number' ? hex(color) : color;
    for (let v of [a, b, c]) {
      const k = f ? f(v[0], v[1], v[2]) : col;
      if (this.xf) v = V(...v).applyMatrix4(this.xf).toArray();
      this.p.push(...v); this.c.push(...k); this.k.push(part);
    }
  }
  quad(a, b, c, d, color, part) { this.tri(a, b, c, color, part); this.tri(a, c, d, color, part); }
  both(a, b, c, color, part) { this.tri(a, b, c, color, part); this.tri(a, c, b, color, part); }
  add(geom, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, part = 0 } = {}) {
    const g = geom.index ? geom.toNonIndexed() : geom, s = typeof scale === 'number' ? [scale, scale, scale] : scale;
    M.compose(V(...at), Q.setFromEuler(E.set(...rot)), V(...s)); g.applyMatrix4(M);
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) this.tri([a[i], a[i + 1], a[i + 2]], [a[i + 3], a[i + 4], a[i + 5]], [a[i + 6], a[i + 7], a[i + 8]], color, part);
    return this;
  }
  box(w, h, d, color, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, o); }
  cyl(r0, r1, h, color, o, seg = 8) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), color, o); }   // r0 = bottom
  ball(r, color, o, d = 1) { return this.add(new THREE.IcosahedronGeometry(r, d), color, o); }
  // A tapering tube through [x,y,z,r] points.
  tube(pts, color, { seg = 6, part = 0, flat = 1, cap = true } = {}) {
    const rings = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const up = Math.abs(t.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0), s = V(0, 0, 0).crossVectors(t, up).normalize(), u = V(0, 0, 0).crossVectors(s, t);
      return Array.from({ length: seg }, (_, k) => {
        const g = k / seg * Math.PI * 2, c = Math.cos(g) * p[3], n = Math.sin(g) * p[3] * flat;
        return [p[0] + s.x * c + u.x * n, p[1] + s.y * c + u.y * n, p[2] + s.z * c + u.z * n];
      });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) {
      const n = (k + 1) % seg; this.quad(rings[i][k], rings[i][n], rings[i + 1][n], rings[i + 1][k], color, part);
    }
    if (cap) for (const [i, f] of [[0, 1], [rings.length - 1, 0]]) for (let k = 1; k < seg - 1; k++) {
      const r = rings[i]; f ? this.tri(r[0], r[k + 1], r[k], color, part) : this.tri(r[0], r[k], r[k + 1], color, part);
    }
    return this;
  }
  build(smoothNormals) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('part', new THREE.Float32BufferAttribute(this.k, 1));
    g.computeVertexNormals();
    if (smoothNormals) { const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
    return g;
  }
}
