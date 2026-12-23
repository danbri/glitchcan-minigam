// The closed skin of a body from distance functions, made from body numbers: outlines along the bones, a few ellipsoids and round cones, and muscles as soft hills. No mesh, no data file, no renderer.
// skinShapes(body) gives a trunk and limbs in the rest pose; carry(shapes, matrices) moves them with the bones. Millimetres, x forward, y up, z to the right side.
// Record: docs/people-body/sdf-body.md. All shapes are designed by hand; none is fitted to a scan.

import { shoulderGirdle } from './shoulder-blade.js'

/** Body numbers of Ana. joints: rest joints of her solver (ana.wasm, ana_rest). wide, deep: factors on the table below. muscle: factor on muscle radii. uneven: how much the left side differs from the right one (0: mirror image; 1: up to 1.5 % in size, 1.5 mm in place, 8 % in the height of a muscle). seed: another number gives other differences between the sides. fat: mm added over muscle and bone. size: girths of the finished skin in mm; each lies between the mean and +1.3 sd of docs/people-body/adult-measurements.md (neck: designed), chosen so that the body holds 71.3 l, about 72 kg. */
export const ANA_BODY = Object.freeze({
  joints: { pelvis: [0, 962, 0], waist: [-20, 1082, 0], neck: [0, 1465, 0], shoulder: [-9, 1379, 184], elbow: [-21, 1101, 225], wrist: [-18, 864, 235], hip: [0, 962, 94], knee: [-6, 509, 86], ankle: [0, 82, 77] },
  wide: { chest: 1, waist: 1, hip: 1 }, deep: { chest: 1, waist: 1, hip: 1 }, muscle: 1, breast: 1, foot: 1, hand: 1, uneven: 1, seed: 0,
  size: { neck: 350, chest: 955, waist: 775, navel: 910, hip: 1060, thigh: 642, knee: 380, calf: 381, ankle: 226, upper: 298, fore: 251, wrist: 160 },
  fat: { chest: 10, waist: 14, hip: 15, thigh: 12, shin: 6, foot: 3, upper: 8, fore: 5, hand: 1.5 },
})

/** Girths that the tables below give with the factor 1, mm: the names of size (docs/people-body/sdf-body.md). A girth of the body is this one times its factor; measure.py measures the result. */
const TABLE = { neck: 730.5, chest: 983.9, waist: 704.7, navel: 789.1, hip: 1004.1, thigh: 533.8, knee: 332.8, calf: 360.8, ankle: 259.5, upper: 259.2, fore: 244.8, wrist: 165.3 }
// Joints of the straight right hand in the frame of the palm (x to the thumb, y up, the palm looks to -z), mm: place of the knuckle, roll of the bending axis in degrees, three bone lengths (docs/studies/hands/hand-frames.json, rounded), the radius at knuckle, middle joint, end joint and tip (the fat comes on top), and the side to which the finger is bent a little, mm.
// The radii, the width of the palm and the height of the web were compared with the skin of the hand page (docs/studies/hands/hand-F.bin).
export const FINGERS = Object.freeze([
  { n: 'index', at: [19.3, -84.6, 0], roll: 3, long: [44.8, 26.1, 17.7], r: [7.3, 6.5, 5.7, 4.8], lean: -0.6 },
  { n: 'middle', at: [0, -81.5, 0], roll: 0, long: [48.6, 31.1, 19.7], r: [7.4, 6.7, 5.9, 5], lean: 0 },
  { n: 'ring', at: [-15.8, -77, -1], roll: -6, long: [44.6, 30.2, 19.6], r: [7.0, 6.3, 5.5, 4.7], lean: 0.6 },
  { n: 'little', at: [-30.9, -75.7, -3.8], roll: -13, long: [37.3, 21.4, 17], r: [6.3, 5.5, 4.9, 4.1], lean: 0.8 },
])
/** The thumb: place of its base, the turn of its first bone and of the other two (rows; straight along -y), lengths, radii as above. */
export const THUMB = Object.freeze({ n: 'thumb', at: [15.5, -21.6, -10.1], turn: [-0.1489, -0.509, 0.8478, 0.5004, 0.7006, 0.5086, -0.8529, 0.5, 0.1504], turn2: [-0.5529, -0.509, 0.6597, 0.1791, 0.7006, 0.6907, -0.8138, 0.5, -0.2962], long: [45.9, 35.8, 28.9], r: [11, 7.8, 7.6, 6.1], lean: 0 })
const flipZ = (v) => [v[0], v[1], -v[2]], lerp = (a, b, t) => a + (b - a) * t, rad = (d) => (d * Math.PI) / 180
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
const add = (a, b, s = 1) => a.map((v, i) => v + b[i] * s), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Rows [t, middle forward, middle outward, front, back, inner, outer, power] at even steps, from a monotone cubic through the given rows, with two equal steps at both ends (a slope there shows as a line where the round end begins). The shader reads them with a cubic B-spline, so the curvature has no steps. */
export const STEPS = 33
function even(rows) {
  const n = rows.length, lo = rows[0][0], hi = rows[n - 1][0], at = (t, c) => {
    let i = 0; while (i < n - 2 && rows[i + 1][0] < t) i++
    const h = (j) => rows[j + 1][0] - rows[j][0], g = (j) => (rows[j + 1][c] - rows[j][c]) / h(j), m = (j) => { if (j === 0) return g(0); if (j === n - 1) return g(n - 2); const p = g(j - 1), q = g(j); return p * q <= 0 ? 0 : (3 * (h(j - 1) + h(j))) / ((2 * h(j) + h(j - 1)) / p + (h(j) + 2 * h(j - 1)) / q) }
    const w = h(i), u = (t - rows[i][0]) / w, v = 1 - u; return rows[i][c] * v * v * (1 + 2 * u) + m(i) * w * u * v * v + rows[i + 1][c] * u * u * (3 - 2 * u) - m(i + 1) * w * v * u * u
  }
  const out = Array.from({ length: STEPS }, (_, k) => [1, 2, 3, 4, 5, 6, 7].map((c) => at(lerp(lo, hi, k / (STEPS - 1)), c))); out[0] = out[1]; out[STEPS - 1] = out[STEPS - 2]; return { lo, hi, rows: out }
}
/** Point on the outline of a sweep: t along it, angle in degrees (0 front, 90 outer side, 180 back, -90 inner side), mm above the skin. */
function onSkin(w, t, angle, over = 0) {
  const f = Math.min(1, Math.max(0, (t - w.tab.lo) / (w.tab.hi - w.tab.lo))) * (STEPS - 1), i = Math.min(STEPS - 2, Math.floor(f)), r = w.tab.rows[i].map((v, c) => lerp(v, w.tab.rows[i + 1][c], f - i))
  const c = Math.cos(rad(angle)), s = Math.sin(rad(angle)), R = (Math.abs(c / (c > 0 ? r[2] : r[3])) ** r[6] + Math.abs(s / (s > 0 ? r[5] : r[4])) ** r[6]) ** (-1 / r[6]) + over
  return add(add(add(w.v.slice(0, 3), w.v.slice(3, 6), t), w.v.slice(6, 9), r[0] + R * c), w.v.slice(9, 12), r[1] + R * s)
}

