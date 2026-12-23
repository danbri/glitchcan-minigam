// The form of Ana's bare foot in the rest pose, right side, as one distance function: heel, heel cord, ankle bones, arch, instep, ball and five free toes with nails. Millimetres, x forward, y up, z to the right side.
// Only the bake reads it (scripts/sdf-body/feet.mjs): the whole foot goes in the stored skin (4 mm cells), and the front of the foot, from SEAM on, in bricks of 1 mm of its own, because a gap of 1 to 3 mm between two toes cannot be in cells of 4 mm.
// Each toe joins the foot softly and never its neighbour. Lengths: published ratios; widths, heights and all other forms are designed. Record and sources: docs/people-body/feet.md. Distances: Inigo Quilez, https://iquilezles.org/articles/distfunctions/ (MIT).
import { STEPS, skinShapes } from './skin-shapes.js'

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
const cone = (a, b, r1, r2) => { const ba = add(b, a, -1), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il = 1 / l2
  return (p) => { const v0 = p[0] - a[0], v1 = p[1] - a[1], v2 = p[2] - a[2], y = v0 * ba[0] + v1 * ba[1] + v2 * ba[2], z = y - l2, w0 = v0 * l2 - ba[0] * y, w1 = v1 * l2 - ba[1] * y, w2 = v2 * l2 - ba[2] * y, x2 = w0 * w0 + w1 * w1 + w2 * w2, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2
    if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - r2; if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - r1; return (Math.sqrt(x2 * a2 * il) + y * rr) * il - r1 } }
/** An ellipsoid; axes: three rows, from the body to its own frame. */
const ball = (c, r, axes = null) => (p) => { let d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; if (axes) d = axes.map((a) => dot(a, d)); const q = Math.hypot(d[0] / r[0], d[1] / r[1], d[2] / r[2]), g = Math.hypot(d[0] / r[0] ** 2, d[1] / r[1] ** 2, d[2] / r[2] ** 2); return g > 1e-6 ? (q * (q - 1)) / g : -Math.min(...r) }
/** A soft hill, height 1. */
const hill = (c, r, axes = null) => (p) => { let d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; if (axes) d = axes.map((a) => dot(a, d)); const q = (d[0] / r[0]) ** 2 + (d[1] / r[1]) ** 2 + (d[2] / r[2]) ** 2; return q < 9 ? Math.exp(-q) : 0 }
const frame = (along, up) => { const x = unit(along), y = unit(add(up, x, -dot(up, x))); return [x, y, cross(x, y)] }

/** The same reading of an outline as sweepOf() of suit-body.js. */
function sweep(part) {
  const { v, tab, caps } = part, rows = tab.rows, o = v.slice(0, 3), D = v.slice(3, 6), Fw = v.slice(6, 9), S = v.slice(9, 12), n = STEPS
  return (p) => {
    const q = add(p, o, -1), t = dot(q, D), c = clamp(t, tab.lo, tab.hi), e = t - c, g = ((c - tab.lo) / (tab.hi - tab.lo)) * (n - 1), i = Math.min(n - 2, Math.floor(g)), u = g - i, w = 1 - u, a = rows[i], b = rows[i + 1], y = i ? rows[i - 1] : null, z = i < n - 2 ? rows[i + 2] : null
    const k0 = (w * w * w) / 6, k1 = (3 * u * u * u - 6 * u * u + 4) / 6, k2 = (3 * w * w * w - 6 * w * w + 4) / 6, k3 = (u * u * u) / 6, r = (j) => (y ? y[j] : 2 * a[j] - b[j]) * k0 + a[j] * k1 + b[j] * k2 + (z ? z[j] : 2 * b[j] - a[j]) * k3
    const x = dot(q, Fw) - r(0), s = dot(q, S) - r(1), m = r(6), cap = e > 0 ? caps[1] : caps[0], k = Math.pow(Math.pow(Math.abs(x) / (x > 0 ? r(2) : r(3)) + 1e-6, m) + Math.pow(Math.abs(s) / (s > 0 ? r(5) : r(4)) + 1e-6, m), 2 / m) + (e * e) / (cap * cap)
    return Math.sqrt(x * x + s * s + e * e) * (1 - 1 / Math.sqrt(k)) }
}
const hillOf = ({ v }) => { const [x, y, z] = v.slice(6, 9), a = Math.hypot(x, y, z), s = a < 1e-9 ? 0.5 : Math.sin(a / 2) / a, q = [x * s, y * s, z * s], w = Math.cos(a / 2); return (p) => { const d = [p[0] - v[0], p[1] - v[1], p[2] - v[2]], t = cross(q, d).map((c) => 2 * c), m = add(add(d, t, w), cross(q, t)), l = (m[0] / v[3]) ** 2 + (m[1] / v[4]) ** 2 + (m[2] / v[5]) ** 2; return l < 9 ? Math.exp(-l) : 0 } }

