// The head of Ana for the bake of her face muscles and its checks: the same face as the app (scripts/layers/ana-face.mjs), skull and jaw bone as stored distance
// (public/characters/ana-head-bones.bin), her own teeth and eyeballs. Frame: metres at rest, x forward, y up, z to her right. cm: the frame of docs/studies/faces/muscles.json.
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { ANA_FACE } from '../layers/ana-face.mjs'
registerHooks({ resolve: (s, c, next) => next(s.split('?')[0], c), load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') ? 'module' : c.format }) })
export const root = new URL('../../', import.meta.url)
export const get = (f) => { const b = readFileSync(new URL(f, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const { Face, unpack } = await import(new URL('docs/studies/faces/face.js', root)), { heal } = await import(new URL('docs/studies/faces/hair.js', root)), { readHeadSdf } = await import(new URL('src/engine/characters/skin-shell.js', root))
const { hypot, floor, min, max } = Math
export const newFace = () => { const f = new Face(unpack(get('docs/studies/faces/face.bin')), unpack(get('docs/studies/faces/ana.bin')), ANA_FACE); f.openLook = true; heal(f); f.pose(); return f }
export const face = newFace(), a = face.common.a, n = face.n
export const id = (i) => (i < n ? i : a.dup[i - n])
/** Triangles of the outside of the skin (not mouth, not lashes). */
export const outer = []; for (let t = 0; t < a.tri.length; t += 3) { const q = [0, 1, 2].map((k) => id(a.tri[t + k])); if (!q.some((i) => a.part[i])) outer.push(...q) }
/** The same with the lining of lips and cheeks, for the check: at the line between the lips the outside alone has an edge, and no side there. */
export const lined = []; for (let t = 0; t < a.tri.length; t += 3) { const q = [0, 1, 2].map((k) => id(a.tri[t + k])); if (!q.some((i) => a.part[i] > 1)) lined.push(...q) }
const file = await readHeadSdf(get('public/characters/ana-head-bones.bin')), body = (k) => file.bodies.find((b) => b.name === k)
export const bodies = { cranium: body('cranium'), mandible: body('mandible'), neck: file.bodies.filter((b) => b.name.startsWith('neck')) }
/** Distance to a stored bone; farther than its band the band itself. */
export function near(name, p) { // readBricks() of brick-sdf.js without arrays: some million calls
  const b = bodies[name], [sx, sy, sz] = b.size, gx = (p[0] - b.lo[0]) / b.h, gy = (p[1] - b.lo[1]) / b.h, gz = (p[2] - b.lo[2]) / b.h, cx = max(0, min(sx - 1, floor(gx / 8))), cy = max(0, min(sy - 1, floor(gy / 8))), cz = max(0, min(sz - 1, floor(gz / 8))), id = b.map[cx + sx * (cy + sy * cz)]
  if (id < 2) return id ? -b.band : b.band
  const v = b.kept[id - 2], x = max(0, min(8, gx - 8 * cx)), y = max(0, min(8, gy - 8 * cy)), z = max(0, min(8, gz - 8 * cz)), i = min(7, floor(x)), j = min(7, floor(y)), k = min(7, floor(z)), f = x - i, g = y - j, h = z - k, o = i + 9 * (j + 9 * k)
  return (((v[o] * (1 - f) + v[o + 1] * f) * (1 - g) + (v[o + 9] * (1 - f) + v[o + 10] * f) * g) * (1 - h) + ((v[o + 81] * (1 - f) + v[o + 82] * f) * (1 - g) + (v[o + 90] * (1 - f) + v[o + 91] * f) * g) * h) * b.band / 127
}
export const M = face.person.hard
export const place = (p, s = 0) => [0, 1, 2].map((k) => M[k][0] * (s ? -p[0] : p[0]) + M[k][1] * p[1] + M[k][2] * p[2] + M[k][3])
/** Teeth: her own, as points of their surface; jaw 1: on the jaw bone. */
export const teeth = []; for (let i = 0; i < a.hardKind.length; i++) if (!(a.hardKind[i] & 1)) { const v = [0, 1, 2].map((k) => a.hard[3 * i + k] / 1000); teeth.push({ p: M.map((m) => m[0] * v[0] + m[1] * v[1] + m[2] * v[2] + m[3]), jaw: a.hardJaw[i] > 128 ? 1 : 0 }) }
const cell = 0.004, code = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, key = (p) => code(floor(p[0] / cell), floor(p[1] / cell), floor(p[2] / cell))
const grid = (points) => { const g = new Map(); points.forEach((p, i) => { const k = key(p); g.has(k) ? g.get(k).push(i) : g.set(k, [i]) }); return g }
const toothGrid = grid(teeth.map((t) => t.p))
const T0 = [0, 1, 2].map((k) => min(...teeth.map((t) => t.p[k])) - 0.006), T1 = [0, 1, 2].map((k) => max(...teeth.map((t) => t.p[k])) + 0.006)
export function tooth(p, reach = 0.006) { let best = reach, jaw = 0; for (let k = 0; k < 3; k++) if (p[k] < T0[k] || p[k] > T1[k]) return [best, 0]; const c = p.map((v) => floor(v / cell)); for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) for (let z = -2; z < 3; z++) for (const i of toothGrid.get(code(c[0] + x, c[1] + y, c[2] + z)) ?? []) { const q = teeth[i].p, d = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d < best) { best = d; jaw = teeth[i].jaw } } return [best, jaw] }
export const eye = (p, f = face) => min(...f.eyes.map((e) => hypot(p[0] - e.at[0], p[1] - e.at[1], p[2] - e.at[2]) - e.r))
/** The hard things under the muscles: { d, jaw } the nearest of skull, jaw bone and teeth. */
export function hard(p) { const c = near('cranium', p), m = near('mandible', p), [t, j] = tooth(p), l = [[c, 0], [m, 1], [t - 0.0006, j]].sort((x, y) => x[0] - y[0])[0]; return { d: l[0], jaw: l[1], c, m, t } }
/** Nearest place on a surface of triangles, with the sign of its side. */
export class Surface {
  constructor(points, triangles, size = 0.006) {
    this.P = points; this.T = triangles; this.size = size; this.g = new Map(); const N = (this.N = new Float64Array(points.length))
    for (let t = 0; t < triangles.length; t += 3) {
      const [A, B, C] = [0, 1, 2].map((k) => 3 * triangles[t + k]), at = (o) => [points[o], points[o + 1], points[o + 2]], p = [at(A), at(B), at(C)], lo = [0, 1, 2].map((k) => floor(min(p[0][k], p[1][k], p[2][k]) / size)), hi = [0, 1, 2].map((k) => floor(max(p[0][k], p[1][k], p[2][k]) / size))
      const e = p[1].map((v, k) => v - p[0][k]), f = p[2].map((v, k) => v - p[0][k]), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const o of [A, B, C]) for (let k = 0; k < 3; k++) N[o + k] += c[k]
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = (x + 500) * 1048576 + (y + 500) * 1024 + z + 500; this.g.has(k) ? this.g.get(k).push(t) : this.g.set(k, [t]) }
    }
    for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
  }
  /** { d: signed (outside +), p, n, t: triangle, w: shares of its corners } or null when nothing is within reach. keep(t): which triangles. */
  nearest(p, reach = 0.03, keep = null) {
    const { P, T, N, size } = this, c = p.map((v) => floor(v / size)), R = Math.ceil(reach / size); let best = reach * reach, hit = null; const seen = new Set()
    for (let r = 0; r <= R; r++) {
      if (hit && ((r - 1) * size) ** 2 > best) break
      for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) {
        if (max(Math.abs(x), Math.abs(y), Math.abs(z)) !== r) continue
        for (const t of this.g.get((c[0] + x + 500) * 1048576 + (c[1] + y + 500) * 1024 + c[2] + z + 500) ?? []) {
          if (seen.has(t)) continue; seen.add(t); if (keep && !keep(t)) continue
          const w = shares(p, P, 3 * T[t], 3 * T[t + 1], 3 * T[t + 2]), q = [0, 1, 2].map((k) => w[0] * P[3 * T[t] + k] + w[1] * P[3 * T[t + 1] + k] + w[2] * P[3 * T[t + 2] + k]), d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2
          if (d < best) { best = d; hit = { t, w, p: q } }
        }
      }
    }
    if (!hit) return null
    const n = [0, 1, 2].map((k) => hit.w[0] * N[3 * T[hit.t] + k] + hit.w[1] * N[3 * T[hit.t + 1] + k] + hit.w[2] * N[3 * T[hit.t + 2] + k]), l = hypot(...n) || 1; hit.n = n.map((v) => v / l)
    const s = hit.n.reduce((q, v, k) => q + v * (p[k] - hit.p[k]), 0); hit.d = Math.sqrt(best) * (s < 0 ? -1 : 1); return hit
  }
}
/** Shares of the corners for the nearest place of a triangle (Ericson, Real-Time Collision Detection, 5.1.5). */
function shares(p, P, A, B, C) {
  const ab = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], ac = [P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]], ap = [p[0] - P[A], p[1] - P[A + 1], p[2] - P[A + 2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2]
  const d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return [1, 0, 0]
  const bp = [p[0] - P[B], p[1] - P[B + 1], p[2] - P[B + 2]], d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0]
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0] }
  const cp = [p[0] - P[C], p[1] - P[C + 1], p[2] - P[C + 2]], d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1]
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w] }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return [0, 1 - w, w] }
  const e = 1 / (va + vb + vc); return [1 - vb * e - vc * e, vb * e, vc * e]
}
