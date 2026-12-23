// Bones of the anatomy layers that the solver of rummage/src/d3 does not have: single vertebrae and discs, collar
// bone, shoulder blade, ulna and radius, knee cap. They follow the solved links by simple rules; the solver does not
// know them. Plain numbers, no renderer. Lengths in metres, x forward, y up, z to her right.
// Rules and faults: docs/people-body/body-layers.md.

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

/**
 * info: the `rest` entry of the layer file. rest: the joints of the solver at rest, [x, y, z] for each link.
 * Returns (figure matrices) => all matrices, 12 numbers (3 rows) for each bone; the same array each time.
 */
export function layerRig(info, rest) {
  const out = new Float32Array(12 * COUNT), disc = info.disc
  const number = Object.fromEntries(EXTRA.map((n, i) => [n, NM + i]))
  const mirror = (p, left) => (left ? [p[0], p[1], -p[2]] : p)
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
  const low = share(0, 6, rest[CHEST][1], .035), high = share(17, 23, rest[HEAD][1], .06)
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
    const qa = rotation(out, a), qb = rotation(out, b)
    let gap = [0, 0, 0]
    for (let pass = 0; pass < 2; pass++) {
      let last = a, sum = 0
      w.forEach((part, i) => {
        sum += part
        const p = disc[from + i], to = carry(out, last, p)
        put(NM + from + i, slerp(qa, qb, sum), p, pass ? to.map((v, k) => v + gap[k] * part) : to)
        last = NM + from + i
      })
      const p = disc[from + w.length - 1]
      if (!pass) gap = sub(carry(out, b, p), carry(out, last, p))
    }
  }
  return function update(M) {
    out.set(M.subarray(0, 12 * NM))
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
      // Shoulder blade: a part of the lift of the arm after the first 25 degrees. A real blade does about one third; the solver
      // keeps the joint on the chest, so the blade turns about the joint and one third would push it out of the body. At most .25: more puts the lower tip through the skin.
      const arm = spin(mul(inv(chest), rotation(out, upper)), [0, -1, 0]), lift = acos(clamp(-arm[1], -1, 1))
      const turn = min(.25, .2 * max(0, lift - .43) * smooth(.3, .8, lift))
      // The blade also glides round the ribs: its inner edge goes outward and forward (up to 12 degrees about the vertical), and high up it
      // tilts back (up to 9 degrees). Without this its spine stood 3 mm out of the skin with the arm at 160 degrees.
      const glide = mul(about([0, -sign, 0], .21 * smooth(.6, 2, lift)), about([0, 0, -1], .16 * smooth(1.9, 2.7, lift)))
      const blade = mul(chest, mul(glide, about(unit([-sign, 0, .4]), turn)))
      put(number['scapula/' + left], blade, rest[upper], carry(out, upper, rest[upper]))
      const a = mirror(info.sc, left), b = mirror(info.ac, left), A = carry(out, CHEST, a)
      const now = unit(sub(carry(out, number['scapula/' + left], b), A)), was = spin(chest, unit(sub(b, a)))
      // With the arm above the shoulder the collar bone rolls back about its own line, so that its front bow goes up (up to 32 degrees).
      put(number['clavicle/' + left], mul(about(now, sign * .56 * smooth(1.2, 2.5, lift)), mul(between(was, now), chest)), a, A)
      // The ulna bends with the elbow and does not turn. The radius turns about the line from its own head to the lower
      // end of the ulna.
      const ulna = LINKS + STEPS * (2 + left), qu = rotation(out, ulna)
      out.copyWithin(12 * number['ulna/' + left], 12 * ulna, 12 * ulna + 12)
      const rel = mul(inv(qu), rotation(out, fore)), pro = 2 * atan2(rel[1], rel[3])
      const [r0, r1] = info.radius.map((p) => mirror(p, left))
      put(number['radius/' + left], mul(qu, about(unit(sub(r0, r1)), pro)), r0, carry(out, ulna, r0))
      put(number['patella/' + left], slerp(rotation(out, thigh), rotation(out, shin), .62), rest[shin], carry(out, shin, rest[shin]))
    }
    return out
  }
}

const SHIFT = .008, KNUCKLE = .0815
/**
 * Without the real hands (body 3) the right hand of the picture stands 8 mm behind the wrist (SHIFT in figure.js), so that the skin lies on the two
 * digits of the solver. The bones of the fingers go with it, and the palm turns a little about the wrist to meet them. KNUCKLE: wrist to middle
 * knuckle, m (hand-frames.json). all: what layerRig gives; changed in place.
 */
export function handShift(all, joints) {
  const wrist = joints[4], c = cos(SHIFT / KNUCKLE), s = -sin(SHIFT / KNUCKLE)
  for (let q = 0; q < 3; q++) {
    for (let f = 1; f < 16; f++) { const o = 12 * (BONES + f) + 4 * q; all[o + 3] -= SHIFT * all[o] }
    const o = 12 * BONES + 4 * q, a = all[o], b = all[o + 1]
    all[o] = a * c + b * s
    all[o + 1] = b * c - a * s
    all[o + 3] += (a - all[o]) * wrist[0] + (b - all[o + 1]) * wrist[1]
  }
  return all
}
