// The broad back muscle (latissimus) when the arm moves. Its cells followed the nearest bone, so a raised arm stretched three cells at the armpit and left the rest of the muscle at its place.
// Here the whole muscle takes part: each corner goes a share of the way of the end on the arm bone, 0 at the spine and the crest of the pelvis, 1 at the arm bone, so each fibre gets longer by the
// same factor over its whole length. The corners stay outside the ribs. Plain numbers, no renderer. Check: scripts/layers/back-check.mjs. Record: docs/people-body/body-sdf.md.
import CHEST from './ana-chest.json' with { type: 'json' }
import { boneIndex } from './layer-rig.js'

/** Right side at rest, m. end: on the front of the arm bone. from: the line on the spine and the crest of the pelvis where the fibres start (height, side). */
export const BACK = { end: [-0.006, 1.333, 0.177], from: [[1.262, 0], [0.968, 0], [1.048, 0.085], [1.052, 0.14]] }
export const OVER = 0.03 // the middle of the muscle lies so much over the bone, in parts of the ellipse (about 6 mm)
const TRUNK = new Set([boneIndex('pelvis'), boneIndex('chest'), ...Array.from({ length: 24 }, (_, i) => boneIndex('v:' + (i + 1))), ...Array.from({ length: 23 }, (_, i) => boneIndex('d:' + (i + 1)))])
const MIDDLE = [-0.07, 1.10, 0.05] // the middle of the line where the fibres start
export const GRID = { NY: 8, NA: 9, LOW: 1.04, DY: 0.03, DA: 0.3 }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const toLine = (y, z, line) => { let d = 9; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((y - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(y - a[0] - t * u, z - a[1] - t * v)) } return d }
/** The share of the way of the arm bone: 0 where the fibre starts, 1 at its end. p: right side. */
export function shareOfWay([x, y, z]) { const o = toLine(y, Math.max(0, z), BACK.from), e = Math.hypot(x - BACK.end[0], y - BACK.end[1], z - BACK.end[2]); return o / (o + e) }

/** The muscle and its broad tendon at the spine and the pelvis get their own corners, so that the chest, the back and the belly do not go with them. data: ana-body-muscles.bin as readHeadSdf() gives it. -> the same data with more corners, and `own`: the numbers of the bricks. */
export function ownCorners({ muscles, a }) {
  const { corner, cell, bone, share } = a, at = (name) => { const g = muscles.groups.find((q) => q.name === name); return Array.from({ length: g.count }, (_, i) => g.first + i) }, plate = (n) => { const c = 3 * cell[8 * n]; return corner[c] < 0.03 && corner[c + 1] > 0.93 && corner[c + 1] < 1.27 && Math.abs(corner[c + 2]) < 0.11 }
  const own = [...at('broad back'), ...at('sinew trunk').filter(plate)], mine = new Set(own), used = new Set(); for (let n = 0; n < cell.length / 8; n++) if (!mine.has(n)) for (let k = 0; k < 8; k++) used.add(cell[8 * n + k])
  const twin = new Map(), cells = cell.slice(), first = corner.length / 3; for (const n of own) for (let k = 0; k < 8; k++) { const c = cell[8 * n + k]; if (!used.has(c)) continue; if (!twin.has(c)) twin.set(c, first + twin.size); cells[8 * n + k] = twin.get(c) }
  const more = (l, w) => { const out = new l.constructor(l.length + w * twin.size); out.set(l); let o = l.length; for (const c of twin.keys()) { out.set(l.subarray(w * c, w * c + w), o); o += w } return out }
  return { muscles, own, a: { ...a, corner: more(corner, 3), bone: more(bone, 8), share: more(share, 4), cell: cells } }
}

