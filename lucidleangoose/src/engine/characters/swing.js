// The swing of soft tissue behind the bones: elastic waves in the tetrahedra of a tissue volume, held at the bones. No table of regions: how fast and how far a part swings follows from its depth, stiffness and mass.
//   rho u'' + a rho u' = div(mu grad(u + b u')) - rho (acceleration of the bones - change of gravity)
// u is in the world, one equation for x, y and z: a turned limb needs no other matrix. Not in it: constant volume (a part does not bulge) and tissue that gets stiffer when stretched (only a limit on the way).
// It runs in a compute shader (swing-gpu.js). Here: the tables for it, and the same steps in JavaScript as the reference for the checks.
// Values and record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { boneIndex } from './layer-rig.js'

/** Shear stiffness against small quick shifts, Pa, and density, kg/m3; damping a (1/s) and b (s); longest way as a part of the depth. */
export const SWING = Object.freeze({ bone: 40000, muscle: 4400, contracted: 10000, other: 590, dense: { bone: 1500, muscle: 1060, other: 940 }, a: 4, b: 0.0075, most: 0.35 })
// A fraction of the tensile extension of a binding edge is carried by
// the tissue. The remainder slides with the underlay. Limit the source
// to small strain near a joint. These are estimates, not fitted material data.
export const TENSION = .35, LINEAR_RANGE = .20
// Rest length of the exterior tensile component only. The SDF, bone
// bindings, tetrahedral masses and shear stiffness remain unchanged.
export function surfaceScale(value) {
  if(!Number.isFinite(value) || value<.95 || value>1)throw RangeError('Surface rest scale must be between 0.95 and 1')
  return value
}
/** Steps in a second, most steps for one picture, and rounds of a step (even). The rounds need no sum over all nodes, which a shader does badly: Chebyshev's iteration between the least and the greatest eigenvalue. */
export const STEPS = 120, MOST = 6, ROUNDS = 12
const EDGE = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]

