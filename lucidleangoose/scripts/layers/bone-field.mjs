// Bones as one smooth distance field: parts joined with a soft union (no open grooves), then smoothed in the grid with the volume kept.
import { distanceGrid, packBricks } from '../../src/engine/brick-sdf.js'
import { box, rounded } from './source-parts.mjs'
const { min, max, abs, floor, ceil, exp } = Math

/** Gauss filter of a grid in place of a copy. s: standard deviation in cells. */
function gauss(d, n, s) {
  const r = ceil(3 * s), w = Array.from({ length: 2 * r + 1 }, (_, i) => exp(-((i - r) ** 2) / (2 * s * s))), sum = w.reduce((a, b) => a + b), step = [1, n[0], n[0] * n[1]]; let a = d
  for (let k = 0; k < 3; k++) {
    const o = new Float32Array(d.length), [u, v] = [0, 1, 2].filter((x) => x !== k), line = new Float32Array(n[k])
    for (let q = 0; q < n[v]; q++) for (let p = 0; p < n[u]; p++) { const at = p * step[u] + q * step[v]; for (let i = 0; i < n[k]; i++) line[i] = a[at + i * step[k]]; for (let i = 0; i < n[k]; i++) { let t = 0; for (let j = -r; j <= r; j++) t += w[j + r] * line[max(0, min(n[k] - 1, i + j))]; o[at + i * step[k]] = t / sum } }
    a = o
  }
  return a
}
/**
 * The vault of a skull as a smooth shell. The outside of the bone is read as one radius for each direction from the centre, freed of holes (median) and smoothed (Gauss, `spread` in rad).
 * thick: thickness, m. Returns p => distance (m, near the shell).
 */
function shell(raw, { lo, h, n }, { centre, thick, spread }) {
  const step = Math.PI / 120, nu = 240, nv = 121, R = new Float32Array(nu * nv), way = (u, v) => [Math.sin(v * step) * Math.cos(u * step), Math.cos(v * step), Math.sin(v * step) * Math.sin(u * step)]
  const read = (p) => { const c = p.map((v, k) => Math.round((v - lo[k]) / h)); return c.some((v, k) => v < 0 || v >= n[k]) ? 1 : raw[c[0] + n[0] * (c[1] + n[1] * c[2])] }
  for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const w = way(u, v); let r = 0.13; while (r > 0.03 && read(w.map((x, k) => centre[k] + r * x)) > 0) r -= 0.0004; R[u + nu * v] = r }
  const blur = (from, size, f) => Float32Array.from(from, (_, i) => { const u = i % nu, v = floor(i / nu), a = way(u, v), list = [], dv = ceil(size / step), du = min(120, ceil(dv / max(0.02, Math.sin(v * step)))); for (let y = max(0, v - dv); y <= min(nv - 1, v + dv); y++) for (let x = -du; x <= du; x++) { const q = (u + x + 2 * nu) % nu, b = way(q, y), c = Math.acos(min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])); if (c <= size) list.push([from[q + nu * y], c, Math.sin(y * step) + 1e-4]) } return f(list) })
  const clean = blur(R, 0.14, (l) => { const s = l.map((x) => x[0]).sort((a, b) => a - b); return s[floor(s.length * 0.55)] }), mended = R.map((r, i) => (r < clean[i] - 0.004 ? clean[i] : r)), smooth = blur(mended, 3 * spread, (l) => { let s = 0, w = 0; for (const [r, c, a] of l) { const g = a * exp((-c * c) / (2 * spread * spread)); s += g * r; w += g } return s / w })
  const at = (u, v) => smooth[((u % nu) + nu) % nu + nu * max(0, min(nv - 1, v))]
  return (p) => { const q = p.map((v, k) => v - centre[k]), r = Math.hypot(...q) || 1e-6, v = Math.acos(q[1] / r) / step, u = Math.atan2(q[2], q[0]) / step, U = floor(u), V = min(nv - 2, floor(v)), a = u - U, b = v - V, R0 = (at(U, V) * (1 - a) + at(U + 1, V) * a) * (1 - b) + (at(U, V + 1) * (1 - a) + at(U + 1, V + 1) * a) * b; return max(r - R0, R0 - thick - r) * 0.96 }
}
/**
 * parts: [{ points, triangles }]. h: cell, m. band: m, of the bricks. join: radius of the soft union, m. soft: small smoothing, m. dome: { centre, thick, weight(p), spread }: where weight is 1, the bone is a shell with a smooth outside (shell()).
 * thin: m, a sheet of bone that is thinner than the cells keeps this much on each side of its surface.
 * add(p, d): last change of the distance (for example sockets round the teeth). seams: also return the bricks of the seams between the parts (difference of the two nearest parts, m).
 */
