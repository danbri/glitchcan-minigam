// The form of Ana's bare foot in the rest pose, right side (the left one is its mirror image): heel, heel cord, ankle bones, arch, instep, ball and five free toes with nails. Millimetres, x forward, y up, z to the right side.
// footParts() are the shapes that skin-shapes.js puts in the list of the leg. They have no toes: a gap of 1 to 3 mm between two toes cannot be in the cells of 4 mm of the stored skin. footForm() is the foot with toes; from SEAM on it is stored in cells of 1 mm (scripts/sdf-body/feet.mjs) and drawn as a stiff body (feet.js).
// Each toe joins the foot softly and never its neighbour. Lengths: published ratios; widths, heights and all other forms are designed. Record and sources: docs/people-body/feet.md. Distances: Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (MIT).

/** Where the bricks of the front of the foot take over from the stored skin, mm. */
export const SEAM = 100
/** Back of the heel and length of the foot, mm. */
export const HEEL = -73, LENGTH = 260
/** Length from the back of the heel to each toe against that to the big toe: footprints of 129 women of 18 to 50 years, mean of both sides (Asadujjaman and others 2020, doi:10.1080/20961790.2020.1776469, table 3). Sixth: breadth at the ball. */
export const RATIO = Object.freeze({ toes: [1, 0.988, 0.949, 0.899, 0.831], ball: 0.381 })
const tip = (i) => HEEL + LENGTH * RATIO.toes[i]
/**
 * The toes along their bones (scripts/layers/body-fit.mjs puts the bones on the same joints), big toe first. base, mid, end: the joints [x, y, z]; tip: height and z of the far point. r: radius at the base, before the joint, at the joint, at the last joint, of the pad. flat: height against width.
 * nail: length, width.
 */
export const TOES = Object.freeze([
  { n: 'big toe', base: [116, 19, 61], mid: [150, 14.2, 63.8], tip: [11.4, 67.4], r: [14, 11.5, 11.4, 10.3], flat: 0.86, nail: [13.5, 14.5] },
  { n: 'second toe', base: [122, 18, 82], mid: [151, 14.9, 87], end: [167, 11.8, 88.2], tip: [7.4, 89], r: [9.6, 7.2, 7.5, 6.9, 6.7], flat: 0.95, nail: [8.5, 9.2] },
  { n: 'third toe', base: [118, 17.5, 98], mid: [144, 14.4, 103], end: [158, 11.2, 104.8], tip: [7.1, 105.2], r: [9.6, 7, 7.2, 6.6, 6.4], flat: 0.95, nail: [7.6, 8.4] },
  { n: 'fourth toe', base: [110, 17, 111], mid: [134, 13.8, 119.3], end: [146, 10.8, 120.9], tip: [7, 120.3], r: [9.8, 6.9, 7, 6.4, 6.3], flat: 0.95, nail: [7, 7.6] },
  { n: 'little toe', base: [99, 15.5, 126.5], mid: [122, 12.4, 134.6], end: [131, 10.4, 135.6], tip: [7.1, 134.8], r: [10.2, 7, 7.2, 6.6, 6.5], flat: 0.95, nail: [5.6, 6.4] },
])
/** The end of the last bone of a toe, mm. */
export const toeEnd = (i) => [tip(i) - (i ? 5.5 : 7.5), TOES[i].tip[0] + 0.6, TOES[i].tip[1]]
/** The webs between the toes: the far point on the sole side and on the back of the foot. */
const WEBS = [[142, 77.5], [143, 95.5], [136, 112], [123, 127]]

const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const soft = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }, cut = (a, b, k) => -soft(-a, -b, k)
export const cone = (a, b, r1, r2) => { const ba = add(b, a, -1), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il = 1 / l2
  return (p) => { const v0 = p[0] - a[0], v1 = p[1] - a[1], v2 = p[2] - a[2], y = v0 * ba[0] + v1 * ba[1] + v2 * ba[2], z = y - l2, w0 = v0 * l2 - ba[0] * y, w1 = v1 * l2 - ba[1] * y, w2 = v2 * l2 - ba[2] * y, x2 = w0 * w0 + w1 * w1 + w2 * w2, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2
    if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r2; if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r1; return (Math.sqrt(x2 * a2 * il) + y * rr) * il - r1 } }
