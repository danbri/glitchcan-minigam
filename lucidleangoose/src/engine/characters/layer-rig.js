// Additional anatomy layers follow the solved links. The clavicle and
// scapula share the measured girdle when provided. Lengths in metres.
// Rules and faults: docs/people-body/body-layers.md.

import { shoulderGirdle } from './shoulder-blade.js'

/** Matrices of the figure (docs/studies/rummage/figure.js, bones()): 17 links, twist bones, hands. */
export const NM = 110
export const SPINE = 24
const PELVIS = 0, CHEST = 1, HEAD = 16
const LINKS = 17, STEPS = 7, BONES = LINKS + 4 * STEPS, PARTS = 32
const PALM = 109
const RIGHT = { upper: 2, fore: 3, thigh: 10 }, LEFT = { upper: 8, fore: 9, thigh: 13 }

/** Names of the extra bones in the order of their matrices, after the first NM. "/1" is the left side. */
export const EXTRA = [
  ...Array.from({ length: SPINE }, (_, i) => 'v:' + (i + 1)),
  ...Array.from({ length: SPINE - 1 }, (_, i) => 'd:' + (i + 1)),
  'neck',
  ...[0, 1].flatMap((s) => ['clavicle', 'scapula', 'ulna', 'radius', 'patella'].map((n) => n + '/' + s)),
]
export const COUNT = NM + EXTRA.length

/** Number of the matrix for a bone name in the layer file. left: 0 or 1. */
export function boneIndex(name, left = 0) {
  const s = left ? LEFT : RIGHT
  const fixed = { pelvis: PELVIS, chest: CHEST, head: HEAD, humerus: s.upper, femur: s.thigh, shin: s.thigh + 1,
    foot: s.thigh + 2, shod: s.thigh + 2, toes: s.thigh + 2, palm: BONES + left * PARTS }
  if (name in fixed) return fixed[name]
  // The head bake counts down from the atlas. The body counts up from L5.
  if (/^neck [1-7]$/.test(name)) return NM + SPINE - Number(name.slice(5))
  if (name.startsWith('finger:')) return BONES + left * PARTS + Number(name.slice(7))
  const own = EXTRA.indexOf(name), i = own < 0 ? EXTRA.indexOf(name + '/' + left) : own
  if (i < 0) throw Error('Unknown bone: ' + name)
  return NM + i
}

const { sqrt, sin, cos, acos, atan2, exp, max, min, hypot } = Math
const clamp = (v, a = 0, b = 1) => min(b, max(a, v))
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const unit = (a) => { const l = hypot(...a); return a.map((v) => v / l) }
// Quaternions [x, y, z, w].
const mul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
]
const inv = (q) => [-q[0], -q[1], -q[2], q[3]]
const about = (axis, t) => { const s = sin(t / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, cos(t / 2)] }
const spin = (q, v) => mul(mul(q, [...v, 0]), inv(q)).slice(0, 3)
function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
  const f = d < 0 ? -1 : 1
  d *= f
  const w = d > .9995 ? 0 : acos(d), s = w && sin(w)
  const u = w ? sin((1 - t) * w) / s : 1 - t, v = (w ? sin(t * w) / s : t) * f
  const q = a.map((x, i) => u * x + v * b[i]), l = hypot(...q)
  return q.map((x) => x / l)
}
/** The shortest turn from one unit vector to another. */
function between(a, b) {
  const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2]]
  const l = hypot(...q)
  return l < 1e-6 ? [0, 0, 1, 0] : q.map((x) => x / l)
}
function rotation(m, b) { // of a 3 x 4 matrix with rows
  const o = 12 * b, a = m[o], e = m[o + 5], i = m[o + 10], t = a + e + i
  let q
  if (t > 0) q = [m[o + 9] - m[o + 6], m[o + 2] - m[o + 8], m[o + 4] - m[o + 1], 1 + t]
  else if (a > e && a > i) q = [1 + a - e - i, m[o + 1] + m[o + 4], m[o + 2] + m[o + 8], m[o + 9] - m[o + 6]]
  else if (e > i) q = [m[o + 1] + m[o + 4], 1 - a + e - i, m[o + 6] + m[o + 9], m[o + 2] - m[o + 8]]
  else q = [m[o + 2] + m[o + 8], m[o + 6] + m[o + 9], 1 - a - e + i, m[o + 4] - m[o + 1]]
  const l = hypot(...q)
  return q.map((x) => x / l)
}
export function carry(m, b, p) {
  const o = 12 * b
  return [0, 4, 8].map((r) => m[o + r] * p[0] + m[o + r + 1] * p[1] + m[o + r + 2] * p[2] + m[o + r + 3])
}

