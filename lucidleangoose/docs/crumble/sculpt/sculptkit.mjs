// Helpers for the stroke-list authors (author-blockout.mjs, author-stage*.mjs):
// stroke constructors, a seeded random, frames, and the analytic field of a
// stroke list (the same shapes and blends as bake.mjs) to place strokes on
// the surface. Actor space: metres, +Y up, +Z forward, +X his left.
export function kit(seed0 = 20261214) {
  let seed = seed0
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const S = []
  const add = (s) => (S.push(s), s)
  return {
    S, rnd, add,
    ell: (c, r, col, k, extra = {}) => add({ t: 'ellipsoid', c, r, col, k, ...extra }),
    sph: (c, r, col, k, extra = {}) => add({ t: 'sphere', c, r, col, k, ...extra }),
    cap: (a, b, ra, rb, col, k, extra = {}) => add({ t: 'capsule', a, b, ra, rb, col, k, ...extra }),
    box: (c, h, rr, col, k, extra = {}) => add({ t: 'rbox', c, h, rr, col, k, ...extra }),
    ecyl: (c, r, h, rr, col, k, extra = {}) => add({ t: 'ecyl', c, r, h, rr, col, k, ...extra }),
    cut: (s) => add({ ...s, op: 'cut' }),
    paint: (s) => add({ ...s, op: 'paint' }),
    jit: (c, a) => c.map((x) => Math.max(0, x * (1 + a * (rnd() * 2 - 1)))),
  }
}
export const P = {
  vanilla: [0.93, 0.87, 0.76], cream: [0.96, 0.91, 0.82], shade: [0.86, 0.79, 0.68], golden: [0.78, 0.47, 0.17],
  caramel: [0.42, 0.19, 0.055], crust: [0.33, 0.1, 0.018], dark: [0.22, 0.085, 0.025], charred: [0.1, 0.027, 0.005],
  amber: [0.6, 0.27, 0.045], horn: [0.13, 0.05, 0.03], molten: [0.95, 0.34, 0.03], core: [1.0, 0.68, 0.2],
  ember: [0.5, 0.1, 0.02], socket: [0.09, 0.035, 0.015],
}
export const len = (v) => Math.hypot(...v)
export const sub = (a, b) => a.map((x, i) => x - b[i])
export const addv = (a, b, s = 1) => a.map((x, i) => x + s * b[i])
export const nrm = (v) => { const l = len(v) || 1; return v.map((x) => x / l) }
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// A frame (rows) whose local Y is n, turned by `spin` about n.
export function frame(n, spin = 0) {
  const t = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1]
  let x = nrm(cross(t, n)), z = cross(x, n)
  const c = Math.cos(spin), s = Math.sin(spin)
  ;[x, z] = [x.map((q, i) => c * q + s * z[i]), z.map((q, i) => -s * x[i] + c * q)]
  return [x, n, z]
}
function shapeD(s) {
  if (s.t === 'sphere') return { c: s.c, b: s.r, d: (p) => len(sub(p, s.c)) - s.r }
  if (s.t === 'ellipsoid') {
    const [rx, ry, rz] = s.r, F = s.frame
    return { c: s.c, b: Math.max(rx, ry, rz), d(p) {
      let q = sub(p, s.c)
      if (F) q = F.map((row) => row[0] * q[0] + row[1] * q[1] + row[2] * q[2])
      const k0 = len([q[0] / rx, q[1] / ry, q[2] / rz]), k1 = len([q[0] / (rx * rx), q[1] / (ry * ry), q[2] / (rz * rz)])
      return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz)
    } }
  }
  if (s.t === 'rbox') {
    const rr = s.rr ?? 0.3, F = s.frame
    return { c: s.c, b: len(s.h), d(p) {
      let q = sub(p, s.c)
      if (F) q = F.map((row) => row[0] * q[0] + row[1] * q[1] + row[2] * q[2])
      q = q.map((x, i) => Math.abs(x) - s.h[i] + rr)
      return len(q.map((x) => Math.max(x, 0))) + Math.min(Math.max(...q), 0) - rr
    } }
  }
  if (s.t === 'ecyl') {
    const [rx, rz] = s.r, hh = s.h, rr = s.rr ?? 0.3
    return { c: s.c, b: Math.hypot(Math.max(rx, rz), hh), d(p) {
      const qx = p[0] - s.c[0], qz = p[2] - s.c[2], k0 = Math.hypot(qx / rx, qz / rz), k1 = Math.hypot(qx / (rx * rx), qz / (rz * rz))
      const d2 = (k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, rz)) + rr, dy = Math.abs(p[1] - s.c[1]) - hh + rr
      return Math.hypot(Math.max(d2, 0), Math.max(dy, 0)) + Math.min(Math.max(d2, dy), 0) - rr
    } }
  }
  const a = s.a, u = sub(s.b, s.a), L2 = Math.max(1e-9, u[0] ** 2 + u[1] ** 2 + u[2] ** 2), ra = s.ra, rb = s.rb ?? s.ra
  return { c: addv(a, u, 0.5), b: Math.sqrt(L2) / 2 + Math.max(ra, rb), d(p) {
    const q = sub(p, a), h = Math.max(0, Math.min(1, (q[0] * u[0] + q[1] * u[1] + q[2] * u[2]) / L2))
    return len(sub(q, u.map((x) => x * h))) - (ra + (rb - ra) * h)
  } }
}
// The field of a stroke list (adds and cuts; paint and shell ignored).
export function field(strokes) {
  const sh = strokes.filter((s) => s.op !== 'paint' && s.op !== 'shell').map((s) => ({ ...shapeD(s), k: s.k ?? 0.2, cut: s.op === 'cut' }))
  const f = (p) => {
    let a = 1e9
    for (const s of sh) {
      if (len(sub(p, s.c)) > s.b + s.k + 2 && !(a >= 1e8 && !s.cut)) { if (!s.cut) a = Math.min(a, len(sub(p, s.c)) - s.b); continue }
      const d = s.d(p)
      if (!s.cut) { const h = Math.max(s.k - Math.abs(a - d), 0); a = Math.min(a, d) - (s.k > 0 ? (h * h) / (4 * s.k) : 0) }
      else { const h = Math.max(s.k - Math.abs(a + d), 0); a = Math.max(a, -d) + (s.k > 0 ? (h * h) / (4 * s.k) : 0) }
    }
    return a
  }
  const grad = (p, e = 0.05) => nrm([0, 1, 2].map((i) => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return f(a) - f(b) }))
  const project = (p) => { for (let s = 0; s < 16; s++) { const d = f(p), g = grad(p); p = p.map((x, i) => x - d * g[i]) } return p }
  return { f, grad, project }
}
// n points on the surface inside a box, accepted by accept(p, normal), at
// least minGap apart.
export function onSurface(F, rnd, n, box, accept = () => true, minGap = 0) {
  const pts = []
  let tries = 0
  while (pts.length < n && tries++ < n * 120) {
    const p = F.project(box[0].map((l, i) => l + (box[1][i] - l) * rnd()))
    if (Math.abs(F.f(p)) > 0.04) continue
    const g = F.grad(p)
    if (!accept(p, g)) continue
    if (minGap && pts.some(([q]) => len(sub(p, q)) < minGap)) continue
    pts.push([p, g])
  }
  return pts
}