/** The numbers of the steps for a picture of `time` seconds, the same for shader and reference. span: from swingTables. */
export function stepsOf(time, { a, b }, span) {
  const sub = Math.min(MOST, Math.max(1, Math.round(time * STEPS))), h = time / sub, big = 1 + h * a, stiff = h * b + (h * h) / 4, [low, high, ratio] = span, l0 = low * Math.min(1, ratio / (stiff / big)), rho = (high - l0) / (high + l0), w = [1]
  for (let k = 1; k < ROUNDS; k++) w.push(k === 1 ? 1 / (1 - (rho * rho) / 2) : 1 / (1 - (rho * rho * w[k - 1]) / 4))
  return { sub, h, big, stiff, gain: 2 / (l0 + high), w }
}
/** The tables. file: what readHeadSdf gives for a tissue volume. */
export function swingTables(file, values = SWING, material = null) {
  const { a, volume } = file, P = a.node, T = a.tet, n = P.length / 3, tets = T.length / 4, index = volume.bones.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0))
  // Only free nodes participate in the relative wave solve. The bulk
  // solve also moves attached nodes. Account for both in the motion field.
  const free = new Int32Array(n).fill(-1), node = []; for (let i = 0; i < n; i++) if (!(a.firm[i] > 0)) { free[i] = node.length; node.push(i) }
  const N = node.length, fullMass = new Float64Array(n), soft = new Float64Array(tets), face = new Float64Array(6 * tets), near = Array.from({ length: N }, () => new Set())
  for (let t = 0; t < tets; t++) {
    const q = T.subarray(4 * t, 4 * t + 4), p = Array.from(q, (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]), e = [1, 2, 3].map((k) => p[k].map((v, c) => v - p[0][c]))
    const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], six = dot(e[0], cross(e[1], e[2])), vol = Math.abs(six) / 6
    const g = [cross(e[1], e[2]), cross(e[2], e[0]), cross(e[0], e[1])].map((v) => v.map((x) => x / six)); g.unshift([0, 1, 2].map((c) => -g[0][c] - g[1][c] - g[2][c]))
    const b = a.made[2 * t] / 255, m = a.made[2 * t + 1] / 255, mix = (v) => b * v.bone + m * v.muscle + (1 - b - m) * v.other; soft[t] = mix(values)
    for (const i of q) fullMass[i] += (mix(values.dense) * vol) / 4
    EDGE.forEach(([k, l], j) => { face[6 * t + j] = vol * dot(g[k], g[l]); const x = free[q[k]], y = free[q[l]]; if (x >= 0 && y >= 0) { near[x].add(y); near[y].add(x) } })
  }
  const mass = Float64Array.from(node, i => fullMass[i])
  const start = new Uint32Array(N + 1); near.forEach((s, i) => { start[i + 1] = start[i] + s.size }); const to = new Uint32Array(start[N]), K = new Float64Array(start[N]), own = new Float64Array(N), at = near.map((s, i) => new Map([...s].sort((x, y) => x - y).map((j, k) => { to[start[i] + k] = j; return [j, start[i] + k] })))
  // Mark actual boundary edges in both directions. A chord between
  // two exterior vertices can run inside the volume and must stay free.
  const shell = new Uint8Array(to.length)
  for(let f=0;f<(a.skin?.length??0);f+=3)for(let k=0;k<3;k++){
    const i=free[a.skin[f+k]], j=free[a.skin[f+(k+1)%3]]
    if(i<0 || j<0)continue
    shell[at[i].get(j)]=shell[at[j].get(i)]=1
  }
  const slot = new Int32Array(12 * tets).fill(-1); for (let t = 0; t < tets; t++) EDGE.forEach(([k, l], j) => { const x = free[T[4 * t + k]], y = free[T[4 * t + l]]; if (x >= 0 && y >= 0) { slot[12 * t + 2 * j] = at[x].get(y); slot[12 * t + 2 * j + 1] = at[y].get(x) } })
  const deep = new Float32Array(n), bones = []; for (let i = 0; i < n; i++) if (free[i] < 0) bones.push(P[3 * i], P[3 * i + 1], P[3 * i + 2])
  for (const i of node) { let d = 1; for (let k = 0; k < bones.length; k += 3) d = Math.min(d, (P[3 * i] - bones[k]) ** 2 + (P[3 * i + 1] - bones[k + 1]) ** 2 + (P[3 * i + 2] - bones[k + 2]) ** 2); deep[i] = Math.sqrt(d) }
  const stretch = new Float64Array(n).fill(1)
  // Assemble the passive stiffness once, plus the contribution of each
  // muscle group at full activation. Each tet contributes both halves of
  // each edge and its diagonal, including edges ending at a fixed bone.
  const regional = 2 * volume.groups.length
  const { muscles = regional, families } = material ?? {}
  if (families && families.start.length !== tets) throw Error('Mismatched wave material')
  const rest = new Float64Array(N + K.length), changes = []
  function fill() {
    rest.fill(0)
    const groups = Array.from({ length: muscles }, () => new Map())
    for (let t = 0; t < tets; t++) {
      const s = (stretch[T[4*t]] + stretch[T[4*t+1]] + stretch[T[4*t+2]] + stretch[T[4*t+3]]) / 4
      // Use the same fractions as active stress, once per tet. The
      // shear modulus is scalar so only the lane and share enter here.
      const first = families?.start[t], data = families?.data
      const group = a.group[t] < regional ? groups[a.group[t]] : null
      const rise = ((values.contracted ?? values.muscle) - values.muscle) * a.made[2*t+1] / 255
      const add = (i, w) => {
        rest[i] += soft[t] * w
        if (!rise) return
        if (first) {
          for (let j = 0; j < data[first]; j++) {
            const row = first + 1 + 5*j, lane = groups[data[row]]
            lane.set(i, (lane.get(i) ?? 0) + rise * data[row+1] * w)
          }
        } else if (group) group.set(i, (group.get(i) ?? 0) + rise * w)
      }
      for (let j = 0; j < 6; j++) {
        const w = face[6*t+j] / (s*s), x = free[T[4*t+EDGE[j][0]]], y = free[T[4*t+EDGE[j][1]]]
        const k = 12*t+2*j
        if (slot[k] >= 0) { add(N + slot[k], w); add(N + slot[k+1], w) }
        if (x >= 0) add(x, -w)
        if (y >= 0) add(y, -w)
      }
    }
    groups.forEach((g, i) => { changes[i] = { at: Uint32Array.from(g.keys()), value: Float64Array.from(g.values()) } })
  }
  const times = (big, stiff, x, y) => { for (let i = 0; i < N; i++) { let t = (stiff * own[i] + big * mass[i]) * x[i]; for (let j = start[i]; j < start[i + 1]; j++) t += stiff * K[j] * x[to[j]]; y[i] = t / (big * mass[i] + stiff * own[i]) } }
  /** Least and greatest eigenvalue of the matrix of a step of 1 / STEPS over its diagonal (about, by powers), and stiff / big of that step. */
  function spanOf() {
    const h = 1 / STEPS, big = 1 + h * values.a, stiff = h * values.b + (h * h) / 4, y = new Float64Array(N), length = (v) => Math.sqrt(v.reduce((s, q) => s + q * q, 0)), run = (rounds, top) => { let x = Float64Array.from({ length: N }, (_, i) => Math.sin(12.9898 * i + 1)), l = 1; for (let k = 0; k < rounds; k++) { times(big, stiff, x, y); if (top) for (let i = 0; i < N; i++) y[i] = top * x[i] - y[i]; const n = length(y); l = n / length(x); for (let i = 0; i < N; i++) x[i] = y[i] / n } return l }
    const high = 1.05 * run(80, 0); return [high - run(80, high), high, stiff / big]
  }
  function rebuild() {
    fill()
    const temp = new Float64Array(rest.length)
    const bounds = (level) => {
      swingStiffness({ rest, changes }, new Float32Array(changes.length).fill(level), temp)
      own.set(temp.subarray(0, N)); K.set(temp.subarray(N))
      return spanOf()
    }
    const active = bounds(1), passive = bounds(0)
    return [Math.min(active[0], passive[0]), Math.max(active[1], passive[1]), passive[2]]
  }
  return { nodes: n, N, node, free, index, mass, fullMass, faces: a.skin, own, start, to, shell, K, rest, changes, deep, stretch, values, place: P, bone: a.bone, share: a.share, span: rebuild(), deeper(by) { stretch.set(by); this.span = rebuild() } }
}