// Outline of the foot from the heel to the ball: [x, top, sole, inner side, outer side, height and place of the middle, power]. The ridge of the instep lies towards the big toe, so the back of the foot falls to the outer side.
const OUTLINE = [
  [-30, 76, -2, 46.8, 111, 33, 79, 2.3], [-24, 78.5, -2, 46.8, 111.5, 33.4, 79, 2.3], [-12, 83.5, -2, 47, 113, 34, 79, 2.3], [14, 87.5, -2, 47.5, 120, 34, 78, 2.3], [40, 77.5, -1.5, 47, 124.5, 32, 76, 2.25],
  [66, 64, -1.5, 47.5, 126.5, 27, 74, 2.2], [86, 51.5, -2.5, 47.5, 130, 21.5, 73, 2.25], [100, 43.5, -3.5, 47, 132.5, 18, 73, 2.3], [112, 38, -3.5, 47, 132.5, 15.5, 75, 2.35], [126, 33, -3, 49, 130, 13.5, 79, 2.35], [150, 27, -2, 53, 124, 12.5, 85, 2.3]]
/** From here on the outline goes to a round end, and how far, mm. */
const END = [104, 45]
function outline() {
  const f = (c, x) => { const n = OUTLINE.length; let i = 0; while (i < n - 2 && OUTLINE[i + 1][0] < x) i++; const h = (j) => OUTLINE[j + 1][0] - OUTLINE[j][0], g = (j) => (OUTLINE[j + 1][c] - OUTLINE[j][c]) / h(j), m = (j) => { if (!j) return g(0); if (j === n - 1) return g(n - 2); const p = g(j - 1), q = g(j); return p * q <= 0 ? 0 : (3 * (h(j - 1) + h(j))) / ((2 * h(j) + h(j - 1)) / p + (h(j) + 2 * h(j - 1)) / q) }, w = h(i), u = (x - OUTLINE[i][0]) / w, v = 1 - u; return OUTLINE[i][c] * v * v * (1 + 2 * u) + m(i) * w * u * v * v + OUTLINE[i + 1][c] * u * u * (3 - 2 * u) - m(i + 1) * w * v * u * u }
  const lo = OUTLINE[0][0], hi = OUTLINE.at(-1)[0], step = 0.5, table = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, k) => [1, 2, 3, 4, 5, 6, 7].map((c) => f(c, lo + k * step)))
  return (p) => { const c = clamp(p[0], lo, hi), e = p[0] < lo ? p[0] - lo : Math.max(0, p[0] - END[0]), g = (c - lo) / step, i = Math.min(table.length - 2, Math.floor(g)), u = g - i, r = (k) => lerp(table[i][k], table[i + 1][k], u), cy = r(4), cz = r(5), m = r(6), y = p[1] - cy, z = p[2] - cz, cap = e > 0 ? END[1] : 43, k = Math.pow(Math.pow(Math.abs(y) / (y > 0 ? r(0) - cy : cy - r(1)) + 1e-6, m) + Math.pow(Math.abs(z) / (z > 0 ? r(3) - cz : cz - r(2)) + 1e-6, m), 2 / m) + (e * e) / (cap * cap); return Math.sqrt(y * y + z * z + e * e) * (1 - 1 / Math.sqrt(k)) }
}

