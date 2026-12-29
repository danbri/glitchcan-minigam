// Tongue, soft palate, tongue bone, larynx and windpipe of Ana as simple forms that we made: rings along a line, and a skin over them. No file and no mesh of an atlas.
// Frame: the one of docs/studies/faces/muscles.json: cm, x to her left, y up, z forward. The movement is DESIGNED: voice-pose.js says where the parts go for each sound, and
// the forms follow. The voice itself (geckopeach) has no muscles. Which bone, which way: H. Gray, Anatomy of the Human Body, 1918 (public domain), "The Tongue", "The Larynx",
// "The Muscles of the Neck"; S. Standring (ed.), Gray's Anatomy, 41st edition: from knowledge, no page open. Record: docs/voice-muscles-20261229.md.
import { VOICE_IDS } from './voice-muscle-list.js'
const { abs, cos, exp, hypot, max, min, sign, sin, PI } = Math
const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k], sub = (p, q) => add(p, q, -1), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], long = (v) => hypot(...v), unit = (v) => { const l = long(v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
export const RING = 16, KIND = Object.freeze({ muscle: 0, cartilage: 1, bone: 2, tongue: 3, palate: 4, fold: 5, windpipe: 6 })
/** The neck stands 13 mm to her right of the head at its root: the middle of the body there, cm. */
export const middleAt = (y) => -1.28 * smooth(-9, -15.5, y)
/** How much of the movement of the head a height has; the rest is the chest. As the neck bones (head-field.js), a little more for the tongue bone, which hangs on the jaw. */
export const headShare = (y) => smooth(-15.5, -5.5, y)
const L = (x, y, z) => [x + middleAt(y), y, z]

// ---------- rings: { c middle, a half width, b half thickness, t how far the middle of the ring stands forward along the body, bend, groove, down }
const ring = (c, a, b, o = {}) => ({ c, a, b, t: o.t ?? [0, 0, 0], bend: o.bend ?? 0, groove: o.groove ?? 0, down: o.down ?? 1 })
/** A strap along points: half widths, half thicknesses; flat: the way out of its flat side. */
function strap(points, wide, thick, flat) {
  return points.map((c, i) => { const t = unit(sub(points[min(points.length - 1, i + 1)], points[max(0, i - 1)])), f = Array.isArray(flat[0]) ? flat[i] : flat, n = unit(sub(f, t.map((v) => v * dot(f, t)))); return ring(c, unit(cross(t, n)).map((v) => v * wide[i]), n.map((v) => v * thick[i])) })
}
/** A sheet between two edges (lists of points, from origin to insertion). bow: how far the middle stands out along the body, cm. */
function sheet(one, two, thick, flat, bow = []) {
  return one.map((p, i) => { const q = two[i], a = sub(p, q).map((v) => v / 2), c = mix(p, q, 0.5), n = unit(sub(flat, unit(a).map((v) => v * dot(flat, unit(a))))), f = max(0, i - 1), l = min(one.length - 1, i + 1), t = sub(mix(one[l], two[l], 0.5), mix(one[f], two[f], 0.5)), u = unit(sub(t, unit(a).map((v) => v * dot(t, unit(a))))); return ring(c, a, n.map((v) => v * thick[i]), { t: u.map((v) => v * (bow[i] ?? 0)) }) })
}
const BODIES = [], both = (id, o, make) => { for (const side of [1, -1]) one(id, { ...o, side }, make) }, one = (id, o, make) => BODIES.push({ id, part: id, side: 0, nu: 24, nv: 16, square: 1, taper: 0, closed: 0, round: 0.06, kind: KIND.muscle, strands: 12, ends: [0.08, 0.08], ...o, make })
const swell = (k) => 1 + 0.45 * k

// ---------- the tongue: ten stations from the tip to the root. top: voice-pose.js; under: the lower side at rest, half widths at rest
export const UNDER = [[9.15, -4.1], [8.75, -4.45], [8.1, -4.7], [7.4, -5.0], [6.5, -5.3], [5.8, -5.7], [5.4, -6.1], [5.15, -6.6], [5.0, -7.05], [4.85, -7.35]], WIDE = [0.5, 1.1, 1.5, 1.85, 2.08, 2.15, 2.05, 1.85, 1.55, 1.05]
const DEEP = 0.8
const THICK = [0.3, 0.55, 0.8, 0.9, 0.9, 0.9, 0.9, 0.8, 0.6, 0.35] // the least thickness, cm
const LOW = [0.95, 0.95, 0.9, 0.8, 0.7, 0.55, 0.4, 0.3, 0.12, 0.05] // share of the jaw in the lower side
one('tongue', { kind: KIND.tongue, nu: 44, nv: 32, square: 0.8, taper: 0.5, round: 0.075, strands: 34, ends: [0, 0] }, (S) => S.tongue)
both('genioglossus', { nu: 18, nv: 20, strands: 22, ends: [0.12, 0] }, (S, s) => { // a fan from the spine behind the chin to the whole tongue
  const spine = S.jaw([0.32 * s, -6.15, 8.85]), up = add(spine, [0, 0.22, 0.05]), low = add(spine, [0, -0.22, 0]), front = S.inTongue(0.17, 0.35 * s, -0.55), back = add(S.hyoid([0.45 * s, -7.05, 4.85]), [0, 0.1, 0]), k = [0, 0.3, 0.65, 1]
  return sheet(k.map((t) => mix(up, front, t)), k.map((t) => mix(low, back, t)), [0.14, 0.24, 0.27, 0.16].map((v) => v * swell(S.act.genioglossus)), [s, 0, 0], [0, 0.55, 1.15, 1.6])
})
both('hyoglossus', { nu: 16, nv: 16, strands: 14, ends: [0.1, 0] }, (S, s) => { // a plate from the tongue bone up into the side of the tongue
  const f0 = S.hyoid([1.15 * s, -7.35, 4.55]), b0 = S.hyoid([2.0 * s, -7.0, 2.5]), f1 = S.inTongue(0.46, 1.02 * s, -0.25), b1 = S.inTongue(0.66, 1.02 * s, -0.1), k = [0, 0.35, 0.7, 1]
  return sheet(k.map((t) => add(mix(f0, f1, t), [0.18 * s * sin(PI * t), 0, 0])), k.map((t) => add(mix(b0, b1, t), [0.2 * s * sin(PI * t), 0, 0])), [0.12, 0.22, 0.22, 0.12].map((v) => v * swell(S.act.hyoglossus)), [s, 0, 0])
})
both('styloglossus', { nu: 30, nv: 12, strands: 7, ends: [0.12, 0] }, (S, s) => strap([[3.05 * s, -2.5, 1.9], [2.85 * s, -3.0, 3.0], S.inTongue(0.68, 1.06 * s, 0.1), S.inTongue(0.5, 1.05 * s, 0), S.inTongue(0.32, 1.04 * s, -0.1), S.inTongue(0.16, 0.98 * s, -0.2)], [0.2, 0.3, 0.42, 0.42, 0.34, 0.16], [0.14, 0.2, 0.17, 0.15, 0.13, 0.08].map((v) => v * swell(S.act.styloglossus)), [s, 0.1, 0]))
both('mylohyoid', { nu: 14, nv: 24, strands: 26, ends: [0.1, 0.06] }, (S, s) => { // from the inner side of the jaw to the seam in the middle: the floor
  const f0 = S.jaw([0.35 * s, -6.75, 8.95]), b0 = S.jaw([3.1 * s, -5.05, 5.4]), out = S.jaw([1.9 * s, -6.35, 7.7]), f1 = S.jaw([0.02 * s, -7.05, 8.75]), b1 = S.hyoid([0.02 * s, -7.75, 5.05]), h0 = S.hyoid([1.2 * s, -7.65, 4.6]), k = [0, 0.33, 0.67, 1], half = mix(f0, b0, 0.5), bow = long(sub(out, half))
  const sag = -0.25 + 0.4 * S.act.mylohyoid, rings = sheet(k.map((t) => add(mix(f0, f1, t), [0, sag * sin(PI * t) * 0.5, 0])), k.map((t) => add(mix(b0, mix(b1, h0, 0.15 * (1 - t)), t), [0, sag * sin(PI * t) * 1.4, 0])), [0.1, 0.13, 0.13, 0.09].map((v) => v * swell(S.act.mylohyoid)), [0, -1, 0]); rings.forEach((r, i) => { r.t = unit(sub(out, half)).map((v) => v * bow * (1 - k[i]) ** 1.5) }); return rings
})
both('geniohyoid', { nu: 16, nv: 12, strands: 9, ends: [0.12, 0.12] }, (S, s) => strap([S.jaw([0.32 * s, -6.6, 8.85]), mix(S.jaw([0.4 * s, -6.95, 7.2]), S.hyoid([0.4 * s, -6.95, 7.2]), 0.5), S.hyoid([0.5 * s, -7.4, 4.95])], [0.28, 0.36, 0.42], [0.18, 0.32, 0.16].map((v) => v * swell(S.act.geniohyoid)), [0, 1, 0]))
both('digastric', { part: 'openers', nu: 40, nv: 14, strands: 10, ends: [0.05, 0.04] }, (S, s) => strap([S.jaw([0.75 * s, -7.3, 9.1]), mix(S.jaw([1.25 * s, -7.75, 7.6]), S.hyoid([1.25 * s, -7.75, 7.6]), 0.35), S.hyoid([1.55 * s, -7.85, 6.0]), S.hyoid([1.95 * s, -7.7, 4.3]), S.hyoid([2.55 * s, -6.9, 3.2]), [3.75 * s, -5.2, 2.0], [4.55 * s, -3.4, 0.75], [4.7 * s, -1.95, -0.5]], [0.32, 0.5, 0.36, 0.12, 0.14, 0.38, 0.42, 0.25], [0.2, 0.32, 0.22, 0.09, 0.1, 0.3, 0.32, 0.18].map((v) => v * swell(S.act.openers)), [[0, -1, 0], [0, -1, 0], [0.3 * s, -1, 0], [s, -1, 0], [s, -0.6, 0], [s, 0, 0.2], [s, 0, 0.3], [s, 0, 0.3]]))
both('stylohyoid', { nu: 20, nv: 10, strands: 6, ends: [0.15, 0.12] }, (S, s) => strap([[3.2 * s, -2.6, 1.7], [2.95 * s, -4.3, 2.35], [2.4 * s, -6.1, 3.2], S.hyoid([1.75 * s, -7.3, 4.0])], [0.14, 0.24, 0.24, 0.16], [0.1, 0.17, 0.16, 0.08].map((v) => v * swell(S.act.stylohyoid)), [s, 0, 0.3]))
both('styloid', { part: 'joints', kind: KIND.bone, nu: 16, nv: 10, strands: 0, ends: [0, 0] }, (S, s) => strap([[3.4 * s, -0.1, 0.95], [3.33 * s, -0.8, 1.15], [3.22 * s, -1.75, 1.5], [3.1 * s, -2.75, 1.85]], [0.3, 0.2, 0.14, 0.07], [0.26, 0.18, 0.13, 0.07], [s, 0, 0.3])) // her skull has no styloid process: two muscles of tongue and tongue bone begin there
one('hyoid', { part: 'joints', kind: KIND.bone, nu: 40, nv: 12, strands: 0, ends: [0, 0] }, (S) => { const w = [[-2.15, -7.0, 2.1, 0.2, 0.12], [-1.85, -7.25, 3.1, 0.22, 0.12], [-1.35, -7.55, 4.1, 0.3, 0.17], [-0.7, -7.65, 4.65, 0.42, 0.2], [0, -7.65, 4.8, 0.45, 0.22]], all = [...w, ...w.slice(0, 4).reverse().map(([x, ...r]) => [-x, ...r])]; return strap(all.map(([x, y, z]) => S.hyoid([x, y, z])), all.map((r) => r[3]), all.map((r) => r[4]), all.map(([x]) => [x, 0, 2.2 - abs(x)])) })

// ---------- soft palate: from the end of the hard palate to the uvula; S.velum(k): its middle line
one('palate', { kind: KIND.palate, nu: 30, nv: 20, square: 0.9, round: 0.05, strands: 12, ends: [0, 0] }, (S) => { const k = [0, 0.2, 0.42, 0.62, 0.8, 0.92, 1], r = strap(k.map(S.velum), [1.45, 1.5, 1.45, 1.05, 0.42, 0.26, 0.14], [0.2, 0.3, 0.36, 0.33, 0.27, 0.22, 0.12], S.velumFlat); r.forEach((q, i) => (q.bend = [0, -0.9, -1.4, -1.3, -0.4, 0, 0][i])); return r })
both('levatorveli', { nu: 18, nv: 12, strands: 8, ends: [0.14, 0] }, (S, s) => { const e = S.velum(0.45), v = [e[0] + 0.55 * s, e[1] + 0.12, e[2]], o = [2.25 * s, 0.25, 2.8]; return strap([o, add(mix(o, v, 0.4), [0.12 * s, -0.05, 0]), add(mix(o, v, 0.75), [0.05 * s, -0.12, 0]), v], [0.2, 0.32, 0.34, 0.3], [0.15, 0.24, 0.22, 0.12].map((x) => x * swell(S.act.levatorveli)), [0, 0.3, 1]) })

// ---------- the larynx: S.shield moves the thyroid cartilage, S.ringed the cricoid cartilage
const SHIELD = [[1.62, 2.35, 0.98, -9.55], [1.5, 2.95, 1.0, -9.5], [1.12, 3.75, 0.92, -9.52], [0.55, 4.5, 0.78, -9.55]] // x, z, half height, height of the middle
one('thyroid', { part: 'airway', kind: KIND.cartilage, nu: 40, nv: 12, square: 0.75, round: 0.025, strands: 0, ends: [0, 0] }, (S) => { const w = [...SHIELD, [0, 4.95, 0.6, -9.62], ...SHIELD.slice().reverse().map(([x, ...r]) => [-x, ...r])]; return w.map(([x, z, h, y], i) => { const [p, q] = [w[max(0, i - 1)], w[min(w.length - 1, i + 1)]], t = [q[0] - p[0], 0, q[1] - p[1]], n = unit([t[2], 0, -t[0]]).map((v) => v * 0.115), c = S.shield(L(x, y, z)), a = sub(S.shield(L(x, y + h, z - 0.1)), c); return ring(c, a, n) }) })
both('thyroid horn', { part: 'airway', kind: KIND.cartilage, nu: 24, nv: 8, strands: 0, ends: [0, 0] }, (S, s) => strap([[1.62, -7.75, 2.2], [1.66, -8.3, 2.3], [1.62, -9.0, 2.35], [1.55, -10.4, 2.4], [1.32, -11.15, 2.5]].map(([x, y, z]) => S.shield(L(x * s, y, z))), [0.09, 0.12, 0.16, 0.13, 0.1], [0.09, 0.11, 0.13, 0.12, 0.1], [s, 0, 0]))
one('cricoid', { part: 'airway', kind: KIND.cartilage, closed: 1, nu: 40, nv: 12, square: 0.8, strands: 0, ends: [0, 0] }, (S) => Array.from({ length: 12 }, (_, i) => { const t = (2 * PI * i) / 12, back = (1 - cos(t)) / 2, h = 0.3 + 0.62 * back ** 1.6, y = -11.2 + 0.42 * back ** 1.6, c = S.ringed(L(1.02 * sin(t), y, 2.85 + 1.0 * cos(t))), n = unit([sin(t), 0, cos(t)]); return ring(c, sub(S.ringed(L(1.02 * sin(t), y + h, 2.85 + 1.0 * cos(t))), c), n.map((v) => v * 0.15)) }))
both('arytenoid', { part: 'airway', kind: KIND.cartilage, nu: 14, nv: 12, strands: 0, ends: [0, 0] }, (S, s) => { const f = S.foldEnd(s), r = S.ringed(L(0.52 * s, -10.15, 2.1)); return strap([S.ringed(L(0.42 * s, -9.2, 1.95)), S.ringed(L(0.44 * s, -9.65, 2.0)), r, mix(r, f, 0.55), f], [0.08, 0.17, 0.27, 0.16, 0.06], [0.08, 0.16, 0.22, 0.14, 0.06], [s, 0, 0]) })
one('epiglottis', { part: 'airway', kind: KIND.cartilage, nu: 20, nv: 16, strands: 0, ends: [0, 0] }, (S) => { const r = strap([S.shield(L(0, -9.35, 4.55)), S.shield(L(0, -8.6, 4.2)), add(S.shield(L(0, -7.7, 3.85)), S.lid, 0.5), add(S.shield(L(0, -6.9, 3.6)), S.lid), add(S.shield(L(0, -6.35, 3.3)), S.lid, 1.2)], [0.12, 0.3, 0.75, 0.95, 0.5], [0.08, 0.08, 0.08, 0.07, 0.05], [0, 0.2, 1]); r.forEach((q, i) => (q.bend = [0, -2, -4, -5, -4][i])); return r })
one('windpipe', { part: 'airway', kind: KIND.windpipe, round: 0.004, nu: 76, nv: 22, strands: 0, ends: [0, 0] }, (S) => strap([S.ringed(L(0, -11.55, 2.85)), mix(S.ringed(L(0, -12.4, 2.75)), L(0, -12.4, 2.75), 0.5), L(0, -13.6, 2.45), L(0, -15.2, 1.95), L(0, -17, 1.35), L(0, -19, 0.8), L(0, -21, 0.2), L(0, -22.6, -0.35)], Array(8).fill(0.86), Array(8).fill(0.78), [0, 0, 1]))
both('windpipe branch', { part: 'airway', kind: KIND.windpipe, nu: 24, nv: 16, strands: 0, ends: [0, 0] }, (S, s) => strap([L(0.15 * s, -22.0, -0.2), L(0.75 * s, -23.1, -0.55), L((s > 0 ? 2.3 : 1.75) * s, -24.6, -1.1), L((s > 0 ? 3.4 : 2.5) * s, -25.6, -1.5)], [0.6, 0.6, 0.55, 0.45], [0.58, 0.56, 0.5, 0.42], [0, 0, 1]))

both('thyrohyoid', { nu: 14, nv: 12, strands: 10, ends: [0.08, 0.08] }, (S, s) => { const o = S.shield(L(1.5 * s, -9.55, 3.4)), e = S.hyoid([1.7 * s, -7.75, 3.55]); return strap([o, add(S.shield(L(1.5 * s, -8.7, 3.45)), [0.06 * s, 0, 0]), e], [0.45, 0.48, 0.45], [0.08, 0.15, 0.1].map((v) => v * swell(S.act.thyrohyoid)), [s, 0, 0.45]) })
both('sternothyroid', { nu: 34, nv: 12, strands: 10, ends: [0.05, 0.04] }, (S, s) => strap([L(0.75 * s, -18.8, 2.0), L(0.85 * s, -16.4, 1.98), L(1.0 * s, -14, 2.5), L(1.35 * s, -12, 2.85), S.shield(L(1.66 * s, -10.6, 3.05)), S.shield(L(1.56 * s, -9.75, 3.3))], [0.5, 0.55, 0.55, 0.5, 0.45, 0.4], [0.1, 0.15, 0.17, 0.16, 0.1, 0.07].map((v) => v * swell(S.act.sternothyroid)), [[0, 0, 1], [0.1 * s, 0, 1], [0.35 * s, 0, 1], [0.8 * s, 0, 0.8], [s, 0, 0.45], [s, 0, 0.45]]))
both('cricothyroid', { nu: 14, nv: 14, strands: 12, ends: [0.06, 0.08] }, (S, s) => { const f0 = S.ringed(L(0.22 * s, -11.1, 3.95)), b0 = S.ringed(L(0.85 * s, -11.35, 3.45)), f1 = S.shield(L(0.75 * s, -10.3, 4.15)), b1 = S.shield(L(1.5 * s, -10.6, 2.75)), k = [0, 0.5, 1]; return sheet(k.map((t) => add(mix(f0, f1, t), [0.12 * s * sin(PI * t), 0, 0.12 * sin(PI * t)])), k.map((t) => add(mix(b0, b1, t), [0.2 * s * sin(PI * t), 0, 0])), [0.11, 0.17, 0.11].map((v) => v * swell(S.act.cricothyroid)), [s, -0.2, 0.6]) })
both('vocalfolds', { kind: KIND.fold, nu: 18, nv: 16, strands: 8, ends: [0.05, 0.05] }, (S, s) => { const e = S.foldEnd(s), f = S.shield(L(0.005 * s, -9.95, 4.72)), thin = 1 - 0.3 * S.stretch, side = (p, w) => add(p, [w * s, -0.06, 0]); return [0, 0.35, 0.7, 1].map((t, i) => { const w = [0.2, 0.34, 0.3, 0.12][i], p = mix(e, f, t); return ring(side(p, w), [-w * s, 0, 0], [0, [0.16, 0.24, 0.22, 0.12][i] * thin * swell(S.act.vocalfolds), 0], { bend: 0.35 }) }) })
both('lateral cricoarytenoid', { part: 'foldsshut', nu: 12, nv: 10, strands: 6, ends: [0.1, 0.1] }, (S, s) => strap([S.ringed(L(0.92 * s, -10.8, 3.25)), S.ringed(L(0.85 * s, -10.45, 2.75)), S.ringed(L(0.66 * s, -10.15, 2.25))], [0.14, 0.18, 0.12], [0.08, 0.11, 0.08].map((v) => v * swell(S.act.foldsshut)), [s, 0.3, 0]))
one('transverse arytenoid', { part: 'foldsshut', nu: 14, nv: 10, strands: 7, ends: [0.12, 0.12] }, (S) => strap([-0.55, 0, 0.55].map((x) => S.ringed(L(x, -9.75, 1.78 - 0.06 * (x === 0)))), [0.26, 0.3, 0.26], [0.08, 0.12, 0.08].map((v) => v * swell(S.act.foldsshut)), [0, 0, -1]))
both('foldsopen', { nu: 14, nv: 12, strands: 10, ends: [0.08, 0.14] }, (S, s) => sheet([L(0.14 * s, -10.2, 1.74), L(0.35 * s, -10.15, 1.72), L(0.6 * s, -10.08, 1.88)].map(S.ringed), [L(0.2 * s, -11.35, 1.74), L(0.6 * s, -10.95, 1.74), L(0.68 * s, -10.28, 1.9)].map(S.ringed), [0.07, 0.12, 0.07].map((v) => v * swell(S.act.foldsopen)), [0.3 * s, 0, -1]))

let from = 0, grid = 0
/** The bodies: { id, part (row of person-layers.js), side (1 left, -1 right, 0 middle), first, rings, grid (first point), nu, nv, ... }. */
export const VOICE_BODIES = BODIES
export const RINGS = () => from
/** cm of the frame -> m of the head at rest and back. M: face.person.hard. */
export function frameOf(M) {
  const ax = [0, 1, 2].map((k) => [M[0][k], M[1][k], M[2][k]]), o = [M[0][3], M[1][3], M[2][3]], n = ax.map((v) => dot(v, v))
  return { place: (p) => [0, 1, 2].map((k) => o[k] + ax[0][k] * p[0] + ax[1][k] * p[1] + ax[2][k] * p[2]), way: (v) => [0, 1, 2].map((k) => ax[0][k] * v[0] + ax[1][k] * v[1] + ax[2][k] * v[2]), back: (p) => { const d = sub(p, o); return ax.map((v, k) => dot(d, v) / n[k]) }, size: Math.sqrt(n[0]) }
}
/** What the forms need to know: the pose (voice-pose.js) with the jaw of the face { R, t } in m. */
export function scene(pose, frame, jaw) {
  const turn = ({ R, t }, p) => [0, 1, 2].map((k) => R[3 * k] * p[0] + R[3 * k + 1] * p[1] + R[3 * k + 2] * p[2] + t[k]), jawed = (p, s = 1) => (jaw ? mix(p, frame.back(turn(jaw, frame.place(p))), s) : p)
  const { act, lift, stretch, open, lid } = pose, [hz, hy] = pose.hyoid, rolled = (p, y, z, a) => { const c = cos(a), s = sin(a), dy = p[1] - y, dz = p[2] - z; return [p[0], y + dy * c - dz * s, z + dy * s + dz * c] }
  const hyoid = (p) => add(jawed(p, 0.12), [0, hy + 0.35 * lift, hz]), move = [0, lift + 0.5 * hy, 0.2 * hz + 0.55 * max(0, lift + 0.5 * hy) + 0.4 * max(0, -lift - 0.5 * hy)] /* along the front of the neck bones: they lean forward above, and C5 stands out below */
  // Higher pitch: the thyroid cartilage tips forward and down over the ring cartilage, and the front of that comes up; the folds get longer.
  // DEEP: the larynx of a woman is less deep than the numbers of the forms, and the front muscles of the neck must pass before it.
  const flat = ([x, y, z]) => [x, y, 2.3 + DEEP * (z - 2.3)], shield = (p) => add(rolled(flat(p), -11.1, 2.4, 0.12 * stretch), move), ringed = (p) => add(rolled(flat(p), -11.1, 2.4, -0.1 * stretch), move)
  const under = UNDER.map(([z, y], i) => { const p = jawed([0, y, z], LOW[i]), h = i > 6 ? hyoid([0, y, z]) : p; return mix(p, h, i > 7 ? 0.8 : i > 6 ? 0.5 : 0) }), top = pose.top.map(([z, y], i) => jawed([0, y, z], pose.rest * [0.95, 0.95, 0.92, 0.85, 0.75, 0.6, 0.42, 0.28, 0.15, 0.1][i]))
  for (let i = 0; i < 10; i++) { const way = unit([0, RESTING_TOP[i][1] - UNDER[i][1], RESTING_TOP[i][0] - UNDER[i][0]]), l = dot(sub(top[i], under[i]), way), t = clamp(l, THICK[i], i ? (i > 1 ? 9 : 1.15) : 0.55 - 0.24 * smooth(9.7, 10.1, top[0][2]) /* over the lower teeth it is thin */); if (t !== l) under[i] = add(under[i], way, l - t) } // the tip lifts off the floor of the mouth
  // The tongue keeps its volume: what it loses in height it gets in width, as far as the teeth let it.
  const volume = (w) => { let v = 0; for (let i = 0; i < 9; i++) v += (w[i] * long(sub(top[i], under[i])) + w[i + 1] * long(sub(top[i + 1], under[i + 1]))) * long(sub(mix(top[i + 1], under[i + 1], 0.5), mix(top[i], under[i], 0.5))); return v }, k = clamp(VOLUME / volume(WIDE), 0.86, 1.12)
  const wide = WIDE.map((w, i) => min(w * k * (1 - pose.narrow * [0, 0.08, 0.18, 0.18, 0.14, 0.06, 0, 0, 0, 0][i]), i > 1 && i < 6 ? 2.28 : 2.2))
  const tongue = top.map((p, i) => { const b = sub(p, under[i]).map((v) => v / 2); return ring(mix(p, under[i], 0.5), [wide[i], 0, 0], b, { bend: -0.1 + pose.sides * [0, 0.35, 0.5, 0.5, 0.45, 0.3, 0.1, 0, 0, 0][i], groove: pose.groove * [0.35, 0.75, 0.6, 0.4, 0.25, 0.2, 0.2, 0.2, 0.1, 0][i] + 0.06 }) })
  const inTongue = (u, x, y) => { const f = clamp(u, 0, 0.999) * 9, i = Math.floor(f), t = f - i, A = tongue[i], B = tongue[i + 1], a = mix(A.a, B.a, t), b = mix(A.b, B.b, t), c = mix(A.c, B.c, t), w = 1 - 0.25 * (1 - y); return [0, 1, 2].map((q) => c[q] + a[q] * x * w + b[q] * y) }
  const LOWERED = [[6.1, -1.68], [5.3, -1.72], [4.6, -2.05], [4.2, -2.65], [3.95, -3.25], [3.85, -3.65], [3.8, -3.95]], RAISED = [[6.1, -1.68], [5.2, -1.55], [4.3, -1.22], [3.55, -1.2], [3.05, -1.55], [2.98, -2.05], [3.02, -2.4]]
  const line = LOWERED.map((p, i) => [0, RAISED[i][1] + (p[1] - RAISED[i][1]) * pose.velum, RAISED[i][0] + (p[0] - RAISED[i][0]) * pose.velum]), at = [0, 0.2, 0.42, 0.62, 0.8, 0.92, 1], velum = (k) => { let i = 0; while (i < 5 && at[i + 1] < k) i++; return mix(line[i], line[i + 1], (k - at[i]) / (at[i + 1] - at[i])) }
  const velumFlat = line.map((p, i) => { const t = sub(line[min(6, i + 1)], line[max(0, i - 1)]); return [0, -t[2], t[1]] })
  return { act, stretch, lid: [0, 0, lid], jaw: jawed, hyoid, shield, ringed, tongue, inTongue, velum, velumFlat, foldEnd: (s) => ringed(L((0.005 + 0.42 * open) * s, -9.98, 2.95)) }
}
/** The rings of all bodies for a pose, RING numbers each, in m of the head at rest: middle and share of the chest; half width, groove; half thickness, lower side; forward, bend. */
export function ringsOf(pose, frame, jaw, out = new Float32Array(RING * from)) {
  const S = scene(pose, frame, jaw); let o = 0
  for (const b of BODIES) for (const r of b.make(S, b.side)) { out.set(frame.place(r.c), o); out[o + 3] = 1 - headShare(r.c[1]); out.set(frame.way(r.a), o + 4); out[o + 7] = r.groove; out.set(frame.way(r.b), o + 8); out[o + 11] = r.down; out.set(frame.way(r.t), o + 12); out[o + 15] = r.bend; o += RING }
  return out
}
/** Where row i of the grid of a body is along it, 0 to 1: closer at the ends, which are round. */
export const alongOf = (b, i) => { if (b.closed) return i / b.nu; const t = i / (b.nu - 1); return 0.45 * t + 0.55 * (0.5 - 0.5 * cos(PI * t)) }
/** Place on body b at u along it and v round it (0 to 1), m, and the share of the chest: the same rule as formAt() of the shader (voice-muscles.js). */
export function placeOn(rings, b, u, v) {
  const n = b.rings, f = b.closed ? u * n : u * (n - 1), i = min(b.closed ? n - 1 : n - 2, Math.floor(f)), t = f - i, at = (k) => RING * (b.first + (b.closed ? (k + n) % n : clamp(k, 0, n - 1))), w = [-0.5 * t ** 3 + t * t - 0.5 * t, 1.5 * t ** 3 - 2.5 * t * t + 1, -1.5 * t ** 3 + 2 * t * t + 0.5 * t, 0.5 * t ** 3 - 0.5 * t * t], q = Array(16).fill(0)
  for (let k = 0; k < 4; k++) for (let j = 0; j < 16; j++) q[j] += w[k] * rings[at(i + k - 1) + j]
  const c = cos(2 * PI * v), s = sin(2 * PI * v), Y = sign(s) * abs(s) ** b.square, X = sign(c) * abs(c) ** b.square * (1 - (b.taper * (1 - Y)) / 2), end = b.closed ? 1 : clamp(min(u, 1 - u) / b.round), R = Math.sqrt(1 - (1 - end) ** 2), up = (Y > 0 ? Y : Y * q[11]) + q[15] * X * X - q[7] * exp(-((X / 0.28) ** 2)) * max(Y, 0)
  return [0, 1, 2].map((k) => q[k] + R * (q[4 + k] * X + q[8 + k] * up) + q[12 + k] * (1 - X * X)).concat(clamp(q[3]))
}
const NONE = Object.fromEntries([...VOICE_IDS, 'openers'].map((k) => [k, 0]))
export const RESTING_TOP = Object.freeze([[9.2, -3.85], [8.9, -3.4], [8.35, -2.85], [7.5, -2.45], [6.3, -2.4], [5.2, -2.85], [4.45, -3.75], [4.1, -5.0], [4.05, -6.3], [4.3, -7.1]])
/** She breathes through the nose: soft palate low, folds open. */
export const STILL = Object.freeze({ top: RESTING_TOP, rest: 1, hyoid: [0, 0], lift: 0, stretch: 0, open: 0.8, velum: 1, groove: 0, sides: 0, narrow: 0, lid: 0, act: NONE })
let VOLUME = 1; { const mid = RESTING_TOP.map(([z, y], i) => [(z + UNDER[i][0]) / 2, (y + UNDER[i][1]) / 2]), high = RESTING_TOP.map(([z, y], i) => hypot(z - UNDER[i][0], y - UNDER[i][1])); let v = 0; for (let i = 0; i < 9; i++) v += (WIDE[i] * high[i] + WIDE[i + 1] * high[i + 1]) * hypot(mid[i + 1][0] - mid[i][0], mid[i + 1][1] - mid[i][1]); VOLUME = v }
{ const S = scene(STILL, frameOf([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]), null); for (const b of BODIES) { b.rings = b.make(S, b.side).length; b.first = from; b.grid = grid; from += b.rings; grid += b.nu * b.nv; Object.freeze(b) } Object.freeze(BODIES) }
export const POINTS = grid
/** Triangles: corners of the grids. Round the body the grid is closed; the first and the last row shut the ends. */
export function voiceTriangles() {
  const T = []; for (const { nu, nv, grid: o, closed } of BODIES) for (let i = 0; i < (closed ? nu : nu - 1); i++) for (let j = 0; j < nv; j++) { const A = o + j + nv * i, B = o + ((j + 1) % nv) + nv * i, C = o + j + nv * ((i + 1) % nu), D = o + ((j + 1) % nv) + nv * ((i + 1) % nu); T.push(A, B, C, B, D, C) }
  return Uint32Array.from(T)
}