/** own: the bricks, from ownCorners(). cell: 8 corners for each brick. rest: corners of one side at rest, 3 numbers each. bones, shares: 4 for each corner, what carries it; here only pelvis, spine and chest count, the rest goes to the chest. side: 1 right, -1 left. -> move(M, placed, from): 4 numbers for each corner in `placed`. */
export function broadBack({ own: bricks, cell, rest, bones, shares, side }) {
  const list = [...new Set(bricks.flatMap((n) => [...cell.subarray(8 * n, 8 * n + 8)]))], P = list.map((i) => [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]), W = P.map(([x, y, z]) => shareOfWay([x, y, side * z])), end = [BACK.end[0], BACK.end[1], side * BACK.end[2]], chest = 12 * boneIndex('chest'), arm = 12 * boneIndex('humerus', side < 0 ? 1 : 0)
  // The back as a surface: seen from above an ellipse (its middle where the sheet is widest, two radii by least squares), and for each height and angle how far the middle of the sheet lies from it.
  const on = P.filter(([, y], k) => W[k] < 0.6 && y > 1.08), broad = [...on].sort((a, b) => Math.abs(b[2]) - Math.abs(a[2])).slice(0, Math.ceil(on.length / 12)), mid = broad.reduce((t, p) => t + p[0], 0) / broad.length
  let xx = 0, xz = 0, zz = 0, sx = 0, sz = 0; for (const [x, , z] of on) { const u = (x - mid) ** 2, v = z * z; xx += u * u; xz += u * v; zz += v * v; sx += u; sz += v }
  const det = xx * zz - xz * xz, a = Math.sqrt((sx * zz - sz * xz) / det), c = Math.sqrt((sz * xx - sx * xz) / det), ring = (x, z) => Math.hypot(a * (x - mid), c * z), angle = (x, z) => Math.atan2(c * Math.abs(z), a * (mid - x))
  const { NY, NA, LOW, DY, DA } = GRID, sum = new Float32Array(NY * NA), many = new Float32Array(NY * NA), cellOf = (y, t) => [Math.min(NY - 1.001, Math.max(0, (y - LOW) / DY)), Math.min(NA - 1.001, Math.max(0, t / DA))]
  P.forEach(([x, y, z], k) => { if (W[k] > 0.6 || y > LOW + DY * NY) return; const [i, j] = cellOf(y, angle(x, z)), r = ring(x, z); for (const [p, u] of [[Math.floor(i), 1 - (i % 1)], [Math.floor(i) + 1, i % 1]]) for (const [q, v] of [[Math.floor(j), 1 - (j % 1)], [Math.floor(j) + 1, j % 1]]) { sum[p * NA + q] += u * v * r; many[p * NA + q] += u * v } })
  const table = Float32Array.from(sum, (v, k) => (many[k] > 0.5 ? v / many[k] : 0)); for (let n = 0; n < 30 && table.some((v) => !v); n++) { const was = table.slice(); for (let i = 0; i < NY; i++) for (let j = 0; j < NA; j++) if (!was[i * NA + j]) { let v = 0, m = 0; for (const [p, q] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) if (p >= 0 && p < NY && q >= 0 && q < NA && was[p * NA + q]) { v += was[p * NA + q]; m++ } if (m) table[i * NA + j] = v / m } }
  const level = (y, t) => { const [i, j] = cellOf(y, t), p = Math.floor(i) * NA + Math.floor(j), u = i % 1, v = j % 1; return (table[p] * (1 - v) + table[p + 1] * v) * (1 - u) + (table[p + NA] * (1 - v) + table[p + NA + 1] * v) * u }
  const carry = new Uint16Array(5 * list.length), part = new Float32Array(5 * list.length); list.forEach((i, n) => { let left = 1, h = 5 * n; const all = [0, 1, 2, 3].reduce((t, k) => t + shares[4 * i + k], 0); for (let k = 0; k < 4; k++) if (shares[4 * i + k] && TRUNK.has(bones[4 * i + k])) { carry[h] = 12 * bones[4 * i + k]; left -= part[h++] = shares[4 * i + k] / all } if (left > 1e-4) { carry[h] = chest; part[h] = left } })
  const own = P.map(([x, y, z]) => ring(x, z) - level(y, angle(x, z))), blade = 12 * boneIndex('scapula', side < 0 ? 1 : 0), tips = new Float32Array(3 * CHEST.blade.length), out = { list, share: W, ring: { mid, x: 1 / a, z: 1 / c } }
  // Rest anatomy shared by the reference below and broad-back-gpu.js.
  const middle = [MIDDLE[0], MIDDLE[1], side * MIDDLE[2]]
  out.sheet = { side, end, middle, arm, chest, blade, mid, a, c, table, own, carry, part }
  out.move = (M, placed, from = 0) => {
    // The way of the end of the muscle, seen from the chest (rows of a turn, size k).
    const w = [0, 4, 8].map((r) => M[arm + r] * end[0] + M[arm + r + 1] * end[1] + M[arm + r + 2] * end[2] + M[arm + r + 3] - M[chest + r + 3]), k2 = M[chest] ** 2 + M[chest + 4] ** 2 + M[chest + 8] ** 2, way = [0, 1, 2].map((q) => (M[chest + q] * w[0] + M[chest + 4 + q] * w[1] + M[chest + 8 + q] * w[2]) / k2 - end[q])
    const moved = smooth(0.005, 0.04, Math.hypot(...way)); if (!moved) return // the arm hangs: the shape of the tissue stays
    const thin = Math.min(1.2, Math.max(0.6, Math.hypot(...end.map((v, q) => v - middle[q])) / Math.hypot(...end.map((v, q) => v + way[q] - middle[q])))) // longer means thinner: the same volume
    CHEST.blade.forEach(([x, y, z], n) => { const q = [0, 4, 8].map((r) => M[blade + r] * x + M[blade + r + 1] * y + M[blade + r + 2] * side * z + M[blade + r + 3] - M[chest + r + 3]), p = [0, 1, 2].map((k) => (M[chest + k] * q[0] + M[chest + 4 + k] * q[1] + M[chest + 8 + k] * q[2]) / k2); tips[3 * n] = p[1]; tips[3 * n + 1] = angle(p[0], p[2]); tips[3 * n + 2] = ring(p[0], p[2]) })
    for (let i = 0; i < list.length; i++) {
      const s = W[i], keep = moved * smooth(0.02, 0.2, s); if (!keep) continue
      const p = P[i]; let x = p[0] + s * way[0], z = p[2] + s * way[2]; const y = p[1] + s * way[1], t = angle(x, z), r = ring(x, z), hold = 1 - smooth(0.5, 0.85, s)
      // On the back it keeps its height over the ribs of the new place, and lies on the shoulder blade when that comes out.
      let to = level(y, t); if (hold) for (let n = 0; n < tips.length; n += 3) { const e = y - tips[n]; if (e > 0.04 || e < -0.04) continue; const d = e * e + ((t - tips[n + 1]) * 0.1) ** 2; if (d < 0.0016) to = Math.max(to, to + (tips[n + 2] + OVER - to) * smooth(0.0016, 0.0002, d)) }
      const f = 1 + (hold * (Math.max(0.3, to + thin * own[i]) - r)) / Math.max(r, 0.2); x = mid + (x - mid) * f; z *= f
      const o = 4 * (from + list[i])
      for (let q = 0; q < 3; q++) { let v = 0; for (let h = 5 * i; h < 5 * i + 5 && part[h]; h++) { const m = carry[h] + 4 * q; v += part[h] * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]) } placed[o + q] += keep * (v - placed[o + q]) }
    }
  }
  return out
}