/** One toe: { at(p), nail: { at(p), frame, middle } }. */
function toe(t, i) {
  const x = tip(i), last = t.r.at(-1), E = [x - last - (i ? 0.6 : 1.2), t.tip[0] + 0.4, t.tip[1]], joints = t.end ? [t.base, t.mid, t.end, E] : [t.base, t.mid, E], parts = [], big = !i
  // The back of a toe is flat over the bone, so a round cone lies on the bone and a softer, wider pad below it.
  if (big) { parts.push([cone(t.base, add(t.mid, [-9, 1, 0]), t.r[0], t.r[1]), 0], [cone(add(t.mid, [-9, 1, 0]), t.mid, t.r[1], t.r[2]), 5], [cone(t.mid, E, t.r[2], last), 8]) } else {
    const neck = add(t.mid, [-9, 1.2, 0]); neck[2] = lerp(t.base[2], t.mid[2], 0.72); parts.push([cone(t.base, neck, t.r[0], t.r[1]), 0], [cone(neck, t.mid, t.r[1], t.r[2]), 6], [cone(t.mid, t.end, t.r[2], t.r[3]), 4], [cone(t.end, E, t.r[3], last), 4]) }
  const d = unit(add(E, joints.at(-2), -1)), F = frame(d, [0, 1, 0]), pad = ball(add(E, [big ? -5 : -1.5, big ? -3.2 : -1.6, 0]), [last * (big ? 1.45 : 1.2), last * (big ? 0.72 : 0.86), last * (big ? 1.08 : 1.1)])
  const long = t.nail[0], wide = t.nail[1] / 2, top = add(add(E, d, last * 0.38 - long / 2), F[1], last * (big ? 0.93 : 0.97)), slope = unit(add(d, F[1], -0.16)), N = frame(slope, F[1])
  const plate = (p) => { const q = add(p, top, -1), u = dot(q, N[0]), v = dot(q, N[1]), w = dot(q, N[2]), bow = v + (w * w) / (big ? 24 : 12), a = Math.abs(w) - wide, back = -long / 2 + 1.6 * (w / wide) ** 2 * 0.9, front = long / 2 - 0.9 * (w / wide) ** 2, b = Math.max(back - u, u - front), e = Math.hypot(Math.max(a + 1.4, 0), Math.max(b + 1.4, 0)) - 1.4 + Math.min(Math.max(a, b) + 1.4, 0); return { edge: e, over: bow } }
  const fold = hill(add(top, N[0], -long / 2 - 0.4), [1.3, 2.4, wide * 1.1], N), knuckle = !big && hill(add(t.mid, [0.5, t.r[2] + 1, 0]), [4.6, 3.4, 5.6]), crease = hill(add(add(joints.at(-2), F[1], -t.r[2] - 2), F[0], big ? 2 : 3), [2.4, 5, 9], F)
  const level = E[1] + 1, lies = 1 / t.flat, thin = (p) => [p[0], level + (p[1] - level) * lies, p[2]] // a toe is wider than high
  return { n: t.n, nail: (p) => plate(thin(p)), middle: top, frame: N, at(at) {
    const p = thin(at); let f = parts[0][0](p); for (let k = 1; k < parts.length; k++) f = soft(f, parts[k][0](p), parts[k][1]); f = soft(f, pad(p), big ? 7 : 4)
    if (f > 12) return f * t.flat
    f += 1.1 * crease(p) - (knuckle ? 0.5 * knuckle(p) : 0); const n = plate(p); if (n.edge < 3 && Math.abs(n.over) < 4) { // the nail: a flat plate that stands 0.35 mm over a small groove round it
      f = lerp(f, Math.max(f, n.over - 0.1), 1 - smooth(-0.8, 0.9, n.edge)) + 0.32 * Math.exp(-((n.edge - 0.5) ** 2) / 0.35) * (n.over > -2 ? 1 : 0) }
    return (f - 0.3 * fold(p)) * (0.5 + 0.5 * t.flat) } }
}