/**
 * { trunk: [part], limbs: [{ n, k, reach, parts }] }. reach: the limb joins the trunk with a soft edge above these heights at rest; below, a hand does not grow to the hip. A part: { n, t, v, k, bones: [a, b] }. Each name is from anatomy.
 * 's' sweep: outline along a line. v: start 3, direction 3, forward 3, outward 3; tab: lo, hi (mm along the line), rows at even steps; caps: length of the round ends.
 * 'e' ellipsoid. v: middle 3, radii 3, turn 3 (axis times angle). 'c' round cone. v: end 3, end 3, radius, radius.
 * 'b' muscle, bone edge or hollow: a soft hill on the skin so far. v as an ellipsoid; high: mm, less than 0 for a hollow. bend: only when the trunk bends forward. over: it lies on trunk and arms together, so it comes after they are joined (the collar bones).
 * The trunk is one union in the rest pose; the spine bends it. Each limb is one union and joins only the trunk, so that arms and thighs do not grow together.
 */
export function skinShapes(B = ANA_BODY) {
  const J = B.joints, M = B.muscle, more = Object.fromEntries(Object.keys(B.fat).map((k) => [k, B.fat[k] - ANA_BODY.fat[k]])), tall = (J.neck[1] - J.pelvis[1]) / 503, Y = (y) => J.pelvis[1] + (y - 962) * tall
  const zone = (y, o) => (y < 1000 ? o.hip : y < 1080 ? lerp(o.hip, o.waist, (y - 1000) / 80) : y < 1140 ? o.waist : y < 1240 ? lerp(o.waist, o.chest, (y - 1140) / 100) : o.chest)
  const factor = (n) => B.size[n] / TABLE[n], between = (stations) => (t) => { let i = 0; while (i < stations.length - 2 && t > stations[i + 1][0]) i++; const [a, b] = [stations[i], stations[i + 1]], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return lerp(factor(a[1]), factor(b[1]), u * u * (3 - 2 * u)) }
  const round = between([[900, 'hip'], [935, 'hip'], [1062, 'navel'], [1150, 'waist'], [1270, 'chest'], [1360, 'chest'], [1480, 'neck']]), alongLeg = between([[-0.12, 'hip'], [0.3, 'thigh'], [1, 'knee'], [1.27, 'calf'], [1.84, 'ankle']]), alongArm = between([[0, 'chest'], [0.5, 'upper'], [1.2, 'fore'], [1.95, 'wrist']])
  const hills = (list, w, bone, twin) => ({
    /** A muscle belly or a groove from t0 to t1 on the skin of a sweep; angles at both ends; half width; height in mm. */
    belly: (n, t0, t1, a0, a1, wide, high, o = {}) => {
      const p = onSkin(w, t0, a0), q = onSkin(w, t1, a1), m = onSkin(w, (t0 + t1) / 2, (a0 + a1) / 2), up = unit3(add(m, onSkin(w, (t0 + t1) / 2, (a0 + a1) / 2, -10), -1)), y = unit3(add(q, p, -1)), z = unit3(cross(up, y)), x = cross(y, z)
      list.push({ n, t: 'b', v: [...m, o.deep ?? Math.max(18, wide), Math.max(wide * 0.8, Math.hypot(...add(q, p, -1)) * 0.36), wide, ...turnOf([...x, ...y, ...z])], high: high * (high > 0 && !o.bony ? M : 1), k: 0, bones: [o.bone ?? bone], pair: twin(m), ...(o.rest && { rest: true }), ...(o.lift && { lift: o.lift }) })
    },
  })
  // ---- Trunk: outline [height, front, back, half width, power] in mm of the reference body, ribs, waist and pelvis in one.
  const trunk = [], line = [
    [892, 88, -96, 112, 2.2], [920, 98, -110, 128, 2.2], [960, 107, -114, 136, 2.2], [1000, 113, -117, 141, 2.2], [1040, 113, -110, 136, 2.2], [1080, 108, -101, 130, 2.2], [1120, 98, -91, 124, 2.2],
    [1160, 94, -91, 120, 2.22], [1200, 91, -98, 123, 2.28], [1245, 90, -105, 129, 2.3], [1290, 88, -108, 131, 2.35], [1330, 80, -105, 129, 2.35], [1365, 70, -100, 126, 2.35], [1395, 61, -91, 108, 2.2], [1420, 50, -84, 80, 2.1], [1445, 36, -75, 60, 2], [1475, 24, -65, 52, 2], [1505, 25, -56, 47, 2], [1530, 20, -52, 42, 2],
  ]
  const tw = { n: 'trunk', t: 's', v: [0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1], caps: [56, 26], k: 1, bones: ['chest'], pair: false, tab: even(line.map(([y, f, b, w, p]) => { const d = zone(y, B.deep) * round(y), e = zone(y, B.wide) * round(y), g = zone(y, more), m = Math.min((f + b) / 2, -4) * d; return [Y(y), m, 0, f * d - m + g, m - b * d + g, w * e + g, w * e + g, p] })) }
  trunk.push(tw)
  const T = (n, y, x, z, r, k, o = {}) => trunk.push({ n, t: 'e', v: [x * zone(y, B.deep) * round(y), Y(y), z * zone(y, B.wide) * round(y), ...r.map((v) => v * round(y) + zone(y, more)), ...(o.turn ?? [0, 0, 0])], k, bones: o.bones ?? ['chest'], share: o.share, lift: o.lift, blade: o.blade, pair: z !== 0 })
  const bar = (n, a, b, r, k, o = {}) => trunk.push({ n, t: 'c', v: [a[1], Y(a[0]), a[2], b[1], Y(b[0]), b[2], r[0] + more.chest, r[1] + more.chest], k, bones: ['chest', o.b ?? 'chest'], share: o.share, lift: o.lift, blade: o.blade, pair: true })
  T('pelvic floor', 888, 14, 0, [66, 54, 62], 64, { bones: ['pelvis'] }); T('upper chest and scalenes', 1427, 2, 72, [26, 22, 36], 40); T('middle trapezius', 1405, -52, 40, [30, 76, 50], 60); T('shoulder blade', 1324, -71, 91, [31, 70, 48], 60, { turn: [0, 0.3, 0], lift: 0.6 })
  bar('trapezius', [1489, -42, 21], [1398, -26, 152], [22.5 * M, 20 * M], 60, { b: 'upper', share: 0.1, lift: [0, 1] })
  // The collar bone bows forward. The outer half joins with a smaller radius, because two soft joins at one end make a knob.
  bar('collar bone', [1423, 24, 26], [1406, -19, 156], [11.5, 12], 44, { b: 'upper', share: 0.1, lift: [0, 0.35] })
  T('shoulder blade, lower half', 1276, -70, 116, [27, 56, 25], 44, { turn: [0, 0.3, 0], blade: true }); bar('latissimus, from the blade to the loin', [1258, -62, 116], [1110, -36, 88], [24, 20], 44, { blade: true })
  const b = B.breast; T('breast', 1240, 66, 74, [49 * b, 50 * b, 58 * b], 38, { turn: [0, -0.32, 0.12] }); bar('breast, upper slope', [1340, 44, 80], [1262, 60, 75], [16 * b, 38 * b], 60)
  const t = hills(trunk, tw, 'chest', (m) => Math.abs(m[2]) > 1), H = (n, y0, y1, a0, a1, w, h, o) => t.belly(n, Y(y0), Y(y1), a0, a1, w, h, o)
  H('groove of the spine', 1010, 1360, 180, 180, 15, -8, { deep: 30 }); H('back muscle', 1000, 1200, 157, 158, 24, 5); H('hollow over the pelvis', 1016, 1030, 160, 160, 17, -2)
  H('inner edge of the shoulder blade', 1385, 1280, 162, 158, 24, -2, { bony: true, deep: 30, lift: 0.6 }); H('lower tip of the shoulder blade', 1266, 1256, 146, 144, 28, 3, { bony: true, deep: 30 }); H('latissimus', 1350, 1170, 122, 130, 40, 5)
  H('last neck bone', 1478, 1462, 180, 180, 13, 2, { bony: true })
  H('chest muscle', 1365, 1325, 30, 52, 40, 4); H('breast bone', 1390, 1230, 0, 0, 15, 2, { bony: true }); H('edge of the ribs', 1205, 1155, 24, 56, 22, 2, { bony: true }); H('lower ribs', 1225, 1180, 64, 72, 28, 10, { bony: true }); H('middle line of the belly', 1195, 1095, 0, 0, 14, -1.6); H('hollow of the flank', 1165, 1110, 62, 70, 28, -2)
  H('lower belly', 1015, 945, 0, 0, 78, 8, { deep: 40 }); H('crest of the pelvis', 1050, 1000, 96, 60, 52, 3, { bony: true }); H('navel', 1068, 1056, 0, 0, 7, -5, { deep: 16 })
  const clav = (n, a, b, w, h) => { const p = [a[1], Y(a[0]), a[2]], q = [b[1], Y(b[0]), b[2]], y = unit3(add(q, p, -1)), n0 = [0.85, 0.5, 0], x = unit3(add(n0, y, -dot(n0, y))), z = cross(x, y); trunk.push({ n, t: 'b', v: [...p.map((v, i) => (v + q[i]) / 2), 30, Math.hypot(...add(q, p, -1)) * 0.42, w, ...turnOf([...x, ...y, ...z])], high: h, k: 0, bones: ['chest'], pair: true, over: true, lift: 0.35 }) } // the bone goes up less than the skin of the shoulder, because the joint of the solver does not rise
  clav('collar bone, inner bow', [1423, 34, 16], [1424, 30, 92], 12, 4); clav('collar bone, outer bow', [1426, 28, 72], [1410, -8, 144], 11, 2.5); clav('hollow under the collar bone', [1385, 44, 88], [1385, 20, 138], 24, -1.2)
  // When she bends forward the belly folds once, softly, and not the same on both sides. bend: the height is reached at 45 degrees.
  const fold = (n, [y, x, z], wide, tilt, r, high) => trunk.push({ n, t: 'b', v: [x * zone(y, B.deep), Y(y), z, 55, r, wide, rad(tilt), 0, 0], high: high + Math.sign(high) * 0.15 * more.waist, k: 0, bones: ['chest'], pair: false, bend: true })
  fold('fold of the belly, right part', [1106, 88, 42], 62, -11, 15, -4.5); fold('fold of the belly, left part', [1090, 90, -50], 46, 9, 20, -2.5); fold('belly under the fold', [1058, 94, 10], 80, 3, 28, 6); fold('belly over the fold', [1142, 80, 26], 60, -7, 22, 2.5)
  H('notch of the neck', 1424, 1414, 0, 0, 14, -5)

  // ---- Limbs. An outline from joint to joint: [t, middle forward, middle outward, front, back, inner, outer, power]; t 0 and 1 are the joints.
  // One outline for both bones; the joint between them bends it (see carry). t 0 to 1 is the upper bone, 1 to 2 the lower one.
  const limb = (list, joints, zones, bones, rows, caps) => {
    const [A, K, E] = joints.map((j) => J[j]), d = unit3(add(E, A, -1)), L = Math.hypot(...add(E, A, -1)), f = unit3(add([1, 0, 0], d, -d[0])), c = cross(d, f), o = c[2] < 0 ? c.map((v) => -v) : c, along = (t) => (t < 1 ? add(A, add(K, A, -1), t) : add(K, add(E, K, -1), t - 1))
    const mm = (t) => dot(add(along(t), A, -1), d), side = (t) => { const p = add(along(t), A, -1); return [dot(p, f), dot(p, o)] }
    const swing = bones[0] === 'upper' && even(rows.map(([t, x, y]) => [mm(t), x, y, 0, 0, 0, 0, 0])).rows.map((r) => r[1])
    const w = { ...(swing && { swing }), n: bones.join(' and '), t: 's', v: [...A, ...d, ...f, ...o], caps, k: 1, bones, pair: true, rest: true, tab: even(rows.map(([t, x, y, ...r]) => { const g = lerp(more[zones[0]], more[zones[1]], Math.min(1, Math.max(0, t * 5 - 4.5))), [u, v] = side(t); return [mm(t), x + u, y + v, ...r.slice(0, 4).map((q) => q * (bones[0] === 'thigh' ? alongLeg : alongArm)(t) * (1 + (M - 1) * 0.4) + g), r[4]] })) }
    list.push(w); const h = hills(list, w, bones[0], () => true), from = (s) => (n, t0, t1, a0, a1, wide, high, q = {}) => h.belly(n, mm(t0 + s), mm(t1 + s), a0, a1, wide, high, { bone: bones[s], rest: true, ...q }); return [from(0), from(1)]
  }
  const leg = []
  const [thigh, shin] = limb(leg, ['hip', 'knee', 'ankle'], ['thigh', 'shin'], ['thigh', 'shin'], [
    [-0.12, 0, -14, 40, 42, 34, 32, 2.1], [0.03, 0, -3, 76, 82, 70, 60, 2.1], [0.17, 2, -2, 89, 94, 82, 65, 2.12], [0.32, 5, -1, 92, 93, 80, 70, 2.12], [0.48, 7, 0, 87, 83, 73, 71, 2.12], [0.64, 6, 0, 79, 72, 64, 65, 2.12], [0.79, 4, -1, 69, 61, 54, 56, 2.12], [0.92, 1, -2, 62, 58, 48, 48, 2.1], [1, 0, -2, 61, 56, 46, 46.5, 2.1],
    [1.08, 0, -2, 55, 57, 46, 47, 2.08], [1.15, 0, -1, 49, 60, 49, 50, 2.05], [1.27, 0, 0, 46, 70, 52, 53, 2], [1.4, 0, 0, 43, 69, 47, 48, 2], [1.55, 0, 0, 40, 58, 38, 45, 2], [1.7, 0, 0, 36, 45, 30.5, 47.5, 2], [1.84, 0, 0, 33, 43, 30, 49.8, 2], [1.94, 0, 0, 35, 46, 29.5, 37.5, 2], [2.02, 2, 0, 36, 43, 28, 33, 2.1],
  ], [40, 20])
  thigh('gluteus maximus, lower fold', 0.29, 0.29, 168, 196, 34, -3.5); thigh('rectus femoris', 0.14, 0.84, 12, 2, 26, 5); thigh('vastus lateralis', 0.3, 0.94, 66, 44, 28, 5); thigh('vastus medialis', 0.66, 0.98, -50, -36, 21, 7)
  thigh('adductors', 0.1, 0.5, -88, -96, 34, 4); thigh('sartorius', 0.12, 0.8, 34, -72, 18, -1.6); thigh('iliotibial band', 0.35, 0.95, 96, 92, 16, -4)
  thigh('biceps femoris', 0.3, 0.98, 160, 138, 19, 4); thigh('semitendinosus', 0.3, 0.98, -158, -138, 19, 4); thigh('knee cap', 0.945, 1.025, 0, 2, 22, 7, { bony: true }); thigh('hollow behind the knee', 0.86, 1.1, 180, 180, 26, -8)
  thigh('hollow beside the knee cap, outer', 0.95, 1.03, 48, 44, 17, -3.5); thigh('hollow beside the knee cap, inner', 0.96, 1.03, -48, -44, 17, -3); thigh('hollow over the knee cap', 0.905, 0.912, -9, 9, 17, -2.5)
  shin('tibial tuberosity', 0.1, 0.16, 0, -2, 15, 2.2, { bony: true }); shin('edge of the tibia', 0.14, 0.95, -4, -16, 9, 3, { bony: true }); shin('inner face of the tibia', 0.16, 0.85, -48, -56, 15, -3); shin('tibialis anterior', 0.1, 0.66, 30, 14, 16, 4)
  shin('gastrocnemius, inner head', 0.06, 0.47, -136, -146, 25, 11); shin('gastrocnemius, outer head', 0.05, 0.4, 134, 146, 23, 9); shin('soleus, outer', 0.35, 0.76, 112, 132, 15, 3); shin('soleus, inner', 0.42, 0.78, -112, -132, 15, 3); shin('line between the calf heads', 0.12, 0.5, 180, 180, 9, -6)
  shin('hollow beside the heel cord, outer', 0.78, 1.0, 128, 124, 13, -5.5); shin('hollow beside the heel cord, inner', 0.78, 1.0, -128, -124, 13, -5.5); shin('inner ankle bone', 0.935, 0.985, -78, -76, 21, 6, { bony: true })
  const thighAt = ([y, x, z], r, k, n, o = {}) => leg.push({ n, t: 'e', v: [x * B.deep.hip * round(y), Y(y), z * B.wide.hip * round(y), ...r.map((v) => v * round(y) * (1 + (M - 1) * 0.4) + more.hip), ...(o.turn ?? [0, 0, 0])], k, bones: ['pelvis', 'thigh'], share: o.share ?? 0.4 })
  thighAt([893, -72, 68], [82, 86, 76], 60, 'gluteus maximus', { turn: [0.25, 0, 0] }); thighAt([985, -32, 88], [62, 72, 42], 64, 'gluteus medius', { share: 0.15 }); thighAt([905, -6, 108], [60, 84, 35], 60, 'greater trochanter')

  const FOOT = 1.055 // length of the foot against the reference outline
  // Foot: an outline from the heel to the ball, front is up, back is down.
  const F = B.foot, A = J.ankle, place = ([x, y, z]) => [A[0] + x * F, (y - 1) * F, A[2] + z * F], along = unit3([1, 0, 0.09]), fo = { n: 'foot', t: 's', caps: [17, 10], k: 46, bones: ['foot'], pair: true, v: [...place([-48, 0, -3]), ...along, 0, 1, 0, ...cross([0, -1, 0], along).map((v, i, a) => (a[2] < 0 ? -v : v))] }
  // [mm from the back of the heel, middle up, middle outward, up, down, inner, outer, power]
  fo.tab = even([[8, 32, 0, 28, 29, 23, 23, 2.2], [26, 31, 0, 38, 30, 28, 31, 2.4], [52, 30, 0, 44, 29, 31, 41, 2.5], [80, 30, 0, 44, 28, 32, 46, 2.5], [110, 28, 0, 34, 26, 35, 46, 2.4], [140, 24, 0, 25, 22, 39, 52, 2.4], [156, 17, -1, 13, 15, 38, 49, 2.2], [168, 13.5, -1, 7, 10, 30, 38, 2.1]].map(([t, u, o, ...r]) => [t * FOOT * F, u * F, o * F, ...r.slice(0, 4).map((v) => v * F + more.foot), r[4]]))
  leg.push(fo, { n: 'heel', t: 'e', v: [...place([-42, 42, -3]), 27, 34, 27, 0, 0, 0], k: 26, bones: ['foot'], pair: true }, { n: 'heel cord', t: 'c', v: [A[0] - 27, A[1] + 150, A[2] - 1, ...place([-45, 56, -3]), 5, 15], k: 26, bones: ['shin', 'foot'], pair: true }, { n: 'outer ankle bone', t: 'e', v: [A[0] - 21, A[1] + 21, A[2] + 23, 22, 63, 17, 0, 0, 0], k: 16, bones: ['shin'], pair: true }); const fh = hills(leg, fo, 'foot', () => true)
  fh.belly('arch of the foot', 72 * F, 132 * F, -128, -132, 22, -11, { deep: 26 }); fh.belly('instep', 74 * F, 146 * F, -18, -26, 16, 4, { bony: true }); fh.belly('ball of the big toe', 158 * F, 176 * F, -92, -90, 14, 3, { bony: true }); fh.belly('outer edge of the foot', 92 * F, 104 * F, 104, 104, 13, 2)
  // Toes: [outward at the ball, outward at the tip, web, middle joint, tip, radius at the web, at the middle joint, at the tip, height of the middle joint]. A root goes from the ball of the foot to the web and joins softly; the toe after it is free. The nail as on the fingers.
  ;[[-24, -29, 174, 198, 225, 13, 12.6, 10.8, 14.5], [-9, -11, 179, 202, 225, 9.2, 8.6, 7.1, 18], [7, 2, 176, 197, 216, 9, 8.6, 6.9, 18], [25, 19, 171, 190, 209, 9, 8.4, 6.7, 17], [42, 33, 162, 178, 195, 9, 8.6, 6.7, 17.2]].forEach(([z0, z1, w, m, e, r, g, t, y], i) => {
    const at = (u, h) => place([u * FOOT - 48, h, lerp(z0, z1, Math.min(1, Math.max(0, (u - 140) / (e - 140)))) + u * 0.05]), toe = (n, a, b, r0, r1, k) => leg.push({ n: 'toe ' + (i + 1) + n, t: 'c', v: [...a, ...b, r0 * F, r1 * F], k, bones: ['foot', 'foot'] }), A1 = at(w - 38, 26 - i * 2), W1 = at(w - 3, 16.5 - i * 0.1), P = at(m, y), E = at(e - t / FOOT, t + 1.4)
    toe(' root', A1, W1, r + 1, r, 18); toe('', at(w - 8, 16), P, r, g, i ? 4 : 6); toe(' end', P, E, g, t, 1.5)
    const d = unit3(add(E, P, -1)), up = unit3(add([0, 1, 0], d, -d[1])), l = i ? 0.62 : 0.8; toe(' nail', add(add(E, d, -t * l), up, 1.4), add(add(E, d, 0.7), up, 1.4), lerp(t, g, t * l / Math.hypot(...add(E, P, -1))) - 0.6, t - 0.6, 0.05) })

  // ---- Arm.
  const arm = []
  const [upper, fore] = limb(arm, ['shoulder', 'elbow', 'wrist'], ['upper', 'fore'], ['upper', 'fore'], [
    [0, 0, -13.5, 40.5, 40.5, 32.5, 35.5, 2], [0.05, 0, -13.5, 40.5, 40.5, 32.5, 35.5, 2], [0.12, 0, -12.8, 41.5, 41.5, 34, 37, 2], [0.28, 0, -9, 43, 44, 37, 40, 2.05], [0.45, 0, -4, 42, 43, 38, 38, 2.05], [0.62, 0, -1, 40, 41, 36, 36, 2.05], [0.78, 0, 0, 37, 38, 34, 35, 2.05], [0.92, 0, 0, 33, 34, 33, 34, 2.1], [1, 0, 0, 33, 33, 34, 35, 2.1],
    [1.1, 1, 0, 37, 34, 37, 37, 2.07], [1.22, 1, 0, 39, 35, 38, 39, 2.05], [1.38, 1, 0, 36, 33, 34, 35, 2.05], [1.55, 1, 0, 30, 32, 28, 29, 2.05], [1.72, 1, 0, 26.5, 30, 22, 24, 2.1], [1.86, 1, 0, 28, 30, 18.5, 18.5, 2.1], [1.97, 1, 0, 30, 30, 17, 17, 2.1], [2.05, 1, 0, 27, 27, 14.5, 15, 2.1],
  ], [26, 24])
  upper('biceps', 0.3, 0.9, 4, -6, 19, 5); upper('triceps, long head', 0.15, 0.72, -158, -166, 19, 4); upper('triceps, outer head', 0.2, 0.7, 138, 150, 18, 4); upper('groove under the deltoid', 0.44, 0.62, 78, 74, 14, -3); upper('inner groove of the arm', 0.3, 0.86, -84, -84, 11, -3)
  upper('outer bone of the elbow', 0.95, 0.99, 108, 104, 24, 3.5, { bony: true }); upper('inner bone of the elbow', 0.975, 1.0, -100, -100, 14, 2.5, { bony: true })
  fore('brachioradialis', -0.06, 0.52, 48, 22, 17, 4); fore('flexors of the forearm', 0.02, 0.56, -62, -40, 20, 4); fore('extensors of the forearm', 0.08, 0.6, 112, 120, 17, 3); fore('point of the elbow', -0.02, 0.05, 180, 180, 15, 5, { bony: true }); fore('head of the ulna', 0.905, 0.95, 146, 146, 10, 6.5, { bony: true }); for (const [n, a, h] of [['long palm tendon', -86, 2], ['tendon of the wrist, thumb side', -64, 1.8]]) fore(n, 0.72, 1.0, a - 4, a, 4, h, { deep: 9 }); fore('hollow beside the head of the ulna', 0.93, 0.97, 104, 104, 11, -1.6)
  const S = J.shoulder, ball = (n, at, r, k, o = {}) => arm.push({ n, t: 'e', v: [...add(S, at), ...r.map((v) => v * (1 + (M - 1) * 0.5) + more.upper), ...(o.turn ?? [0, 0, 0])], k, bones: ['chest', 'upper'], share: o.share ?? 0, lift: o.lift })
  for (const [n, a, b, r] of [['deltoid, front', [18, -22, -20], [8, -122, 8], [28, 15]], ['deltoid, back', [-23, -17, -22], [-8, -122, 8], [28.5, 15]]]) arm.push({ n, t: 'c', v: [...add(S, a), ...add(S, b), ...r.map((v) => v * (1 + (M - 1) * 0.5) + more.upper)], k: 30, bones: ['chest', 'upper'], lift: [1, 0], follow: 0.75 })
  { const f = 1 + (M - 1) * 0.5; arm.push({ n: 'deltoid, middle', t: 'e', v: [...add(S, [0, -36, 2]), 41 * f + more.upper, 80, 40 * f + more.upper, 0, 0, 0], k: 30, bones: ['upper', 'upper'] }) } // an ellipsoid: the round cone showed a ring where its ball meets its side
  ball('acromion', [-12, -11, -34], [29, 22, 28], 40, { share: 0, lift: 1 })
  for (const [n, a, b, r] of [['pectoralis, fold in front of the armpit', [24, -44, -78], [14, -62, -14], [30, 16]], ['latissimus and teres, fold behind the armpit', [-34, -62, -72], [-16, -62, -14], [32, 17]]]) arm.push({ n, t: 'c', v: [...add(S, a), ...add(S, b), ...r.map((v) => v * (1 + (M - 1) * 0.5) + more.upper)], k: 40, bones: ['chest', 'upper'], lift: [0.4, 0] })
  // The folds of the armpit get long as the arm rises: from the side of the chest to the arm. At rest they are small and inside the chest (v); raised: the form with the arm at 150 degrees.
  for (const [n, a, b, r, at] of [['pectoralis, long fold', [26, -86, -84], [19, -82, -3], [28.5, 25.5], [4, -84, -112]], ['latissimus, long fold', [-38, -132, -66], [-22, -92, 0], [32, 29], [-30, -112, -112]]]) { const R = r.map((v) => v * (1 + (M - 1) * 0.5) + more.upper); arm.push({ n, t: 'c', v: [...add(S, at, 1), ...add(S, add(at, [0, 14, 0])), ...R.map((v) => v * 0.6)], raised: [...add(S, a), ...add(S, b), ...R], k: 50, bones: ['chest', 'upper'] }) }
  // Hand: right hand in the frame of the palm, straight, as the bones of the solver have it at rest. The poses bend it.
  const h1 = B.hand, W = J.wrist, put = (p) => p.map((v, i) => W[i] + v * h1), fat = B.fat.hand
  const hand = (n, p, q, r, k, a = 'palm', b = a) => arm.push({ n, t: 'c', v: [...put(p), ...put(q), r[0] * h1 + fat, r[1] * h1 + fat], k, bones: [a, b] })
  /** A soft hill or a crease on the hand. along: the long axis, out: out of the skin. */
  const dent = (n, at, along, out, [wide, long, deep], high, bone) => { const y = unit3(along), x = unit3(add(out, y, -dot(out, y))), z = cross(x, y); arm.push({ n, t: 'b', v: [...put(at), deep * h1, long * h1, wide * h1, ...turnOf([...x, ...y, ...z])], high, k: 0, bones: [bone] }) }
  // The palm: one outline from the wrist to the knuckles. [mm down from the wrist, middle to the back, middle to the thumb, back, palm, little finger, thumb, power]
  arm.push({ n: 'palm', t: 's', caps: [12, 12], k: 20, bones: ['palm'], pair: true, v: [...put([0, 0, 0]), 0, -1, 0, 0, 0, 1, 1, 0, 0], tab: even([[-16, 0, 0, 9, 9, 17, 16, 2.1], [0, 0, 0, 16, 17, 26, 24, 2.15], [14, 0, 0, 18, 20, 31, 27, 2.25], [32, 0, 0, 15.5, 19, 36, 26, 2.3], [52, 0, 0, 13.5, 17.5, 39.5, 28, 2.4], [68, -0.5, 0, 12, 14.5, 40, 29, 2.45], [82, -1, 0, 7.5, 10, 36, 26, 2.3]].map((q) => q.slice(0, 7).map((v, i) => v * h1 + (i > 2 ? more.hand : 0)).concat(q[7]))) })
  hand('ball of the thumb', [14, -20, -9], [28, -50, -14], [14, 11], 14); hand('outer pad', [-20, -18, -9], [-28, -58, -8], [11, 9.5], 8)
  const digit = (f, turns, first) => {
    const n = f.n, r = f.r, starts = [f.at], w = (m, v) => [0, 1, 2].map((i) => m[3 * i] * v[0] + m[3 * i + 1] * v[1] + m[3 * i + 2] * v[2])
    f.long.forEach((l, j) => starts.push(add(starts[j], w(turns[j], [0, -l, 0]))))
    const at = (j, t, o = 0) => add(add(starts[j], w(turns[j], [0, -t, 0])), w(turns[j], [0, 0, o])), side = (j) => w(turns[j], [1, 0, 0]), out = (j) => w(turns[j], [0, 0, 1]), [l1, l2, l3] = f.long
    const bone = (j, t0, t1, o, q, r0, r1, k, name, from = n + (j + 1)) => { const x = side(j), a = at(j, t0, o), e = at(j, t1, o); hand(n + ' ' + name, add(a, x, q), add(e, x, q), [r0, r1], k, from, n + (j + 1)) }, lean = f.lean
    // The root joins the palm softly. The finger after it joins the others hardly at all, so it is free down to the web.
    if (first) bone(0, -16, 4, 0, 0, r[0], r[0] + 0.4, first, 'root', 'palm')
    bone(0, 0, l1, 0, 0, r[0], r[1], first ? 4.2 : 14, '1'); bone(1, 0, l2, 0, 0, r[1], r[2], first ? 0.6 : 5, '2'); bone(2, 0, l3 - r[3] - 1, 0, 0, r[2], r[3], 0.6, '3')
    // Soft pads between the joints on the palm side; a flat, narrower tip.
    const pad = (j, t, l, r1, q, high) => dent(n + ', pad ' + (j + 1), add(at(j, t, -r1), side(j), q), w(turns[j], [0, -1, 0]), out(j).map((v) => -v), [r1 * 0.95, l, r1], high, n + (j + 1))
    pad(0, l1 * 0.6, l1 * 0.24, r[1], lean, 0.9); pad(1, l2 * 0.5, l2 * 0.3, r[2], lean, 0.6); pad(2, l3 * 0.42, l3 * 0.3, r[2] * 0.9, 0, 0.6)
    // Creases only on the palm side; low folds over the middle joint.
    for (const j of [1, 2]) dent(n + ', crease ' + j, at(j, 0, -r[j] - 3), side(j), out(j).map((v) => -v), [3.1, r[j] * 0.75, 3.6], -0.55, n + j)
    if (first) dent(n + ', middle joint', at(1, 0, r[1] + 2), side(1), out(1), [11, r[1] * 0.7, 4], 0.4, n + '1')
    // The nail: a second round cone in the last bone, a little thinner and moved to the back. So only a strip stands out, with a round end behind and a free edge.
    const e = l3 - r[3] - 1, from = e - 6.4 * (r[3] / 4.8), thick = (t) => lerp(r[2], r[3], t / e) - 0.6
    bone(2, from, e + 0.9, 1.4, 0, thick(from), thick(e), 0.05, 'nail')
    return { at, side: side(0), out: out(0), l1 }
  }
  const roots = FINGERS.map((f) => { const m = rowsOf([0, rad(f.roll), 0]), c = digit(f, [m, m, m], 9); dent('knuckle of the ' + f.n, c.at(0, -1, f.r[0] + 2), c.side, c.out, [7, 9, 7], 1.6, 'palm'); return c })
  // The web between the fingers: on the palm side it ends 20 to 24 mm past the knuckle, on the back it slopes up to the knuckles.
  roots.slice(1).forEach((c, i) => { const b = roots[i]; hand('web ' + (i + 1), b.at(0, i === 2 ? 11 : 14, -2.6), c.at(0, 13, -2.6), [4.6, 4.6], 4, FINGERS[i].n + '1', FINGERS[i + 1].n + '1') })
  const tb = digit(THUMB, [THUMB.turn, THUMB.turn2, THUMB.turn2], 0); hand('web of the thumb', tb.at(0, tb.l1 * 0.84), [20, -72, -2.5], [6, 7.5], 24, 'thumb1', 'palm'); hand('fold between thumb and index finger', tb.at(0, tb.l1 * 0.9, -1), roots[0].at(0, 9, -5), [5.2, 4.6], 14, 'thumb1', 'index1')
  dent('crease round the ball of the thumb', [6, -44, -14], [0.36, 0.93, 0], [0, 0, -1], [3.2, 26, 9], -1.6, 'palm'); dent('crease of the palm, lower', [1, -58, -13], [0.95, -0.3, 0], [0, 0, -1], [3.1, 24, 8], -1.1, 'palm'); dent('crease of the palm, upper', [-10, -70, -14], [0.94, -0.33, 0], [0, 0, -1], [3.1, 21, 8], -1.1, 'palm'); dent('hollow of the palm', [-3, -46, -14], [0, 1, 0], [0, 0, -1], [15, 24, 12], -2.4, 'palm')
  // Nobody is the same on both sides. The difference comes from the name, so it is always the same.
  const odd = (n, i) => { let h = 7 + 31 * i + 101 * (B.seed ?? 0); for (const c of n) h = (h * 33 + c.charCodeAt(0)) % 9973; return (h / 4986 - 1) * (B.uneven ?? 0) }
  for (const l of [trunk, leg, arm]) for (const p of l) if (p.pair !== false && (p.t === 'e' || p.t === 'b')) p.odd = [1, 2, 3, 4, 5].map((i) => odd(p.n, i))
  return { trunk, limbs: [{ n: 'leg', k: 48, reach: [700, 790], parts: leg }, { n: 'arm', k: 44, reach: [1215, 1310], parts: arm }], joints: J }
}

