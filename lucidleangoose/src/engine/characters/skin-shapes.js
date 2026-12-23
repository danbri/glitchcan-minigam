// The closed skin of a body as a list of ellipsoids and round cones, made from body numbers. No mesh, no data file, no renderer.
// skinShapes(body) gives a trunk and limbs in the rest pose; carry(shapes, matrices) moves them with the bones. Millimetres, x forward, y up, z to the right side.
// Record: docs/people-body/sdf-body.md. All shapes are designed by hand; none is fitted to a scan.

/** Body numbers of Ana. joints: rest joints of her solver (ana.wasm, ana_rest). wide, deep: factors on the table below. muscle: factor on muscle radii. fat: mm added over muscle and bone. */
export const ANA_BODY = Object.freeze({
  joints: { pelvis: [0, 962, 0], waist: [-20, 1082, 0], neck: [0, 1465, 0], shoulder: [-9, 1379, 184], elbow: [-21, 1101, 225], wrist: [-18, 864, 235], hip: [0, 962, 94], knee: [-6, 509, 86], ankle: [0, 82, 77] },
  wide: { chest: 1, waist: 1, hip: 1 }, deep: { chest: 1, waist: 1, hip: 1 }, muscle: 1, breast: 1, foot: 1, hand: 1,
  fat: { chest: 10, waist: 14, hip: 20, thigh: 13, shin: 6, foot: 3, upper: 8, fore: 5, hand: 1.5 },
})

// Fingers of the straight right hand in the frame of the palm: root of the near bone, spread, three lengths, radius (docs/studies/hands/hand-frames.json, rounded).
const FINGERS = [
  { n: 'index', at: [19.3, -84.6, 0], spread: 3, long: [44.8, 26.1, 17.7], r: 8.6 },
  { n: 'middle', at: [0, -81.5, 0], spread: 0, long: [48.6, 31.1, 19.7], r: 8.8 },
  { n: 'ring', at: [-15.8, -77, -1], spread: -6, long: [44.6, 30.2, 19.6], r: 8.2 },
  { n: 'little', at: [-30.9, -75.7, -3.8], spread: -13, long: [37.3, 21.4, 17], r: 7.3 },
]
const RELAXED = [[24, 30, 14], [28, 34, 16], [33, 37, 18], [37, 38, 18]].map((a) => a.map((d) => (d * Math.PI) / 180))
const lerp = (a, b, t) => a + (b - a) * t

/**
 * { trunk: [part], limbs: [{ n, k, mirror, parts }] }. A part: { n, t: 'e' | 'c', v, k, cut, bones: [a, b] }.
 * v of an ellipsoid: middle 3, radii 3, turn 3 (axis times angle). v of a round cone: end 3, end 3, radius, radius.
 * The trunk is one soft union. Each limb is one soft union of its own and joins only the trunk, so that arms and thighs do not grow together.
 */