export function boneField(parts, { h = 0.001, band = 0.003, join = 0.003, soft = 0.001, dome = null, add = null, seams = false, thin = 0, roundingLimit = Infinity } = {}) {
  const wide = 0.008, lo = [9, 9, 9], hi = [-9, -9, -9], list = parts.map((p) => rounded(p, 2, roundingLimit)), boxes = list.map((p) => box(p.points))
  for (const b of boxes) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], b.lo[k]); hi[k] = max(hi[k], b.hi[k]) }
  for (let k = 0; k < 3; k++) lo[k] = (floor(lo[k] / h / 8) - 1) * h * 8
  const size = hi.map((v, k) => ceil((v - lo[k]) / h / 8) + 1), n = size.map((v) => 8 * v + 1), all = n[0] * n[1] * n[2]; let d = new Float32Array(all).fill(wide); const one = seams && new Float32Array(all).fill(wide), two = seams && new Float32Array(all).fill(wide)
  list.forEach((p, i) => {
    const from = boxes[i].lo.map((v, k) => max(0, floor((v - wide - lo[k]) / h) - 1)), m = boxes[i].hi.map((v, k) => min(n[k], ceil((v + wide - lo[k]) / h) + 2) - from[k])
    const part = distanceGrid(p.points, p.triangles, { lo: from.map((v, k) => lo[k] + v * h), n: m, h, band: wide, gaps: true })
    for (let z = 0; z < m[2]; z++) for (let y = 0; y < m[1]; y++) for (let x = 0; x < m[0]; x++) {
      const at = x + from[0] + n[0] * (y + from[1] + n[1] * (z + from[2])), v = part[x + m[0] * (y + m[1] * z)], q = max(0, join - abs(v - d[at])); d[at] = min(v, d[at]) - (q * q) / (4 * join)
      if (seams) { if (v < one[at]) { two[at] = one[at]; one[at] = v } else if (v < two[at]) two[at] = v }
    }
  })
  const place = (at) => [lo[0] + (at % n[0]) * h, lo[1] + (floor(at / n[0]) % n[1]) * h, lo[2] + floor(at / n[0] / n[1]) * h], raw = d
  // Smoothing takes from sharp edges. A small outward step in each zone gives the volume back.
  const keep = (f, zone) => { let want = 0; for (let i = 0; i < all; i++) if (raw[i] < 0 && zone(i)) want++; let a = -0.002, b = 0.002; for (let r = 0; r < 14; r++) { const c = (a + b) / 2; let have = 0; for (let i = 0; i < all; i++) if (f[i] < c && zone(i)) have++; if (have < want) a = c; else b = c } return [(a + b) / 2, want] }
  const fine = gauss(raw, n, soft / h), [c0, v0] = keep(fine, () => true), report = { volume: (v0 * h ** 3 * 1e6).toFixed(0), out: [(1000 * c0).toFixed(2)] }
  d = fine.map((v) => v - c0)
  if (dome) { const g = shell(raw, { lo, h, n }, dome); for (let i = 0; i < all; i++) { const p = place(i), w = dome.weight(p); if (w > 0) { const v = g(p); d[i] += w * (max(-wide, min(wide, v)) - d[i]) } } }
  if (thin) for (let i = 0; i < all; i++) d[i] = min(d[i], abs(raw[i]) - thin)
  if (add) for (let i = 0; i < all; i++) if (d[i] < wide) d[i] = add(place(i), d[i])
  const body = packBricks(d, { lo, h, band, size }); body.report = report
  if (seams) { const s = new Float32Array(all); for (let i = 0; i < all; i++) s[i] = abs(d[i]) < 0.0025 ? max(0, two[i] - one[i]) : band; const g = gauss(s, n, 0.7); body.seams = packBricks(g, { lo, h, band, size }, (low) => low < 0.0012) }
  return body
}