/** The bones that the shapes name, in the order of the matrices of docs/studies/rummage/figure.js: [right, left]. The three parts of a finger: index1 to thumb3. */
export const BONE_INDEX = Object.freeze({ pelvis: [0, 0], chest: [1, 1], upper: [2, 8], fore: [3, 9], palm: [45, 77], thigh: [10, 13], shin: [11, 14], foot: [12, 15], ...Object.fromEntries(['index', 'middle', 'ring', 'little', 'thumb'].flatMap((f, i) => [1, 2, 3].map((j) => [f + j, [45 + 3 * i + j, 77 + 3 * i + j]]))) })

const MIRROR = { e: [1, 1, -1, 1, 1, 1, -1, -1, 1], c: [1, 1, -1, 1, 1, -1, 1, 1], s: [1, 1, -1, 1, 1, -1, 1, 1, -1, 1, 1, -1] }; MIRROR.b = MIRROR.e
const rowsOf = ([x, y, z]) => {
  const a = Math.hypot(x, y, z); if (a < 1e-9) return [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c; x /= a; y /= a; z /= a
  return [c + t * x * x, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, c + t * y * y, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, c + t * z * z]
}
const times = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]))
const turnOf = (m) => {
  const c = Math.min(1, Math.max(-1, (m[0] + m[4] + m[8] - 1) / 2)), a = Math.acos(c), w = [m[7] - m[5], m[2] - m[6], m[3] - m[1]], l = Math.hypot(...w)
  if (l > 1e-9) return w.map((v) => (v / l) * a)
  if (c > 0) return [0, 0, 0]
  const d = [m[0], m[4], m[8]].map((v) => Math.sqrt(Math.max(0, (v + 1) / 2))), i = d.indexOf(Math.max(...d)); return [0, 1, 2].map((j) => (j === i ? d[i] : m[3 * i + j] / (2 * d[i])) * Math.PI) // half a turn
}
/** The places that bend as an arc: lower bone, upper bone, heights at rest between which the angle grows, middle line. The bones hold the ends of an arc, so its radius is half its length through tan(half the angle); the skin on the inner side folds when that is less than its depth, the way from the middle line to it. The knee is 58 mm deep at the back: with 100 mm the skin folds from 82 degrees on (with 52 mm it did from 48: a sharp crease in a step), and 2 mm stay over the kneecap. The elbow is 36 to 42 mm deep at the front: with 84 mm the skin folds from about 91 degrees on (with 40 mm it did from 51), and 4.7 mm stay over the point of the elbow. Record: docs/people-body/garments.md, "Faults". */
const bends = (J) => ({ trunk: ['pelvis', 'chest', 960, 1250, 0, 0], leg: ['shin', 'thigh', J.knee[1] - 50, J.knee[1] + 50, J.knee[0], J.knee[2]], arm: ['fore', 'upper', J.elbow[1] - 42, J.elbow[1] + 42, J.elbow[0], J.elbow[2]] })
/** Joint of collar bone and breast bone, right side; the shoulder girdle turns about it. */
const COLLAR = [30, 1402, 22]
export const FRAMES = 21
/** Frames [place at rest 3, turn 9 (rows), place 3, width]. The angle grows evenly in a knee and an elbow, and with a soft start and end in the spine. width: where the bones make the middle line shorter, the section grows, so that the volume stays. */
function arc([lower, upper, from, to, x, z], M, side, unit) {
  const m = (b) => Array.from({ length: 12 }, (_, i) => M[12 * BONE_INDEX[b][side] + i] * (i % 4 === 3 ? unit : 1)), P = m(lower), C = m(upper), R = (q) => [q[0], q[1], q[2], q[4], q[5], q[6], q[8], q[9], q[10]], mul = times, flip = (a) => [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => a[i])
  if (side) z = -z; const on = (q, p) => [0, 4, 8].map((r) => q[r] * p[0] + q[r + 1] * p[1] + q[r + 2] * p[2] + q[r + 3]), w = turnOf(mul(flip(R(P)), R(C))), n = FRAMES, soft = lower === 'pelvis' ? 0.8 : 0, ease = (f) => lerp(f, f * f * (3 - 2 * f), soft), dy = (to - from) / (n - 1), at = (f) => mul(R(P), rowsOf(w.map((v) => v * f))), pos = [on(P, [x, from, z])]
  for (let i = 1; i < n; i++) { const Q = at(ease((i - 0.5) / (n - 1))); pos.push([0, 1, 2].map((r) => pos[i - 1][r] + Q[3 * r + 1] * dy)) }
  const miss = add(on(C, [x, to, z]), pos[n - 1], -1), F = pos.map((p, i) => [x, from + i * dy, z, ...at(ease(i / (n - 1))), ...add(p, miss, i / (n - 1))])
  return F.map((f, i) => [...f, i && i < n - 1 ? 1 + (soft ? 1.1 : 1.4) * Math.sin((Math.PI * i) / (n - 1)) ** 2 * (Math.min(1.12, Math.max(0.95, Math.sqrt((2 * dy) / Math.hypot(...add(F[i + 1].slice(12), F[i - 1].slice(12), -1))))) - 1) : 1])
}
/**
 * The shapes carried by the bones. M: 12 numbers for each matrix (3 rows, from the rest pose to the world), lengths in units of `unit` mm.
 * A round cone has a bone for each end; an ellipsoid has one bone, or two with the share of the second one. Sweeps and hills have one bone.
 * The trunk stays in its rest frame, and its arc bends it; its parts with a second bone (the shoulder end of the trapezius) follow that bone there.
 * Parts of a limb with rest: true stay in the rest frame too, and the arc of the knee or the elbow bends them. box: lowest and highest corner, right and left.
 * Result: { trunk: [{ ...part, v: right, w: left }], limbs: [{ n, k, parts: [{ ...part, v, w }], arcs: [right, left], box }], arc }, no mirror image left.
 */