/** Shared CPU/GPU assembly. Only muscle shear depends on the current work.
 * Rebuild from rest every time so releasing a muscle leaves no residual tension. */
export function swingStiffness({ rest, changes }, work, out) {
  out.set(rest)
  if (work) for (let g = 0; g < changes.length; g++) {
    const level = Math.min(1, work[g])
    if (!(level > 0)) continue
    const { at, value } = changes[g]
    for (let j = 0; j < at.length; j++) out[at[j]] += level * value[j]
  }
  return out
}
/** The same steps as the shader, in JavaScript: for checks. */
export function createSwing(file, values = SWING, material = null) {
  const T = swingTables(file, values, material), { N, node, mass, own, start, to, K, deep, stretch, index } = T, list = () => new Float64Array(3 * N), u = list(), v = list(), went = list(), kick = list(), base = list(), r = list(), z = list(), q = list(), way = new Float32Array(3 * T.nodes); let fresh = true, x = list(), y = list()
  const coefficients = new Float64Array(T.rest.length)
  /** out = a mass x + b K x */
  function times(a, b, x, out) { for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) { let s = (b * own[i] + a * mass[i]) * x[3 * i + c]; for (let j = start[i]; j < start[i + 1]; j++) s += b * K[j] * x[3 * to[j] + c]; out[3 * i + c] = s } }
  let restScale=1
  const pull = list()
  // Edge length is invariant under any common rigid motion. Drive only
  // tensile links, leaving the full implicit stiffness operator intact.
  function tension() {
    pull.fill(0)
    const p=T.place
    for(let i=0;i<N;i++)for(let j=start[i];j<start[i+1];j++){
      const e=to[j]
      if(e<=i || K[j]>=0)continue
      const a=3*node[i], b=3*node[e], u=3*i, v=3*e
      const dx=base[v]-base[u], dy=base[v+1]-base[u+1], dz=base[v+2]-base[u+2]
      const l2=dx*dx+dy*dy+dz*dz
      const r2=(p[b]-p[a])**2+(p[b+1]-p[a+1])**2+(p[b+2]-p[a+2])**2
      const scale=T.shell[j]?restScale:1
      if(l2<=r2*scale*scale)continue
      const r=scale*Math.sqrt(r2/l2)
      const gain=-K[j]*(T.values.tension ?? TENSION)*Math.min(1-r,LINEAR_RANGE*r)
      for(let c=0;c<3;c++){
        const f=gain*(base[v+c]-base[u+c])
        pull[u+c]+=f
        pull[v+c]-=f
      }
    }
  }
  function solve({ h, big, stiff, gain, w }) { // (big M + stiff K) v' = M (v + kick) - h K (u + h/4 v)
    for (let i = 0; i < z.length; i++) z[i] = u[i] + 0.25 * h * v[i]; times(0, -h, z, r)
    for (let o = 0; o < z.length; o++) { x[o] = y[o] = v[o] + kick[o]; r[o] += mass[(o / 3) | 0] * x[o] + h * pull[o] }
    for (const f of w) { times(big, stiff, x, q); for (let o = 0; o < z.length; o++) { const i = (o / 3) | 0; y[o] += f * (x[o] + (gain * (r[o] - q[o])) / (big * mass[i] + stiff * own[i]) - y[o]) } [x, y] = [y, x] }
    for (let o = 0; o < z.length; o++) { u[o] += 0.5 * h * (v[o] + x[o]); v[o] = x[o] }
  }
  const calm = () => { u.fill(0); v.fill(0); way.fill(0); fresh = true }
  return {
    nodes: T.nodes, deep, calm, tables: T,
    setSurfaceScale(value) { restScale=surfaceScale(value) },
    /** How far each node swings from its place, m, at the size of the rest pose. */
    way,
    /** Another body: how many times deeper its soft tissue is at each node, 1 for the body of the file. */
    deeper: (by) => T.deeper(by),
    /** palette: 12 numbers for each matrix of layerRig, in the world. first: the bones jump to this pose. */
    follow(time, palette, first = false, work = null) {
      const unit = 1 / Math.hypot(palette[0], palette[4], palette[8]); if (first) calm(); else if (!(time > 0)) return
      swingStiffness(T, work, coefficients)
      own.set(coefficients.subarray(0, N)); K.set(coefficients.subarray(N))
      const step = stepsOf(time || 1, T.values, T.span)
      for (let i = 0; i < N; i++) {
        const j = node[i], b = [0, 0, 0], up = [0, 0, 0]
        for (let k = 4 * j; k < 4 * j + 4; k++) for (let c = 0; c < 3; c++) { const s = T.share[k] * unit, m = 12 * index[T.bone[k]] + 4 * c; b[c] += s * (palette[m] * T.place[3 * j] + palette[m + 1] * T.place[3 * j + 1] + palette[m + 2] * T.place[3 * j + 2] + palette[m + 3]); up[c] += s * palette[m + 1] }
        // The rest shape is that of a standing person: her weight is in it. Only the change of direction acts. The first step has no speed before it: the bones begin at this speed.
        for (let c = 0, o = 3 * i; c < 3; c++, o++) { if (!first) { const now = (b[c] - base[o]) / time; kick[o] = (fresh ? 0 : (went[o] - now) / step.sub) + step.h * 9.81 * (up[c] - (c === 1 ? 1 : 0)); went[o] = now } base[o] = b[c] }
      }
      if (first) return
      tension()
      fresh = false; for (let k = 0; k < step.sub; k++) solve(step)
      // The way comes near `most` of the depth and never goes past it.
      for (let i = 0; i < N; i++) { const o = 3 * i, j = node[i], l = Math.hypot(u[o], u[o + 1], u[o + 2]), m = T.values.most * deep[j] * stretch[j], s = l > 1e-9 ? (m * Math.tanh(l / Math.max(m, 1e-9))) / l : 0; way[3 * j] = s * u[o]; way[3 * j + 1] = s * u[o + 1]; way[3 * j + 2] = s * u[o + 2] }
    },
  }
}