export function skinShapes(B = ANA_BODY) {
  const J = B.joints, M = B.muscle, up = (t) => lerp(J.pelvis[1], J.neck[1], t)
  const trunk = [], T = (n, zone, t, x, z, r, k, more = {}) => {
    const w = B.wide[zone], d = B.deep[zone], f = more.cut ? 0 : B.fat[zone], s = (J.neck[1] - J.pelvis[1]) / 503
    trunk.push({ n, t: 'e', v: [x * d, up(t), z * w, r[0] * d + f, r[1] * s + f, r[2] * w + f, ...(more.turn ?? [0, 0, 0])], k, bones: [more.bone ?? (t < 0.2 ? 'pelvis' : 'chest')], pair: z !== 0, ...(more.cut && { cut: true }) })
  }, bar = (n, zone, a, b, r, k, more = {}) => {
    const w = B.wide[zone], d = B.deep[zone], f = more.cut ? 0 : B.fat[zone] * (more.fat ?? 1), p = (q) => [q[1] * d, up(q[0]), q[2] * w]
    trunk.push({ n, t: 'c', v: [...p(a), ...p(b), r[0] + f, r[1] + f], k, bones: [more.bone ?? 'chest', more.bone ?? 'chest'], pair: a[2] !== 0 || b[2] !== 0, ...(more.cut && { cut: true }) })
  }
  // Trunk, from the ribs outwards. t: 0 at the hips, 1 at the root of the neck.
  T('ribs', 'chest', 0.60, 6, 0, [82, 160, 120], 1)
  T('upper ribs', 'chest', 0.785, -14, 0, [66, 66, 126], 60)
  T('belly', 'waist', 0.27, 6, 0, [72, 124, 110], 70)
  T('lower belly', 'hip', 0.06, 14, 0, [68, 92, 112], 60)
  T('pelvis', 'hip', -0.01, -4, 0, [78, 78, 138], 60)
  T('side of the hip', 'hip', -0.09, -4, 100, [58, 92, 48], 70)
  T('buttock', 'hip', -0.125, -46, 64, [48, 68, 56], 40, { turn: [0, -0.25, 0] })
  T('back muscle', 'chest', 0.50, -54, 56, [30, 125, 50], 40)
  T('shoulder blade', 'chest', 0.715, -66, 86, [26, 66, 50], 40, { turn: [0, 0.35, 0] })
  bar('trapezius', 'chest', [1.05, -34, 22], [0.855, -26, 150], [30 * M, 21 * M], 60, { fat: 0.6 })
  T('chest muscle', 'chest', 0.70, 42, 72, [28 * M, 52, 64], 40, { turn: [0, -0.45, 0] })
  const b = B.breast; T('breast', 'chest', 0.545, 72, 72, [47 * b, 49 * b, 50 * b], 30, { turn: [0, -0.3, 0] })
  bar('collar bone', 'chest', [0.885, 40, 18], [0.888, -2, 150], [5, 6], 30, { fat: 0.25 })
  bar('line of the back', 'waist', [0.12, -112, 0], [0.80, -120, 0], [12, 10], 26, { cut: true })
  bar('notch of the neck', 'chest', [0.905, 66, 0], [0.93, 60, 0], [9, 9], 24, { cut: true })
  T('navel', 'waist', 0.20, 99, 0, [9, 6, 5], 9, { cut: true, bone: 'chest' })

  const seg = (parts, a, b, zone, bone) => {
    const A = J[a], E = J[b], f = B.fat[zone], at = ([t, x, z]) => [lerp(A[0], E[0], t) + x, lerp(A[1], E[1], t), lerp(A[2], E[2], t) + z]
    return {
      cone: (n, p, q, r, k, more = {}) => { const g = f * (more.fat ?? 1); parts.push({ n, t: 'c', v: [...at(p), ...at(q), r[0] * (more.bony ? 1 : M) + g, r[1] * (more.bony ? 1 : M) + g], k, bones: [more.a ?? bone, more.b ?? bone] }) },
      ball: (n, p, r, k, more = {}) => { const g = f * (more.fat ?? 1); parts.push({ n, t: 'e', v: [...at(p), ...r.map((v) => v * (more.bony ? 1 : M) + g), ...(more.turn ?? [0, 0, 0])], k, bones: [more.a ?? bone] }) },
    }
  }
  // Leg. The middle line goes from joint to joint; x and z are mm away from it.
  const leg = [], th = seg(leg, 'hip', 'knee', 'thigh', 'thigh'), sh = seg(leg, 'knee', 'ankle', 'shin', 'shin')
  th.cone('thigh', [0.10, -10, 2], [1, 0, 0], [68, 33], 1)
  sh.cone('shin', [0, 0, 0], [0.96, 0, 0], [40, 21], 3, { bony: true })
  th.cone('front of the thigh', [0.12, 22, 8], [0.92, 20, 2], [48, 20], 36)
  th.cone('outer thigh', [0.20, 6, 22], [0.90, 6, 8], [40, 20], 40)
  th.cone('back of the thigh', [0.14, -32, 0], [0.94, -14, -2], [42, 20], 40)
  th.cone('inner thigh', [0.12, -8, -34], [0.62, -4, -14], [40, 26], 30)
  th.ball('inner knee muscle', [0.86, 26, -22], [20, 46, 16], 34)
  th.cone('knee', [1, -4, -10], [1, -4, 10], [32, 32], 30, { bony: true, fat: 0.5, b: 'shin' })
  th.ball('knee cap', [0.985, 40, 0], [9, 24, 21], 26, { bony: true, fat: 0.4 })
  sh.cone('shin bone', [0.08, 20, -2], [0.80, 13, -5], [16, 13], 18, { bony: true, fat: 0.4 })
  sh.ball('inner calf', [0.27, -29, -11], [27, 84, 27], 32)
  sh.ball('outer calf', [0.24, -26, 14], [26, 76, 25], 32)
  sh.cone('heel cord', [0.55, -30, 0], [1.02, -42, 0], [11, 8], 26, { fat: 0.5 })
  sh.ball('inner ankle', [0.985, 2, -27], [12, 14, 9], 12, { bony: true, fat: 0.4 })
  sh.ball('outer ankle', [1.01, -5, 27], [11, 15, 9], 12, { bony: true, fat: 0.4 })
  const F = B.foot, A = J.ankle, foot = (n, p, q, r, k, bone = 'foot') => leg.push({ n, t: 'c', v: [...[p, q].flatMap(([x, y, z]) => [A[0] + x * F, y * F, A[2] + z * F]), r[0] * F, r[1] * F], k, bones: [bone, bone] })
  foot('heel', [-40, 30, 0], [-28, 50, 0], [29, 22], 20)
  foot('instep', [6, 56, 0], [80, 33, -8], [25, 19], 26)
  foot('outer foot', [-30, 24, 14], [84, 17, 26], [21, 14], 22)
  foot('ball of the foot', [100, 20, -20], [86, 17, 24], [19, 14], 18)
  ;[[-24, 116, 172, 13, 12], [-5, 120, 168, 9.5, 8.5], [10, 116, 158, 9, 8], [23, 108, 146, 8.5, 7.5], [34, 98, 132, 8, 7]].forEach(([z, a, e, r, s], i) => foot('toe ' + (i + 1), [a - 12, r + 4, z], [e, s + 1, z * 1.03], [r, s], i ? 7 : 12))
  // Arm.
  const arm = [], ua = seg(arm, 'shoulder', 'elbow', 'upper', 'upper'), fa = seg(arm, 'elbow', 'wrist', 'fore', 'fore')
  ua.cone('upper arm', [0.04, 0, -8], [1, 0, 0], [30, 24], 1)
  fa.cone('forearm', [0, 0, 0], [1, 0, 0], [27, 15.5], 3)
  ua.ball('shoulder muscle', [0.16, 0, 0], [36, 72, 30], 40, { turn: [0.2, 0, 0] })
  ua.ball('biceps', [0.56, 18, -3], [22, 74, 23], 22)
  ua.ball('triceps', [0.50, -20, 3], [23, 86, 25], 22)
  ua.cone('elbow', [0.985, -3, -11], [0.985, -3, 11], [15, 15], 26, { bony: true, fat: 0.6 })
  ua.ball('point of the elbow', [1.0, -26, 0], [10, 15, 11], 14, { bony: true, fat: 0.4, a: 'fore' })
  fa.ball('outer forearm', [0.24, 13, 6], [20, 72, 20], 28)
  fa.ball('inner forearm', [0.26, -10, -8], [20, 78, 19], 28)
  fa.cone('wrist', [0.95, 10, 0], [0.95, -10, 0], [10, 10], 16, { bony: true, fat: 0.6 })
  // Hand: right hand in the frame of the palm, x to the thumb side, y up, palm to -z.
  const H = B.hand, W = J.wrist, put = (p) => [W[0] + p[0] * H, W[1] + p[1] * H, W[2] + p[2] * H], fat = B.fat.hand
  const hand = (n, p, q, r, k, bone = 'palm') => arm.push({ n, t: 'c', v: [...put(p), ...put(q), r[0] * H + fat, r[1] * H + fat], k, bones: [bone, bone] })
  hand('palm to the index', [9, -14, 0], [19, -76, 0], [13, 9.5], 12); hand('palm to the middle', [1, -14, 1], [1, -76, 1], [13, 10], 12); hand('palm to the ring finger', [-6, -14, 0], [-14, -72, -1], [12, 9.5], 12); hand('palm to the little finger', [-12, -14, -1], [-28, -70, -4], [11, 9], 12)
  hand('ball of the thumb', [14, -22, -10], [28, -50, -13], [12, 10], 14); hand('outer pad', [-17, -22, -8], [-25, -58, -10], [10, 8], 14)
  FINGERS.forEach((f, i) => {
    let a = 0, p = f.at; const c = Math.cos((f.spread * Math.PI) / 180), s = Math.sin((f.spread * Math.PI) / 180)
    f.long.forEach((l, j) => { a += RELAXED[i][j]; const g = l * Math.cos(a), q = [p[0] + s * g, p[1] - c * g, p[2] - l * Math.sin(a)], r = f.r * (1 - 0.09 * j), last = j === 2 ? r * 0.8 : 0, e = last ? q.map((v, m) => p[m] + ((v - p[m]) * (l - last)) / l) : q; hand(f.n + ' ' + (j + 1), p, e, [r, r * (last ? 0.86 : 0.93)], j ? 3 : 7, f.n + (j + 1)); p = q })
  })
  const thumb = [[16, -24, -8], [36, -56, -20], [43, -86, -26], [46, -108, -30]]; [[13, 10.5], [10.5, 9.2], [9.6, 8]].forEach((r, j) => hand('thumb ' + (j + 1), thumb[j], thumb[j + 1], r, j ? 4 : 14, 'thumb' + (j + 1)))
  return { trunk, limbs: [{ n: 'leg', k: 34, parts: leg }, { n: 'arm', k: 30, parts: arm }] }
}

/** Number of values that the list needs. */
export const countNumbers = (s) => [...s.trunk, ...s.limbs.flatMap((l) => l.parts)].reduce((n, p) => n + p.v.length + 1, s.limbs.length)