export function carry(shapes, M, unit = 1000) {
  const mat = (b, side) => Array.from(M.slice(12 * BONE_INDEX[b][side], 12 * BONE_INDEX[b][side] + 12)), C = mat('chest', 0)
  const toRest = (q) => { const d = [0, 1, 2].map((r) => q[r] - C[4 * r + 3] * unit); return [0, 1, 2].map((j) => C[j] * d[0] + C[4 + j] * d[1] + C[8 + j] * d[2]) }
  const point = (m, p) => [0, 4, 8].map((r) => m[r] * p[0] + m[r + 1] * p[1] + m[r + 2] * p[2] + m[r + 3] * unit), way = (m, p) => [0, 4, 8].map((r) => m[r] * p[0] + m[r + 1] * p[1] + m[r + 2] * p[2])
  // Collar bone and shoulder blade go up with an arm that is more than 60 degrees from the body, a third of the angle above that. The solver has no such joint, so only the skin does it: lift, a share for each end.
  const raise = [0, 1].map((side) => { const a = Math.acos(Math.min(1, Math.max(-1, dot(unit3(way(mat('upper', side), [0, 1, 0])), unit3(way(C, [0, 1, 0])))))), over = a - Math.PI / 3, s = Math.PI / 18; return (over > s ? over : over < -s ? 0 : (over + s) ** 2 / (4 * s)) / 3 })
  const lifted = (p, side, f) => { if (!f) return p; const a = raise[side] * f * (side ? -1 : 1), z0 = side ? -COLLAR[2] : COLLAR[2], y = p[1] - COLLAR[1], z = p[2] - z0; return [p[0], COLLAR[1] + y * Math.cos(a) + z * Math.sin(a), z0 - y * Math.sin(a) + z * Math.cos(a)] }
  // The lower half of the shoulder blade goes with the bone (shoulder-blade.js).
  const S0 = shapes.joints.shoulder, girdle = [0, 1].map((side) => { const a = way(mat('upper', side), [0, -1, 0]); return shoulderGirdle([0, 1, 2].map((j) => C[j] * a[0] + C[4 + j] * a[1] + C[8 + j] * a[2]), !!side, { joint: S0, sc: COLLAR, ac: [S0[0] - 12, S0[1] + 15, S0[2] - 24] }) })
  const one = (part, side, twin, trunk) => {
    let v = part.v; if (side && twin) v = v.map((x, i) => x * MIRROR[part.t][i])
    if (side && twin && part.odd) v = v.map((x, i) => (i < 3 ? x + part.odd[i] * 1.5 : i < 6 ? x * (1 + 0.015 * part.odd[3]) : x))
    if (part.lift && raise[side] > 0) { const [l0, l1] = [part.lift].flat().length > 1 ? part.lift : [part.lift, part.lift]; v = part.t === 'c' ? [...lifted(v.slice(0, 3), side, l0), ...lifted(v.slice(3, 6), side, l1), v[6], v[7]] : [...lifted(v.slice(0, 3), side, l0), ...v.slice(3, 6), ...turnOf(times(rowsOf([(side ? -1 : 1) * -raise[side] * l0, 0, 0]), rowsOf(v.slice(6, 9))))] }
    if (part.blade) { const m = girdle[side].blade, p = [0, 4, 8].map((r) => m[r] * v[0] + m[r + 1] * v[1] + m[r + 2] * v[2] + m[r + 3]); v = part.t === 'c' ? [...p, ...v.slice(3)] : [...p, ...v.slice(3, 6), ...turnOf(times([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]], rowsOf(v.slice(6, 9))))] } // of a round cone only the first end
    const [a, b = a] = part.bones, f = part.share ?? 0
    if (trunk) { if (part.t !== 'c' || !f) return v; const p = v.slice(3, 6); return [...v.slice(0, 3), ...p.map((x, i) => x + (toRest(point(mat(b, side), p))[i] - x) * f), v[6], v[7]] }
    const A = mat(a, side), Bm = mat(b, side)
    if (part.rest) return v
    if (part.t === 's') return [...point(A, v.slice(0, 3)), ...[3, 6, 9].flatMap((i) => way(A, v.slice(i, i + 3)))]
    const at = (p, end) => { const q = point(end && !f ? Bm : A, p); if (!f) return q; const w = point(Bm, p); return q.map((x, i) => x + (w[i] - x) * f) }
    if (part.raised) { const e = side && twin ? part.raised.map((x, i) => x * MIRROR.c[i]) : part.raised, h = Math.min(1, Math.max(0, (girdle[side].lift - 0.6) / 1.3)), u = h * h * (3 - 2 * h), mix = (p, q) => p.map((x, i) => x + (q[i] - x) * u); return [...point(A, mix(v.slice(0, 3), e.slice(0, 3))), ...mix(point(A, v.slice(3, 6)), point(Bm, e.slice(3, 6))), ...mix(v.slice(6), e.slice(6))] }
    // follow: the start goes with the arm for this share, so that no end of a muscle stays under a raised arm.
    if (part.follow) { const p = v.slice(0, 3), q = point(A, p), w = point(Bm, (side && twin ? flipZ(part.v) : part.v).slice(0, 3)); return [...q.map((x, i) => x + (w[i] - x) * part.follow), ...point(Bm, v.slice(3, 6)), v[6], v[7]] }
    if (part.t === 'c') return [...at(v.slice(0, 3), 0), ...at(v.slice(3, 6), 1), v[6], v[7]]
    const R = rowsOf(v.slice(6, 9)), T = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => R[3 * i] * A[4 * j] + R[3 * i + 1] * A[4 * j + 1] + R[3 * i + 2] * A[4 * j + 2]))
    return [...at(v.slice(0, 3), 0), v[3], v[4], v[5], ...turnOf(T)]
  }
  // How far the chest is bent forward against the pelvis, 1 at 45 degrees.
  const P = mat('pelvis', 0), up = way(C, [0, 1, 0]), ahead = way(P, [1, 0, 0]), level = way(P, [0, 1, 0]), fold = Math.min(1.5, Math.max(0, Math.atan2(dot(up, ahead), dot(up, level)) / (Math.PI / 4)))
  const flat = (p, side) => (p.lift && p.high < 0 ? Math.max(0, 1 - 2.5 * raise[side]) : 1) // the hollows round the collar bone fill up as the shoulder rises
  const other = (p) => (p.bend ? { high: p.high * fold } : p.t === 'b' && p.pair ? { high: p.high * flat(p, 0), highw: p.high * (1 + 0.08 * (p.odd?.[4] ?? 0)) * flat(p, 1) } : {})
  const Q = bends(shapes.joints), boxOf = (parts, side) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], put = (p, r) => p.forEach((x, i) => { lo[i] = Math.min(lo[i], x - r - 8); hi[i] = Math.max(hi[i], x + r + 8) })
    for (const q of parts) {
      const v = side ? q.w : q.v; if (q.t === 'b') continue
      if (q.t === 's') { const T = (side && q.tabw) || q.tab; [[T.lo, T.rows[0], q.caps[0]], ...T.rows.map((r, i) => [lerp(T.lo, T.hi, i / (STEPS - 1)), r, Math.max(...r.slice(2, 6))]), [T.hi, T.rows[STEPS - 1], q.caps[1]]].forEach(([t, r, R]) => { const p = add(add(add(v.slice(0, 3), v.slice(3, 6), t), v.slice(6, 9), r[0]), v.slice(9, 12), r[1]); put(q.rest ? point(mat(q.bones[p[1] > shapes.joints[q.bones[0] === 'thigh' ? 'knee' : 'elbow'][1] ? 0 : 1], side), p) : p, R) }) }
      else if (q.t === 'c') { put(v.slice(0, 3), v[6]); put(v.slice(3, 6), v[7]) } else put(v.slice(0, 3), Math.max(...v.slice(3, 6)))
    }
    return [lo, hi]
  }
  // The upper end of the arm lies towards the body from the joint, also when the arm goes up.
  const swung = (p, side) => { if (!p.swing) return {}; const A = mat('upper', side), d = p.v.slice(3, 6), c = dot(way(A, d), way(C, d)), u = Math.min(1, Math.max(0, -c / 0.85)), up = u * u * (3 - 2 * u)
    // Above the level of the shoulder the upper end gets thinner: there it is the inside of the armpit, not the round of the shoulder.
    const thin = (i) => { const t = Math.max(0, 1 - lerp(p.tab.lo, p.tab.hi, i / (STEPS - 1)) / 110); return 1 - 0.46 * up * t * t * (3 - 2 * Math.min(1, t)) }
    return { [side ? 'tabw' : 'tab']: { ...p.tab, rows: p.tab.rows.map((r, i) => [r[0], r[1] + p.swing[i] * (c - 1), ...r.slice(2, 6).map((x) => x * thin(i)), r[6]]) } } }
  const trunk = shapes.trunk.map((p) => ({ ...p, v: one(p, 0, p.pair, true), ...(p.pair && { w: one(p, 1, true, true) }), ...other(p) })), both = boxOf(trunk, 0); boxOf(trunk.filter((p) => p.w), 1).forEach((q, i) => q.forEach((x, k) => { both[i][k] = i ? Math.max(both[i][k], x) : Math.min(both[i][k], x) }))
  return { trunk, box: both, arc: arc(Q.trunk, M, 0, unit), limbs: shapes.limbs.map((l) => { const parts = l.parts.map((p) => ({ ...p, ...other(p), ...swung(p, 1), ...swung(p, 0), v: one(p, 0, true), w: one(p, 1, true) })); return { ...l, parts, box: [boxOf(parts, 0), boxOf(parts, 1)], arcs: [arc(Q[l.n], M, 0, unit), arc(Q[l.n], M, 1, unit)] } }) }
}

/** Number of values that the list needs. */
export const countNumbers = (s) => [...s.trunk, ...s.limbs.flatMap((l) => l.parts)].reduce((n, p) => n + p.v.length + 1 + (p.tab ? 7 * p.tab.rows.length + 4 : 0), s.limbs.length)
