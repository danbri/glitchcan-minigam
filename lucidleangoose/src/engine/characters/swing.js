// The swing of soft tissue behind the bones: elastic waves in the tetrahedra of a tissue volume, held at the bones. No table of regions: how fast and how far a part swings follows from its depth, stiffness and mass.
//   rho u'' + a rho u' = div(mu grad(u + b u')) - rho (acceleration of the bones - change of gravity)
// u is in the world, one equation for x, y and z: a turned limb needs no other matrix. Not in it: constant volume (a part does not bulge) and tissue that gets stiffer when stretched (only a limit on the way).
// Values and record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { boneIndex } from './layer-rig.js'

/** Shear stiffness against small quick shifts, Pa, and density, kg/m3; damping a (1/s) and b (s); longest way as a part of the depth. */
export const SWING = Object.freeze({ bone: 40000, muscle: 10000, other: 700, dense: { bone: 1500, muscle: 1060, other: 940 }, a: 1.5, b: 0.0139, most: 0.35 })
const EDGE = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], STEPS = 120, ROUNDS = 24

/** file: what readHeadSdf gives for a tissue volume. */
export function createSwing(file, values = SWING) {
  const { a, volume } = file, P = a.node, T = a.tet, n = P.length / 3, tets = T.length / 4, index = volume.bones.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0))
  // Only nodes away from the bones move: they get a number, the others are -1.
  const free = new Int32Array(n).fill(-1), node = []; for (let i = 0; i < n; i++) if (!(a.firm[i] > 0)) { free[i] = node.length; node.push(i) }
  const N = node.length, mass = new Float64Array(N), soft = new Float64Array(tets), face = new Float64Array(6 * tets), near = Array.from({ length: N }, () => new Set())
  for (let t = 0; t < tets; t++) {
    const q = T.subarray(4 * t, 4 * t + 4), p = Array.from(q, (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]), e = [1, 2, 3].map((k) => p[k].map((v, c) => v - p[0][c]))
    const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], six = dot(e[0], cross(e[1], e[2])), vol = Math.abs(six) / 6
    const g = [cross(e[1], e[2]), cross(e[2], e[0]), cross(e[0], e[1])].map((v) => v.map((x) => x / six)); g.unshift([0, 1, 2].map((c) => -g[0][c] - g[1][c] - g[2][c]))
    const b = a.made[2 * t] / 255, m = a.made[2 * t + 1] / 255, mix = (v) => b * v.bone + m * v.muscle + (1 - b - m) * v.other; soft[t] = mix(values)
    for (const i of q) if (free[i] >= 0) mass[free[i]] += (mix(values.dense) * vol) / 4
    EDGE.forEach(([k, l], j) => { face[6 * t + j] = vol * dot(g[k], g[l]); const x = free[q[k]], y = free[q[l]]; if (x >= 0 && y >= 0) { near[x].add(y); near[y].add(x) } })
  }
  const start = new Uint32Array(N + 1); near.forEach((s, i) => { start[i + 1] = start[i] + s.size }); const to = new Uint32Array(start[N]), K = new Float64Array(start[N]), own = new Float64Array(N), at = near.map((s, i) => new Map([...s].sort((x, y) => x - y).map((j, k) => { to[start[i] + k] = j; return [j, start[i] + k] })))
  const slot = new Int32Array(12 * tets).fill(-1); for (let t = 0; t < tets; t++) EDGE.forEach(([k, l], j) => { const x = free[T[4 * t + k]], y = free[T[4 * t + l]]; if (x >= 0 && y >= 0) { slot[12 * t + 2 * j] = at[x].get(y); slot[12 * t + 2 * j + 1] = at[y].get(x) } })
  const deep = new Float32Array(n), bones = []; for (let i = 0; i < n; i++) if (free[i] < 0) bones.push(P[3 * i], P[3 * i + 1], P[3 * i + 2])
  for (const i of node) { let d = 1; for (let k = 0; k < bones.length; k += 3) d = Math.min(d, (P[3 * i] - bones[k]) ** 2 + (P[3 * i + 1] - bones[k + 1]) ** 2 + (P[3 * i + 2] - bones[k + 2]) ** 2); deep[i] = Math.sqrt(d) }
  const stretch = new Float64Array(n).fill(1)
  function fill() {
    K.fill(0); own.fill(0)
    for (let t = 0; t < tets; t++) { const s = (stretch[T[4 * t]] + stretch[T[4 * t + 1]] + stretch[T[4 * t + 2]] + stretch[T[4 * t + 3]]) / 4, m = soft[t] / (s * s); for (let j = 0; j < 6; j++) { const w = m * face[6 * t + j], x = free[T[4 * t + EDGE[j][0]]], y = free[T[4 * t + EDGE[j][1]]], k = slot[12 * t + 2 * j]; if (k >= 0) { K[k] += w; K[slot[12 * t + 2 * j + 1]] += w } if (x >= 0) own[x] -= w; if (y >= 0) own[y] -= w } }
  }
  fill()
  const list = () => new Float64Array(3 * N), u = list(), v = list(), old = list(), went = list(), kick = list(), base = list(), r = list(), z = list(), p = list(), q = list(), way = new Float32Array(3 * n); let fresh = true
  /** out = a mass x + b K x */
  function times(a, b, x, out) {
    for (let i = 0; i < N; i++) { const o = 3 * i, d = b * own[i] + a * mass[i]; let s0 = 0, s1 = 0, s2 = 0; for (let j = start[i], e = start[i + 1]; j < e; j++) { const k = K[j], c = 3 * to[j]; s0 += k * x[c]; s1 += k * x[c + 1]; s2 += k * x[c + 2] } out[o] = b * s0 + d * x[o]; out[o + 1] = b * s1 + d * x[o + 1]; out[o + 2] = b * s2 + d * x[o + 2] }
  }
  const dot = (x, y) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * y[i]; return s }
  function solve(h, big, stiff) { // (big M + stiff K) v' = M (v + kick) - h K (u + h/4 v): conjugate gradients from the speed before
    old.set(v); for (let i = 0; i < z.length; i++) z[i] = u[i] + 0.25 * h * v[i]; times(0, -h, z, r)
    for (let i = 0, o = 0; i < N; i++) for (let c = 0; c < 3; c++, o++) { v[o] += kick[o]; r[o] += mass[i] * v[o] }
    const whole = dot(r, r), turn = () => { for (let i = 0, o = 0; i < N; i++) { const d = 1 / (big * mass[i] + stiff * own[i]); for (let c = 0; c < 3; c++, o++) z[o] = r[o] * d } }
    times(big, stiff, v, q); for (let i = 0; i < r.length; i++) r[i] -= q[i]; turn(); p.set(z); let e = dot(r, z)
    for (let k = 0; k < ROUNDS && dot(r, r) > 1e-4 * whole && e > 0; k++) { times(big, stiff, p, q); const s = e / dot(p, q); for (let i = 0; i < v.length; i++) { v[i] += s * p[i]; r[i] -= s * q[i] } turn(); const f = dot(r, z), g = f / e; e = f; for (let i = 0; i < p.length; i++) p[i] = z[i] + g * p[i] }
    for (let i = 0; i < u.length; i++) u[i] += 0.5 * h * (old[i] + v[i])
  }
  const calm = () => { u.fill(0); v.fill(0); way.fill(0); fresh = true }
  return {
    nodes: n, deep, calm,
    /** How far each node swings from its place, m, at the size of the rest pose. */
    way,
    /** Another body: how many times deeper its soft tissue is at each node, 1 for the body of the file. */
    deeper(by) { stretch.set(by); fill() },
    /** palette: 12 numbers for each matrix of layerRig, in the world. first: the bones jump to this pose. steps: solves for each second; fewer on a slow device (quick parts then swing a little slower). */
    follow(time, palette, first = false, steps = STEPS) {
      const unit = 1 / Math.hypot(palette[0], palette[4], palette[8]); if (first) calm(); if (!first && !(time > 0)) return
      const sub = Math.max(1, Math.round(time * steps)), h = time / sub
      for (let i = 0; i < N; i++) {
        const j = node[i], x = P[3 * j], y = P[3 * j + 1], zz = P[3 * j + 2], b = [0, 0, 0], up = [0, 0, 0]
        for (let k = 4 * j; k < 4 * j + 4; k++) { const s = a.share[k] * unit; if (s > 0) for (let c = 0, m = 12 * index[a.bone[k]]; c < 3; c++, m += 4) { b[c] += s * (palette[m] * x + palette[m + 1] * y + palette[m + 2] * zz + palette[m + 3]); up[c] += s * palette[12 * index[a.bone[k]] + 4 + c] } }
        // The rest shape is that of a standing person: her weight is in it. Only the change of direction acts. The first step has no speed before it: the bones begin at this speed.
        for (let c = 0, o = 3 * i; c < 3; c++, o++) { if (!first) { const now = (b[c] - base[o]) / time; kick[o] = (fresh ? 0 : (went[o] - now) / sub) + h * 9.81 * (up[c] - (c === 1 ? 1 : 0)); went[o] = now } base[o] = b[c] }
      }
      if (first) return
      fresh = false; for (let k = 0; k < sub; k++) solve(h, 1 + h * values.a, h * values.b + (h * h) / 4)
      // The way comes near `most` of the depth and never goes past it.
      for (let i = 0; i < N; i++) { const o = 3 * i, j = node[i], l = Math.hypot(u[o], u[o + 1], u[o + 2]), m = values.most * deep[j] * stretch[j], s = l > 1e-9 ? (m * Math.tanh(l / Math.max(m, 1e-9))) / l : 0; way[3 * j] = s * u[o]; way[3 * j + 1] = s * u[o + 1]; way[3 * j + 2] = s * u[o + 2] }
    },
  }
}
