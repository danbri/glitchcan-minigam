// Which shape of the analytic head is under a finger: the shapes of pack() on the processor, as in analytic-head-wgsl.js, without lids, bumps and mouth.
// Lengths in mm in the frame of the head. The numbers are the ones of the present face (parts.values).
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
function ellipsoid(v, o, p) {
  const q = [p[0] - v[o], p[1] - v[o + 1], p[2] - v[o + 2]]; let s = 1e-9, g = 1e-12
  for (let i = 0; i < 3; i++) { const r = v[o + 3 + 4 * i], u = (v[o + 4 + 4 * i] * q[0] + v[o + 5 + 4 * i] * q[1] + v[o + 6 + 4 * i] * q[2]) / r; s += u * u; g += (u / r) ** 2 }
  const k = Math.sqrt(s); return (k * (k - 1)) / Math.sqrt(g)
}
function cone(v, o, p) {
  const ba = [0, 1, 2].map((i) => v[o + 4 + i] - v[o + i]), pa = [0, 1, 2].map((i) => p[i] - v[o + i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const l2 = dot(ba, ba), r1 = v[o + 3], r2 = v[o + 7], rr = r1 - r2, a2 = l2 - rr * rr, y = dot(pa, ba), z = y - l2, c = pa.map((x, i) => x * l2 - ba[i] * y), x2 = dot(c, c), y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) / l2 - r2
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) / l2 - r1
  return (Math.sqrt((x2 * a2) / l2) + y * rr) / l2 - r1
}
/** The distance of the joined shapes at p, and the shape whose own surface is nearest. */
export function headAt({ values: v, at, n }, p) {
  let f = 1e6, tube = 1e6, near = 1e6, shape = -1
  for (let i = 0; i < n; i++) {
    const o = at.ops + 4 * i, one = v[o] > 0.5 ? cone : ellipsoid, k = v[o + 3], start = at.shapes + 32 * i, a = one(v, start, p), b = v[o + 2] % 2 === 1 ? one(v, start + 16, p) : 1e6
    const own = Math.min(Math.abs(a), Math.abs(b)); if (own < near) { near = own; shape = i }
    let d = smin(a, b, k); if (tube < 1e5) d = smin(d, tube, 1)
    if (v[o + 2] > 1.5) { tube = d; continue }
    tube = 1e6; f = v[o + 1] > 0.5 ? -smin(-f, d, k) : smin(f, d, k)
  }
  return { distance: f, shape }
}
/** from, way: a ray in the frame of the head, mm; way has the length 1. eyes: { at, r } of the list. Returns { shape } or { lids: true }, or null beside the head. */
export function pickHead(parts, from, way, eyes) {
  const on = (t) => from.map((x, i) => x + t * way[i]); let t = Math.max(0, -from.reduce((s, x, i) => s + (x - [-70, -60, 0][i]) * way[i], 0) - 260)
  for (let i = 0; i < 160; i++) {
    const p = on(t), { distance, shape } = headAt(parts, p)
    if (p[0] > -10 && Math.hypot(p[0], p[1], Math.abs(p[2]) - eyes.at) < eyes.r + 2.5) return { lids: true }
    if (distance < 0.1) return { shape }
    if ((t += Math.max(0.05, distance * 0.8)) > 5000 || (i > 8 && Math.hypot(p[0] + 70, p[1] + 60, p[2]) > 400 && distance > 200)) return null
  }
  return null
}