/** A function of a place in its own frame, without arrays: these run at some 100,000 places for each edit (foot-live.js). */
const turned = (cx, cy, cz, axes, f) => { if (!axes) return (p) => f(p[0] - cx, p[1] - cy, p[2] - cz); const [a, b, c] = axes, [a0, a1, a2] = a, [b0, b1, b2] = b, [c0, c1, c2] = c; return (p) => { const x = p[0] - cx, y = p[1] - cy, z = p[2] - cz; return f(a0 * x + a1 * y + a2 * z, b0 * x + b1 * y + b2 * z, c0 * x + c1 * y + c2 * z) } }
/** An ellipsoid; axes: three rows, from the body to its own frame. */
export const ball = (c, r, axes = null) => { const [cx, cy, cz] = c, [rx, ry, rz] = r, least = -Math.min(...r), at = (x, y, z) => { const q = Math.hypot(x / rx, y / ry, z / rz), g = Math.hypot(x / rx ** 2, y / ry ** 2, z / rz ** 2); return g > 1e-6 ? (q * (q - 1)) / g : least }; return turned(cx, cy, cz, axes, at) }
/** A soft hill, height 1. */
const dent = (c, r, axes = null) => { const [cx, cy, cz] = c, [rx, ry, rz] = r; return turned(cx, cy, cz, axes, (x, y, z) => { const q = (x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2; return q < 9 ? Math.exp(-q) : 0 }) }
const frame = (along, up) => { const x = unit(along), y = unit(add(up, x, -dot(up, x))); return [x, y, cross(x, y)] }

/** The same reading of an outline as sweepOf() of suit-body.js. */
export function sweep(part) {
  const { v, tab, caps } = part, rows = tab.rows, o = v.slice(0, 3), D = v.slice(3, 6), Fw = v.slice(6, 9), S = v.slice(9, 12), n = rows.length
  return (p) => {
    const q = add(p, o, -1), t = dot(q, D), c = clamp(t, tab.lo, tab.hi), e = t - c, g = ((c - tab.lo) / (tab.hi - tab.lo)) * (n - 1), i = Math.min(n - 2, Math.floor(g)), u = g - i, w = 1 - u, a = rows[i], b = rows[i + 1], y = i ? rows[i - 1] : null, z = i < n - 2 ? rows[i + 2] : null
    const k0 = (w * w * w) / 6, k1 = (3 * u * u * u - 6 * u * u + 4) / 6, k2 = (3 * w * w * w - 6 * w * w + 4) / 6, k3 = (u * u * u) / 6, r = (j) => (y ? y[j] : 2 * a[j] - b[j]) * k0 + a[j] * k1 + b[j] * k2 + (z ? z[j] : 2 * b[j] - a[j]) * k3
    const x = dot(q, Fw) - r(0), s = dot(q, S) - r(1), m = r(6), cap = e > 0 ? caps[1] : caps[0], k = Math.pow(Math.pow(Math.abs(x) / (x > 0 ? r(2) : r(3)) + 1e-6, m) + Math.pow(Math.abs(s) / (s > 0 ? r(5) : r(4)) + 1e-6, m), 2 / m) + (e * e) / (cap * cap)
    return Math.sqrt(x * x + s * s + e * e) * (1 - 1 / Math.sqrt(k)) }
}
export const hillOf = ({ v }) => { const [x, y, z] = v.slice(6, 9), a = Math.hypot(x, y, z), s = a < 1e-9 ? 0.5 : Math.sin(a / 2) / a, q = [x * s, y * s, z * s], w = Math.cos(a / 2); return (p) => { const d = [p[0] - v[0], p[1] - v[1], p[2] - v[2]], t = cross(q, d).map((c) => 2 * c), m = add(add(d, t, w), cross(q, t)), l = (m[0] / v[3]) ** 2 + (m[1] / v[4]) ** 2 + (m[2] / v[5]) ** 2; return l < 9 ? Math.exp(-l) : 0 } }

// Outline of the foot from the heel to the ball: [x, top, sole, inner side, outer side, height and place of the middle, power]. The ridge of the instep lies towards the big toe, so the back of the foot falls to the outer side.
const OUTLINE = [
  [-30, 76, -2, 46.8, 111, 33, 79, 2.3], [-24, 78.5, -2, 46.8, 111.5, 33.4, 79, 2.3], [-12, 83.5, -2, 47, 113, 34, 79, 2.3], [14, 87.5, -2, 47.5, 120, 34, 78, 2.3], [40, 77.5, -1.5, 47, 124.5, 32, 76, 2.25],
  [66, 64, -1.5, 47.5, 126.5, 27, 74, 2.2], [86, 51.5, -2.5, 47.5, 130, 21.5, 73, 2.25], [100, 43, -3.5, 47, 132.5, 18, 73, 2.3], [110, 37.3, -3.3, 47.3, 132.2, 16, 75, 2.3], [118, 32.6, -2.6, 49, 129.8, 14.5, 77, 2.3], [126, 27.8, -0.6, 53, 125, 13, 81, 2.25]]
const START = [-30, 33, 79], CAPS = [43, 19]
/** Rows of a turn (axis times angle) of an ellipsoid or a hill from its own axes. */
const turnFrom = ([x, y, z]) => { const m = [...x, ...y, ...z], a = Math.acos(clamp((m[0] + m[4] + m[8] - 1) / 2, -1, 1)), w = [m[7] - m[5], m[2] - m[6], m[3] - m[1]], l = Math.hypot(...w); return l < 1e-9 ? [0, 0, 0] : w.map((v) => (v / l) * a) }
/** The foot without toes as parts of the leg (skinShapes). even: the rows at even steps of skin-shapes.js. size: of the foot, 1 for Ana; about the ankle on the floor. fat: mm more than hers. */
export function footParts(even, { ankle, size = 1, fat = 0 }) {
  const at = ([x, y, z]) => [ankle[0] + x * size, y * size, ankle[2] + (z - 77) * size], one = { bones: ['foot'], pair: false }, long = (v) => v * size + fat, parts = []
  parts.push({ n: 'foot', t: 's', caps: CAPS.map((v) => v * size), k: 34, ...one, pair: true, v: [...at(START), 1, 0, 0, 0, 1, 0, 0, 0, 1], tab: even(OUTLINE.map(([x, top, sole, inner, outer, y, z, m]) => [(x - START[0]) * size, (y - START[1]) * size, (z - START[2]) * size, long(top - y), long(y - sole), long(z - inner), long(outer - z), m])) })
  const solid = (n, c, r, k, bones = ['foot']) => parts.push({ n, t: 'e', v: [...at(c), ...r.map(long), 0, 0, 0], k, bones, pair: false }), bar = (n, a, b, r0, r1, k, bones) => parts.push({ n, t: 'c', v: [...at(a), ...at(b), long(r0), long(r1)], k, bones, pair: false })
  const hill = (n, c, r, high, axes = null) => parts.push({ n, t: 'b', v: [...at(c), ...r.map((v) => v * size), ...(axes ? turnFrom(axes) : [0, 0, 0])], high, k: 0, ...one })
  solid('ball of the big toe', [113, 13, 64.5], [20, 16, 16.8], 20); solid('ball of the little toe', [98, 12, 119.5], [22, 14, 14.5], 20); solid('ball, middle', [106, 9, 94], [17, 11, 24], 20)
  bar('heel cord', [-39, 150, 77], [-50, 62, 78], 7, 10.5, 20, ['shin', 'foot']); bar('end of the fibula', [-18, 145, 102], [-15, 76, 107], 10.5, 11.5, 14, ['shin', 'shin']); solid('outer ankle bone', [-9, 73, 107], [15, 19, 9.5], 13, ['shin'])
  hill('inner ankle bone', [3, 89, 44], [15, 18, 14], 5.5); hill('hollow behind the outer ankle bone', [-47, 92, 101], [11, 28, 11], -3.5); hill('hollow behind the inner ankle bone', [-44, 92, 52], [11, 28, 11], -3)
  hill('arch of the foot', [36, 2, 47], [40, 22, 28], -9); hill('arch of the foot, inner edge', [36, 2, 45], [40, 22, 28], -8); hill('waist of the foot', [28, 26, 44], [30, 26, 12], -4); hill('outer edge of the foot', [24, 30, 121], [17, 14, 12], 4)
  for (const [n, x0, y0, z0, x1, y1, z1, high] of [['tendon to the big toe', 60, 64, 66, 128, 34, 61, 1], ['tendon to the second toe', 52, 68, 80, 126, 31.5, 84, 0.65], ['tendon to the third toe', 52, 66, 86, 122, 31, 99, 0.55], ['tendon to the fourth toe', 50, 62, 92, 116, 31, 112, 0.45]]) { const a = [x0, y0, z0], b = [x1, y1, z1], d = add(b, a, -1); hill(n, add(a, b).map((v) => v / 2), [Math.hypot(...d) * 0.55, 6, 3.4], high, frame(d, [0, 1, 0])) }
  // For the bakes alone (4 mm cells: the cage below the toes, the plane of distances, the shadow): no shader has them.
  TOES.forEach((t, i) => { const r = t.r, end = toeEnd(i), rest = { bones: ['foot', 'foot'], pair: false, bake: true }, c = (n, a, b, r0, r1) => parts.push({ n: t.n + ', ' + n, t: 'c', v: [...at(a), ...at(b), long(r0), long(r1)], k: 8, ...rest }); c('first bone', t.base, t.mid, r[0], r[2]); c('end', t.mid, add(end, [i ? -1.4 : -4, 0, 0]), r[2], r.at(-1)) })
  return parts
}

/** How softly each toe joins the foot, mm. */
export const JOIN = Object.freeze([14, 7, 7, 7, 7])
/** The far point of a toe, mm: from the ratios of its length, or its own number (reach) in an edited list. */
export const reachOf = (t, i) => t.reach ?? tip(i)
/** One toe: { at(p): distance, nail(p): { edge, over } mm from the edge and over the plate of the nail, plate: its numbers }. */
export function toe(t, i) {
  const x = reachOf(t, i), last = t.r.at(-1), E = [x - last - (i ? 0.6 : 1.2), t.tip[0] + 0.4, t.tip[1]], joints = t.end ? [t.base, t.mid, t.end, E] : [t.base, t.mid, E], parts = [], big = !i
  // The back of a toe is flat over the bone, so a round cone lies on the bone and a softer, wider pad below it.
  if (big) { parts.push([cone(t.base, add(t.mid, [-9, 1, 0]), t.r[0], t.r[1]), 0], [cone(add(t.mid, [-9, 1, 0]), t.mid, t.r[1], t.r[2]), 5], [cone(t.mid, E, t.r[2], last), 8]) } else {
    const neck = add(t.mid, [-9, 1.2, 0]); neck[2] = lerp(t.base[2], t.mid[2], 0.72); parts.push([cone(t.base, neck, t.r[0], t.r[1]), 0], [cone(neck, t.mid, t.r[1], t.r[2]), 6], [cone(t.mid, t.end, t.r[2], t.r[3]), 4], [cone(t.end, E, t.r[3], last), 4]) }
  const d = unit(add(E, joints.at(-2), -1)), F = frame(d, [0, 1, 0]), pad = ball(add(E, [big ? -5 : -1.5, big ? -3.2 : -1.6, 0]), [last * (big ? 1.45 : 1.2), last * (big ? 0.72 : 0.86), last * (big ? 1.08 : 1.1)])
  const long = t.nail[0], wide = t.nail[1] / 2, curve = big ? 24 : 12, top = add(add(E, d, last * 0.38 - long / 2), F[1], last * (big ? 0.93 : 0.97)), slope = unit(add(d, F[1], -0.16)), N = frame(slope, F[1])
  const [[n0, n1, n2], [n3, n4, n5], [n6, n7, n8]] = N, [t0, t1, t2] = top
  const plate = (p) => { const q0 = p[0] - t0, q1 = p[1] - t1, q2 = p[2] - t2, u = q0 * n0 + q1 * n1 + q2 * n2, v = q0 * n3 + q1 * n4 + q2 * n5, w = q0 * n6 + q1 * n7 + q2 * n8, bow = v + (w * w) / curve, a = Math.abs(w) - wide, back = -long / 2 + 1.6 * (w / wide) ** 2 * 0.9, front = long / 2 - 0.9 * (w / wide) ** 2, b = Math.max(back - u, u - front), e = Math.hypot(Math.max(a + 1.4, 0), Math.max(b + 1.4, 0)) - 1.4 + Math.min(Math.max(a, b) + 1.4, 0); return { edge: e, over: bow } }
  const fold = dent(add(top, N[0], -long / 2 - 0.4), [1.3, 2.4, wide * 1.1], N), knuckle = !big && dent(add(t.mid, [0.5, t.r[2] + 1, 0]), [4.6, 3.4, 5.6]), crease = dent(add(add(joints.at(-2), F[1], -t.r[2] - 2), F[0], big ? 2 : 3), [2.4, 5, 9], F)
  const level = E[1] + 1, lies = 1 / t.flat, held = [0, 0, 0], thin = (p) => { held[0] = p[0]; held[1] = level + (p[1] - level) * lies; held[2] = p[2]; return held } // a toe is wider than high
  return { n: t.n, nail: (p) => plate(thin(p)), plate: { top, frame: N, long, wide, bow: curve, level, lies }, at(at) {
    const p = thin(at); let f = parts[0][0](p); for (let k = 1; k < parts.length; k++) f = soft(f, parts[k][0](p), parts[k][1]); f = soft(f, pad(p), big ? 7 : 4)
    if (f > 20) return f * (0.5 + 0.5 * t.flat)
    f += 1.1 * crease(p) - (knuckle ? 0.5 * knuckle(p) : 0); const n = plate(p); if (n.edge < 3 && Math.abs(n.over) < 4) { // the nail: a flat plate that stands 0.35 mm over a small groove round it
      f = lerp(f, Math.max(f, n.over - 0.1), 1 - smooth(-0.8, 0.9, n.edge)) + 0.32 * Math.exp(-((n.edge - 0.5) ** 2) / 0.35) * (n.over > -2 ? 1 : 0) }
    return (f - 0.3 * fold(p)) * (0.5 + 0.5 * t.flat) } }
}

/** leg: the parts of the leg of skinShapes(). { at(p): distance to the whole foot, foot(p): without the toes, toes, nail(p): 0 to 1 }. The same chain as body() of suit-body.js: outlines, solids, hills. */
export function footForm(leg) {
  const near = leg.filter((p) => !p.bake && (p.t === 's' || p.v[1] - 2.2 * Math.max(...p.v.slice(3, 6)) < 190 || (p.t === 'c' && Math.min(p.v[1], p.v[4]) < 190))), lines = near.filter((p) => p.t === 's').map((p) => [sweep(p), p.k]), solids = near.filter((p) => p.t === 'e' || p.t === 'c').map((p) => [p.t === 'e' ? ball(p.v.slice(0, 3), p.v.slice(3, 6)) : cone(p.v.slice(0, 3), p.v.slice(3, 6), p.v[6], p.v[7]), p.k]), hills = near.filter((p) => p.t === 'b').map((p) => [hillOf(p), p.high])
  const webs = WEBS.map(([x, z], i) => { const a = TOES[i].base, b = TOES[i + 1].base, m = [(a[0] + b[0]) / 2, 14.5, (a[2] + b[2]) / 2]; return cone(m, [x - 6.4, 11.8, z], 9, 6.4) })
  const foot = (p) => { let f = lines[0][0](p); for (let i = 1; i < lines.length; i++) f = soft(f, lines[i][0](p), lines[i][1]); for (const [g, k] of solids) f = soft(f, g(p), k); if (f < 40) for (const [h, high] of hills) f -= high * h(p); if (p[0] > 85) for (const w of webs) f = soft(f, w(p), 9); return f }
  const toes = TOES.map(toe)
  const at = (p) => { const f = foot(p); let d = f; if (p[0] > 88) toes.forEach((t, i) => { const v = t.at(p); d = Math.min(d, soft(f, v, JOIN[i])) }); return onFloor(d, p[1]) }
  const nail = (p) => { let s = 0; for (const t of toes) { const q = t.nail(p); if (Math.abs(q.over) < 2.5) s = Math.max(s, 1 - smooth(-0.5, 0.1, q.edge)) } return s }
  return { at, foot, toes, nail }
}
/** A floor under it: heel, ball, outer edge and pads are flat, as in a person who stands (also in scripts/sdf-body/cage.py). */
export const onFloor = (d, y) => cut(d, 0.6 - y, 5)
/** A mark of the form that a stored file was made from: distances at fixed places of the front of the foot. */
export const footMark = ({ at }) => { let h = 2166136261; for (let x = 98; x < 192; x += 6) for (let y = 2; y < 46; y += 7) for (let z = 45; z < 145; z += 5) h = Math.imul(h ^ Math.round(at([x, y, z]) * 100), 16777619); return h >>> 0 }
/** The plates of the nails as numbers for the shader, 24 for each: the rows of struct Nail. */
export const nailNumbers = (toes) => { const out = new Float32Array(24 * toes.length); toes.forEach((t, i) => { const p = toe(t, i).plate; [p.top, ...p.frame, [p.long / 2, p.wide, p.bow, 0], [p.level, p.lies]].forEach((v, k) => out.set(v, 24 * i + 4 * k)) }); return out }
const NAIL = 'struct Nail{ at:vec3f, x:vec3f, y:vec3f, z:vec3f, n:vec4f, t:vec3f }\n', nailAt = (list) => `fn nailAt(rest:vec3f)->vec3f{ var s=vec3f(0.); if(rest.x<118.||rest.y<8.){ return s; } for(var i=0u;i<${TOES.length}u;i++){ let k=${list}[i]; let q=vec3f(rest.x,k.t.x+(rest.y-k.t.x)*k.t.y,rest.z)-k.at; let u=dot(q,k.x); let o=dot(q,k.y); let w=dot(q,k.z); let g=w/k.n.y; if(abs(o+w*w/k.n.z)>2.5){ continue; }
 let a=abs(w)-k.n.y; let b=max(-k.n.x+1.44*g*g-u,u-k.n.x+.9*g*g); let e=length(max(vec2f(a,b)+1.4,vec2f(0.)))-1.4+min(max(a,b)+1.4,0.); s=max(s,vec3f(1.-smoothstep(-.5,.1,e),1.-smoothstep(.1,.9,abs(e-.15)),smoothstep(-1.,-.55,u-k.n.x+.9*g*g)*(1.-smoothstep(-.5,.1,e)))); } return s; }
`
/** The same with the numbers of an edited foot, from a buffer at this binding (foot-live.js). */
export const liveNailWGSL = (group, binding) => NAIL + `@group(${group}) @binding(${binding}) var<uniform> liveNails:array<Nail,${TOES.length}>;\n` + nailAt('liveNails')
/** Shader text: nailAt(rest) at a place of the rest pose, mm, right side: on the plate, in the fold round it, on its free edge, each 0 to 1; the same plates as in the form. */
export const nailWGSL = (() => {
  const v = (a) => `vec3f(${a.map((x) => x.toFixed(4)).join(',')})`, P = TOES.map((t, i) => toe(t, i).plate)
  return NAIL + `const NAILS=array<Nail,${P.length}>(${P.map((p) => `Nail(${v(p.top)},${v(p.frame[0])},${v(p.frame[1])},${v(p.frame[2])},vec4f(${[p.long / 2, p.wide, p.bow, 0].map((x) => x.toFixed(4)).join(',')}),vec3f(${p.level.toFixed(4)},${p.lies.toFixed(4)},0.))`).join(',')});
` + nailAt('NAILS') })()
