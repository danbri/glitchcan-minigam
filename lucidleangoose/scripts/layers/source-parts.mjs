// The parts of docs/studies/picture-house/heath-body.bin (BodyParts3D 4.0, record docs/people-body/heath.md), in the order of the file. The file has no names.
// Each part has its own range of points, so the parts can be told apart without a guess. Points in m, x forward, y up, z to the right.
import { readFileSync } from 'node:fs'
const { hypot, min, max, floor, round } = Math, XYZ = [0, 1, 2]
export const cross = (e, f) => [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]

/** -> [{ n, link, material, arm, points: Float64Array, triangles: [] }]: closed (holes get a fan) and right way out. material: 0 bone, 1 muscle, 2 tendon, others scripts/build-heath-body.py. */
export function sourceParts(url) {
  const b = readFileSync(url), vn = b.readUInt32LE(4), ixn = b.readUInt32LE(8), nt = ixn / 3, at = 16 + 12 * vn, ix = new Uint32Array(ixn); for (let i = 0; i < ixn; i++) ix[i] = b.readUInt32LE(at + 4 * i)
  const later = new Uint32Array(nt + 1); later[nt] = vn; for (let t = nt - 1; t >= 0; t--) later[t] = min(later[t + 1], ix[3 * t], ix[3 * t + 1], ix[3 * t + 2])
  const ranges = []; let from = 0, high = -1; for (let t = 0; t < nt; t++) { if (t && later[t] > high) { ranges.push([from, t]); from = t } high = max(high, ix[3 * t], ix[3 * t + 1], ix[3 * t + 2]) } ranges.push([from, nt])
  return ranges.map(([x, y], n) => {
    const ids = new Map(), points = [], triangles = [], tag = b.readInt16LE(16 + 12 * ix[3 * x] + 6), id = (i) => { const p = [0, 2, 4].map((k) => b.readInt16LE(16 + 12 * i + k)), key = p.join(); if (!ids.has(key)) { ids.set(key, points.length / 3); points.push(...p.map((v) => v * 1e-4)) } return ids.get(key) }
    for (let t = x; t < y; t++) { const q = XYZ.map((k) => id(ix[3 * t + k])); if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) triangles.push(...q) }
    return close({ n, link: tag & 3, material: (tag & 63) >> 2, arm: !!(tag & 64), points, triangles })
  })
}
function close(p) {
  const { points, triangles: q } = p, count = new Set(), next = new Map(); for (let t = 0; t < q.length; t += 3) for (const k of XYZ) count.add(q[t + k] * 65536 + q[t + ((k + 1) % 3)])
  for (const e of count) { const x = floor(e / 65536), y = e % 65536; if (!count.has(y * 65536 + x)) next.set(y, [...(next.get(y) ?? []), x]) }
  const caps = [] // the fans that closed a hole: { at: first number in triangles, loop: points of the rim }
  for (const first of [...next.keys()]) { const loop = []; let v = first; while (next.get(v)?.length) { loop.push(v); v = next.get(v).pop() } if (loop.length < 3) continue; const c = points.length / 3; for (const k of XYZ) points.push(loop.reduce((s, i) => s + points[3 * i + k], 0) / loop.length); caps.push({ at: q.length, loop }); loop.forEach((v, i) => q.push(v, loop[(i + 1) % loop.length], c)) }
  const { lo, hi } = box(points), c = lo.map((v, k) => (v + hi[k]) / 2), o = (i) => XYZ.map((k) => points[3 * i + k] - c[k]); let volume = 0
  for (let t = 0; t < q.length; t += 3) { const x = cross(o(q[t + 1]), o(q[t + 2])), a = o(q[t]); volume += a[0] * x[0] + a[1] * x[1] + a[2] * x[2] }
  if (volume < 0) for (let t = 0; t < q.length; t += 3) [q[t + 1], q[t + 2]] = [q[t + 2], q[t + 1]]
  return { ...p, points: Float64Array.from(points), triangles: q, caps }
}
export function box(points) { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < points.length; i++) { lo[i % 3] = min(lo[i % 3], points[i]); hi[i % 3] = max(hi[i % 3], points[i]) } return { lo, hi } }

/** Round the flat triangles: Phong tessellation (Boubekeur and Alexa 2008), N parts for each edge. */
export function rounded({ points, triangles }, N = 2, limit = Infinity) {
  const nor = new Float64Array(points.length), p = (i) => points.subarray(3 * i, 3 * i + 3)
  for (let t = 0; t < triangles.length; t += 3) for (const k of XYZ) {
    const [A, B, D] = [0, 1, 2].map((r) => p(triangles[t + ((k + r) % 3)])), e = XYZ.map((r) => B[r] - A[r]), f = XYZ.map((r) => D[r] - A[r]), c = cross(e, f), l = hypot(...c) || 1, w = Math.acos(max(-1, min(1, (e[0] * f[0] + e[1] * f[1] + e[2] * f[2]) / (hypot(...e) * hypot(...f) || 1))))
    for (const r of XYZ) nor[3 * triangles[t + k] + r] += (w * c[r]) / l
  }
  for (let i = 0; i < nor.length; i += 3) { const l = hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; for (const k of XYZ) nor[i + k] /= l }
  const out = [], tris = [], ids = new Map(), add = (v) => { const key = v.map((x) => round(x * 1e7)).join(); if (!ids.has(key)) { ids.set(key, out.length / 3); out.push(...v) } return ids.get(key) }, tri = (x, y, z) => { if (x !== y && y !== z && x !== z) tris.push(x, y, z) }
  for (let t = 0; t < triangles.length; t += 3) {
    const q = triangles.slice(t, t + 3), row = []
    for (let i = 0; i <= N; i++) { row.push([]); for (let j = 0; j <= N - i; j++) {
      const w = [(N - i - j) / N, i / N, j / N], x = XYZ.map((k) => q.reduce((s, v, r) => s + w[r] * points[3 * v + k], 0)), y = [0, 0, 0]
      q.forEach((v, r) => { const h = XYZ.reduce((s, k) => s + nor[3 * v + k] * (x[k] - points[3 * v + k]), 0); for (const k of XYZ) y[k] += w[r] * (x[k] - h * nor[3 * v + k]) })
      // On a sparsely sampled shaft, normals at the ends describe the
      // flared joint heads. Unbounded projection can bow the shaft outward.
      const distance = hypot(y[0]-x[0], y[1]-x[1], y[2]-x[2])
      const wPhong = distance > 0 ? min(0.6, limit / distance) : 0.6
      row[i].push(add(x.map((v, k) => (1-wPhong) * v + wPhong * y[k])))
    } }
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { tri(row[i][j], row[i + 1][j], row[i][j + 1]); if (j < N - i - 1) tri(row[i + 1][j], row[i + 1][j + 1], row[i][j + 1]) }
  }
  return { points: Float64Array.from(out), triangles: tris }
}
