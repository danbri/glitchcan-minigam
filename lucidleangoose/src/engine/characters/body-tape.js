// A tape round a body: girths and depths of the shapes of skin-shapes.js in the rest pose, mm, without a GPU. The same chain as body() of suit-body.js.
// A girth is the convex hull of a cut, as a tape lies; the places are those of scripts/sdf-body/measure.py. Record: docs/people-body/body-design.md.
import { handBone } from './skin-shapes.js'
import { ball, cone, hillOf, soft, sweep } from './foot-form.js'

const add = (a, b, t = 1) => a.map((v, i) => v + b[i] * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], clamp = (x, a, b) => Math.min(b, Math.max(a, x)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((v) => v / Math.hypot(...a))
/** Rows from the body to the own frame of a shape with this turn (axis times angle). */
const rows = (w) => { const a = Math.hypot(...w); if (a < 1e-9) return null; const k = w.map((v) => v / a), c = Math.cos(a), s = -Math.sin(a); return [0, 1, 2].map((i) => { const e = [0, 1, 2].map((j) => +(i === j)), x = cross(k, e); return e.map((v, j) => v * c - x[j] * s + k[j] * k[i] * (1 - c)) }) }
const flip = (p) => [p[0], p[1], -p[2]]

/** One union of shapes: outlines, solids, hills. low, high: only parts near these heights are asked. both: the mirror images too. */
function union(parts, both, low, high, palm = false, fingers = false) {
  const near = (p) => (p.t === 's' ? true : p.t === 'c' ? Math.max(p.v[1] + p.v[6], p.v[4] + p.v[7]) + p.k > low && Math.min(p.v[1] - p.v[6], p.v[4] - p.v[7]) - p.k < high : Math.abs(p.v[1] - (low + high) / 2) < (high - low) / 2 + 3 * Math.max(...p.v.slice(3, 6)) + p.k)
  const mine = parts.filter((p) => !p.bake && (fingers || p.bones.every(b => !handBone(b) || (palm && (b === 'palm' || b === 'hypothenar')))) && near(p)), lines = mine.filter((p) => p.t === 's').map((p) => [sweep(p), p.k]), hills = mine.filter((p) => p.t === 'b' && !p.bend).map((p) => [hillOf(p), p.high, both && p.pair !== false])
  const solids = mine.filter((p) => p.t === 'e' || p.t === 'c').map((p) => [p.t === 'e' ? ball(p.v.slice(0, 3), p.v.slice(3, 6), rows(p.v.slice(6, 9))) : cone(p.v.slice(0, 3), p.v.slice(3, 6), p.v[6], p.v[7]), p.k, both && p.pair !== false])
  return (p) => {
    const q = both ? flip(p) : p; let d = lines[0][0](p); for (let i = 1; i < lines.length; i++) d = soft(d, lines[i][0](p), lines[i][1])
    for (const [f, k, two] of solids) d = soft(d, two ? soft(f(p), f(q), k) : f(p), k)
    if (d < 60) for (const [f, high, two] of hills) d -= high * (two ? f(p) + f(q) : f(p))
    return d
  }
}
/** Forearm, wrist, and the fixed part of the palm in one field. Include the
 * free digits for checks against the extracted articulated surface. Input is in mm, right side at rest. */
export function wristField(body, fingers = false) {
  const y = body.joints.wrist[1]
  return union(body.limbs.find(l => l.n === 'arm').parts, false, y - (fingers ? 210 : 80), y + 90, true, fingers)
}

/** Girth, depth and width of the cut in the plane of u and w round c: the first surface from the middle outwards. half: the cut is the same on both sides of u, so half of it is enough. */
function cut(f, c, u, w, far, half, n = 60) {
  const pts = [], m = half ? n / 2 + 1 : n, p = [0, 0, 0]; let last = 0
  for (let i = 0; i < m; i++) {
    const a = (i * 2 * Math.PI) / n, x = Math.cos(a), y = Math.sin(a), d0 = u[0] * x + w[0] * y, d1 = u[1] * x + w[1] * y, d2 = u[2] * x + w[2] * y, at = (r) => { p[0] = c[0] + d0 * r; p[1] = c[1] + d1 * r; p[2] = c[2] + d2 * r; return f(p) }
    let r = 0
    if (last) { // the neighbour is a good first guess: secant steps from there
      let r0 = last, v0 = at(r0), r1 = r0 - v0 * 1.1 || r0 + 0.1; for (let k = 0; k < 6; k++) { const v1 = at(r1); if (Math.abs(v1) < 0.08) { r = r1; break } const slope = (v1 - v0) / (r1 - r0); if (!(slope > 0.1)) break; r0 = r1; v0 = v1; r1 -= clamp(v1 / slope, -25, 25) }
      if (!(r > 8 && r < far && Math.abs(r - last) < 30)) r = 0
    }
    if (!r) { let from = 10, a0 = at(from), hi = 0, a1 = 0; for (let q = from + 10; q < far; q += 10) { const v = at(q); if (v > 0) { hi = q; a1 = v; break } from = q; a0 = v } if (!hi) r = far; else for (let k = 0; k < 6; k++) { r = from + ((hi - from) * a0) / (a0 - a1); const v = at(r); if (Math.abs(v) < 0.05) break; if (v > 0) { hi = r; a1 = v } else { from = r; a0 = v } } }
    last = r; pts.push([r * x, r * y])
  }
  if (half) for (let i = m - 2; i > 0; i--) pts.push([pts[i][0], -pts[i][1]])
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), sorted = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), hull = (l) => { const h = []; for (const a of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (a[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (a[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(a) } return h.slice(0, -1) }
  const h = [...hull(sorted), ...hull(sorted.reverse())]; let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += (p[0] * q[1] - q[0] * p[1]) / 2 })
  return { girth: h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + Math.hypot(p[0] - q[0], p[1] - q[1]) }, 0), deep: Math.max(...xs) - Math.min(...xs), wide: Math.max(...ys) - Math.min(...ys), front: c[0] + Math.max(...xs), back: c[0] + Math.min(...xs), area }
}
/** Distance of points (3 numbers each, m at rest) from the surface of a body without its hands, feet and head, mm; below 0 is inside. only: 'arms', or 'rest' for trunk and legs. */
export function surface(body, at, only = '') {
  const [leg, arm] = body.limbs, out = new Float32Array(at.length / 3), STEP = 40, bands = new Map()
  for (let i = 0; i < out.length; i++) { const b = Math.floor((1000 * at[3 * i + 1]) / STEP); bands.has(b) ? bands.get(b).push(i) : bands.set(b, [i]) }
  for (const [b, list] of bands) {
    const low = b * STEP, high = low + STEP, trunk = only !== 'arms' && high > 760 && union(body.trunk, true, low, high), legs = only !== 'arms' && low < 1130 && union(leg.parts, false, low, high), arms = only !== 'rest' && high > 860 && union(arm.parts, false, low, high)
    for (const i of list) {
      const p = [0, 1, 2].map((c) => 1000 * at[3 * i + c]), q = flip(p), join = smooth(...leg.reach, p[1]), l = legs ? soft(legs(p), legs(q), 0.5 + 13.5 * join) : 1e3, t = trunk ? trunk(p) : 1e3
      out[i] = Math.min(legs && trunk ? Math.min(soft(t, l, 2 + (leg.k - 2) * join), t) : Math.min(t, l), arms ? arms(p) : 1e3, arms ? arms(q) : 1e3)
    }
  }
  return out
}
const X = [1, 0, 0], Z = [0, 0, 1], smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The cuts of a body: at(name) gives { girth, deep, wide, front, back, area } in mm. */
export function tape(body) {
  const [leg, arm] = body.limbs, J = body.joints
  const trunk = (y, far = 340) => {
    const t = union(body.trunk, true, y, y), join = smooth(...leg.reach, y), l = y < 1130 && union(leg.parts, false, y, y)
    return cut(!l ? t : (p) => { const g = t(p), a = l(p), b = l(flip(p)); return Math.min(soft(g, soft(a, b, 0.5 + 13.5 * join), 2 + (leg.k - 2) * join), g) }, [0, y, 0], X, Z, far, true)
  }
  const thigh = (y, far, c = [-3, y, 90]) => cut(union(leg.parts, false, y, y), c, X, Z, far, false)
  const across = (a, b, t) => { const d = unit(add(b, a, -1)), w = unit(cross(d, X)), c = add(a, add(b, a, -1), t); return cut(union(arm.parts, false, c[1] - 30, c[1] + 30), c, cross(w, d), w, 120, false) }
  const most = (l) => l.reduce((a, b) => (b.girth > a.girth ? b : a)), least = (l) => l.reduce((a, b) => (b.girth < a.girth ? b : a))
  const PLACES = {
    bust: () => trunk(1256), under: () => trunk(1185), waist: () => least([1110, 1130, 1150].map((y) => trunk(y))), belly: () => trunk(1062), hip: () => most([870, 890].map((y) => trunk(y))),
    thigh: () => thigh(784, 200), knee: () => thigh(511, 130), calf: () => most([350, 374, 398].map((y) => thigh(y, 130, [-5, y, 82]))), upper: () => across(J.shoulder, J.elbow, 0.5), fore: () => most([0.12, 0.2, 0.28].map((t) => across(J.elbow, J.wrist, t))),
  }
  return { at: (n) => PLACES[n](), trunk, thigh, across: (t) => (t <= 1 ? across(J.shoulder, J.elbow, t) : across(J.elbow, J.wrist, t - 1)) }
}