export function discWeights(disc, rest) {
  // Share of the turn for each disc: most near the joint of the solver, and the mean height is the height of that joint.
  function share(from, to, y, wide) {
    let lo = y - .2, hi = y + .2, w
    for (let k = 0; k < 40; k++) {
      const c = (lo + hi) / 2
      w = disc.slice(from, to).map((d) => exp(-(((d[1] - c) / wide) ** 2)))
      const s = w.reduce((a, b) => a + b, 0)
      w = w.map((v) => v / s)
      if (w.reduce((a, v, i) => a + v * disc[from + i][1], 0) < y) lo = c
      else hi = c
    }
    return w
  }
  // The head link pivots below C7. Fitting its height would concentrate
  // nearly the entire rotation at T1. Equal compliance minimizes the sum
  // of squared angular steps and spreads closure error over all six discs.
  const low = share(0, 6, rest[CHEST][1], .035), high = Array(6).fill(1 / 6)
  return { low, high }
}

/**
 * info: the `rest` entry of the layer file. rest: the joints of the solver at rest, [x, y, z] for each link.
 * Returns (figure matrices) => all matrices, 12 numbers (3 rows) for each bone; the same array each time.
 */
export function layerRig(info, rest) {
  const out = new Float32Array(12 * COUNT), disc = info.disc
  const number = Object.fromEntries(EXTRA.map((n, i) => [n, NM + i]))
  const mirror = (p, left) => (left ? [p[0], p[1], -p[2]] : p)
  const { low, high } = discWeights(disc, rest)
  // Bone b with rotation q carries the rest point p to the place w.
  function put(b, q, p, w) {
    const [x, y, z, s] = q, o = 12 * b
    const r = [1 - 2 * (y * y + z * z), 2 * (x * y - z * s), 2 * (x * z + y * s), 2 * (x * y + z * s), 1 - 2 * (x * x + z * z),
      2 * (y * z - x * s), 2 * (x * z - y * s), 2 * (y * z + x * s), 1 - 2 * (x * x + y * y)]
    for (let i = 0; i < 3; i++) {
      const [a, e, c] = r.slice(3 * i, 3 * i + 3)
      out.set([a, e, c, w[i] - a * p[0] - e * p[1] - c * p[2]], o + 4 * i)
    }
  }
  // Vertebrae between two links. The small gap that is left at the end is shared out over the discs.
  function chain(a, b, from, w) {
    const qa = rotation(out, a)
    let qb = rotation(out, b), end = disc[from + w.length - 1]
    if (b === HEAD) {
      // Approximate the atlas-axis pivot by the midpoint in the head
      // bake. C1 follows the skull. Leave half of local yaw at C1/C2.
      end = info.atlas ?? end
      const q = mul(inv(qa), qb), len = hypot(q[1], q[3])
      if (len > 1e-8) {
        const twist = [0, q[1] / len, 0, q[3] / len]
        qb = mul(qb, inv(slerp([0, 0, 0, 1], twist, .5)))
      }
    }
    let gap = [0, 0, 0]
    for (let pass = 0; pass < 2; pass++) {
      let last = a, sum = 0
      w.forEach((part, i) => {
        sum += part
        const p = disc[from + i], to = carry(out, last, p)
        put(NM + from + i, slerp(qa, qb, sum), p, pass ? to.map((v, k) => v + gap[k] * part) : to)
        last = NM + from + i
      })
      if (!pass) gap = sub(carry(out, b, end), carry(out, last, end))
    }
  }
  // The collar bone goes with the top of the breast bone; its outer end stays at the blade.
  function collarBreath(o, at, by, end) {
    const was = unit(sub(at, end)), now = unit(sub(at.map((v, k) => v + by[k]), end)), q = between(was, now), [x, y, z, s] = q
    const r = [1 - 2 * (y * y + z * z), 2 * (x * y - z * s), 2 * (x * z + y * s), 2 * (x * y + z * s), 1 - 2 * (x * x + z * z), 2 * (y * z - x * s), 2 * (x * z - y * s), 2 * (y * z + x * s), 1 - 2 * (x * x + y * y)]
    const t = [0, 1, 2].map((i) => end[i] - r[3 * i] * end[0] - r[3 * i + 1] * end[1] - r[3 * i + 2] * end[2])
    for (let i = 0; i < 3; i++) { const m = [0, 1, 2, 3].map((k) => out[o + 4 * i + k]); for (let c = 0; c < 3; c++) out[o + 4 * i + c] = m[0] * r[c] + m[1] * r[3 + c] + m[2] * r[6 + c]; out[o + 4 * i + 3] = m[0] * t[0] + m[1] * t[1] + m[2] * t[2] + m[3] }
  }
  /** ribs, air: the movement of the ribs in a breath and its amount (breathing.js). */
  return function update(M, ribs = null, air = 0, girdles = M.girdles) {
    // Build every derived frame in reference metres. Extracting a
    // quaternion from a scaled basis changes the angle and bone length.
    const size = Math.hypot(M[0], M[4], M[8])
    const scaled = Math.abs(size - 1) > 1e-6
    out.set(M.subarray(0, 12 * NM))
    if (scaled) for (let i = 0; i < 12 * NM; i++) out[i] /= size
    // The first body has no left palm of its own: the hand is part of the forearm.
    if (!out[12 * PALM] && !out[12 * PALM + 1] && !out[12 * PALM + 2]) out.copyWithin(12 * PALM, 12 * LEFT.fore, 12 * LEFT.fore + 12)
    for (let v = 0; v < SPINE; v++) out.copyWithin(12 * (NM + v), 12 * CHEST, 12 * CHEST + 12)
    chain(PELVIS, CHEST, 0, low)
    chain(CHEST, HEAD, 17, high)
    out.copyWithin(12 * (NM + SPINE - 1), 12 * HEAD, 12 * HEAD + 12)
    for (let d = 0; d < SPINE - 1; d++) {
      const a = d ? NM + d - 1 : PELVIS, b = NM + d, p = disc[d]
      put(number['d:' + (d + 1)], slerp(rotation(out, a), rotation(out, b), .5), p, mix(carry(out, a, p), carry(out, b, p), .5))
    }
    const throat = [.03, rest[HEAD][1], 0], chest = rotation(out, CHEST)
    put(number.neck, slerp(chest, rotation(out, HEAD), .5), throat, mix(carry(out, CHEST, throat), carry(out, HEAD, throat), .5))
    for (const left of [0, 1]) {
      const { upper, fore, thigh } = left ? LEFT : RIGHT, shin = thigh + 1, sign = left ? -1 : 1
      // Shoulder blade and collar bone: one rule for bones, muscles and skin (shoulder-blade.js).
      const arm = spin(mul(inv(chest), rotation(out, upper)), [0, -1, 0]), girdle = shoulderGirdle(arm, left, { joint: rest[RIGHT.upper], sc: info.sc, ac: info.ac }, girdles?.[left])
      for (const [name, m] of [['scapula/', girdle.blade], ['clavicle/', girdle.collar]]) {
        const to = 12 * number[name + left], C = 12 * CHEST
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[to + 4 * r + c] = out[C + 4 * r] * m[c] + out[C + 4 * r + 1] * m[4 + c] + out[C + 4 * r + 2] * m[8 + c] + (c === 3 ? out[C + 4 * r + 3] : 0)
      }
      if (!girdles && ribs && air) { const at = mirror(info.sc, left); collarBreath(12 * number['clavicle/' + left], at, ribs(at).map((v) => v * air), mirror(info.ac, left)) }
      // The ulna bends with the elbow and does not turn. The radius turns about the line from its own head to the lower
      // end of the ulna.
      const ulna = LINKS + STEPS * (2 + left), qu = rotation(out, ulna)
      out.copyWithin(12 * number['ulna/' + left], 12 * ulna, 12 * ulna + 12)
      const rel = mul(inv(qu), rotation(out, fore)), pro = 2 * atan2(rel[1], rel[3])
      const [r0, r1] = info.radius.map((p) => mirror(p, left))
      put(number['radius/' + left], mul(qu, about(unit(sub(r0, r1)), pro)), r0, carry(out, ulna, r0))
      put(number['patella/' + left], slerp(rotation(out, thigh), rotation(out, shin), .62), rest[shin], carry(out, shin, rest[shin]))
    }
    if (scaled) for (let i = 0; i < out.length; i++) out[i] *= size
    return out
  }
}