/** { at(p): distance, foot(p): without the toes, toes, nail(p): 0 to 1, leg(p): the shin alone }. */
export function footForm(shapes = skinShapes()) {
  const leg = shapes.limbs[0].parts, shinPart = leg.find((p) => p.t === 's' && p.n !== 'foot'), shinLine = sweep(shinPart), near = (p) => p.v[1] - 2.2 * Math.max(...p.v.slice(3, 6)) < 190, hills = leg.filter((p) => p.t === 'b' && p.rest && near(p)).map((p) => [hillOf(p), p.high])
  const shin = (p) => { let s = shinLine(p); if (s < 40) for (const [h, high] of hills) s -= high * h(p); return s }
  const line = outline(), cord = cone([-39, 150, 77], [-50, 62, 78], 7, 10.5), out = ball([-9, 73, 107], [15, 19, 9.5]), over = cone([-9, 74, 107], [-8, 140, 103], 11, 9), inn = hill([3, 89, 44], [15, 18, 14])
  const pads = [ball([113, 13, 64.5], [20, 16, 16.8]), ball([98, 12, 119.5], [22, 14, 14.5]), ball([106, 9, 94], [17, 11, 24])]
  const arch = hill([36, 2, 46], [40, 22, 28]), waist = hill([28, 26, 44], [30, 26, 12]), side = hill([24, 30, 121], [17, 14, 12]), behind = [hill([-34, 96, 107], [15, 30, 11]), hill([-32, 98, 50], [15, 30, 11])], tendons = [[60, 64, 66, 128, 34, 61, 1.2], [52, 68, 80, 126, 31.5, 84, 0.8], [52, 66, 86, 122, 31, 99, 0.7], [50, 62, 92, 116, 31, 112, 0.6]].map(([x0, y0, z0, x1, y1, z1, h]) => { const a = [x0, y0, z0], b = [x1, y1, z1], l = Math.hypot(...add(b, a, -1)); return [hill(add(a, b, 1).map((v) => v / 2), [l * 0.55, 6, 3.4], frame(add(b, a, -1), [0, 1, 0])), h] })
  const webs = WEBS.map(([x, z], i) => { const a = TOES[i].base, b = TOES[i + 1].base, m = [(a[0] + b[0]) / 2 - 4, 17, (a[2] + b[2]) / 2]; return cone(m, [x - 6.4, 11.8, z], 10.5, 6.4) })
  const foot = (p) => {
    let f = line(p); for (const g of pads) f = soft(f, g(p), 20); for (const w of webs) f = soft(f, w(p), 12); if (f > 40 && p[1] < 60) return f
    f += 17 * arch(p) + 4 * waist(p) - 4 * side(p); for (const [t, h] of tendons) f -= h * t(p)
    const y = p[1]; if (y > 14) { let g = soft(f, shin(p), 34); g = soft(g, cord(p), 20); g = soft(g, over(p), 14); g = soft(g, out(p), 13) - 5.5 * inn(p) + 5 * behind[0](p) + 4.5 * behind[1](p); f = lerp(f, g, smooth(14, 44, y)) }
    return f }
  const toes = TOES.map(toe), JOIN = [14, 7, 7, 7, 7]
  const at = (p) => { const f = foot(p); let d = f; if (p[0] > 88) toes.forEach((t, i) => { const v = t.at(p); d = Math.min(d, soft(f, v, JOIN[i])) }); return cut(d, 0.6 - p[1], 5) } // a floor under it: heel, ball, outer edge and pads are flat, as in a person who stands
  const nail = (p) => { let s = 0; for (const t of toes) { const q = t.nail(p); if (Math.abs(q.over) < 2.5) s = Math.max(s, 1 - smooth(-0.5, 0.1, q.edge)) } return s }
  return { at, foot, toes, nail, shin }
}
