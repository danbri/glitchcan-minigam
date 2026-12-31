// Where the bones of heath-body.bin (BodyParts3D 4.0, CC BY 4.0) stand in Ana: between the joints of the solver at rest. Used by body-bones.mjs and body-muscles.mjs.
// Each moved part keeps its map and its first place (map, from), so that soft parts can follow the bones near them. Record: docs/people-body/body-sdf.md.
import { readFileSync } from 'node:fs'
import { box, cross, sourceParts } from './source-parts.mjs'
import { TOES, toeEnd } from '../../src/engine/characters/foot-form.js'

const root = new URL('../../', import.meta.url), { hypot, min, max, abs, cos, sin, PI } = Math, XYZ = [0, 1, 2], FLOOR = 0.082
const all = sourceParts(new URL('docs/studies/picture-house/heath-body.bin', root))
for (const p of all) for (let i = 1; i < p.points.length; i += 3) p.points[i] += FLOOR
// Joints of the solver at rest (ana_rest of docs/studies/ana-push/ana.wasm; the same in all four solvers).
const solver = await (async () => { const w = (await WebAssembly.instantiate(readFileSync(new URL('docs/studies/ana-push/ana.wasm', root)), {})).instance.exports; w.ana_who(0); w.ana_stand(1); return Array.from({ length: 17 }, (_, b) => XYZ.map((k) => w.ana_rest(b, k))) })()
const [PELVIS, CHEST, UPPER, FORE, PALM, THIGH, SHIN, FOOT, HEAD] = [0, 1, 2, 3, 4, 10, 11, 12, 16]
const hand = JSON.parse(readFileSync(new URL('docs/studies/hands/hand-frames.json', root)))

// ---------- small tools
const add = (a, b, t = 1) => a.map((v, k) => v + t * b[k]), sub = (a, b) => add(a, b, -1), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), unit = (a) => { const l = hypot(...a); return a.map((v) => v / l) }, mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t)
const list = (p) => Array.from({ length: p.points.length / 3 }, (_, i) => Array.from(p.points.subarray(3 * i, 3 * i + 3))), mean = (q) => XYZ.map((k) => q.reduce((s, v) => s + v[k], 0) / q.length)
const pick = (...n) => n.map((i) => all[i]), moved = (p, f) => ({ ...p, points: Float64Array.from(list(p).flatMap(f)), map: f, from: p.points }), mm = (a) => a.map((v) => (1000 * v).toFixed(1)).join(' ')
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The mean of the points at the end of a part in a direction. */
const end = (p, way, part = 0.15) => { const q = list(p), h = q.map((v) => dot(v, way)), hi = max(...h), lo = min(...h); return mean(q.filter((_, i) => h[i] >= hi - part * (hi - lo))) }
/** A to A2 and B to B2; across the axis the scale is t; side is the direction that goes to side2. */
function between(A, B, A2, B2, side, side2, t) {
  const frame = (a, b, s) => { const u = unit(sub(b, a)), v = unit(add(s, u, -dot(s, u))); return [u, v, cross(u, v)] }, f = frame(A, B, side), g = frame(A2, B2, side2), long = hypot(...sub(B2, A2)) / hypot(...sub(B, A))
  const map = (p) => { const d = sub(p, A); return add(add(add(A2, g[0], long * dot(d, f[0])), g[1], t * dot(d, f[1])), g[2], t * dot(d, f[2])) }
  return Object.assign(map, { long })
}
const about = (axis, angle, c) => (p) => { const d = sub(p, c), k = cross(axis, d), s = dot(axis, d); return add(add(add(c, d, cos(angle)), k, sin(angle)), axis, s * (1 - cos(angle))) }
const Z = [0, 0, 1], X = [1, 0, 0]
const bodies = [] // { name, pair, kind, parts, h }
const put = (name, parts, more = {}) => bodies.push({ name, pair: false, kind: 'bone', parts, h: 0.002, ...more })

// ---------- trunk. Widths: docs/people-body/adult-measurements.md (wip/plan-notes) at 1763 mm; skin over the bone is 3 mm on each side.
const hip = solver[THIGH], hipFrom = [0.0019, 0.9603, 0.0935]
const pelvis = (p) => { const s = p[2] < 0 ? -1 : 1, z = abs(p[2]); return [hip[0] + 0.95 * (p[0] - hipFrom[0]), hip[1] + (p[1] > hipFrom[1] ? 0.86 : 0.95) * (p[1] - hipFrom[1]), s * (z < 0.0935 ? z : 0.0935 + 0.73 * (z - 0.0935))] }
// From the top of the sacrum to the lowest neck bone of ana-head-bones.bin.
const BASE = [1.0844, pelvis([0, 1.0844, 0])[1]], TOP = [1.560, 1.4715], slopeY = (TOP[1] - BASE[1]) / (TOP[0] - BASE[0]), height = (y) => BASE[1] + (y - BASE[0]) * slopeY
const trunk = (p) => {
  const up = smooth(1.38, 1.57, p[1]), high = smooth(1.36, 1.50, p[1]), front = max(0, p[0]), back = min(0, p[0]), low = smooth(1.13, 1.05, p[1])
  const deep = 0.92 * back + 0.92 * min(front, 0.02) + (0.75 + 0.17 * low - 0.13 * high) * max(0, front - 0.02)
  // Under the skin of her body (ana-suit.bin): the rib cage stands further back and is less deep, more so near the collar bones. The neck and the loin stay.
  const y = height(p[1]), x = deep + 0.012 * up - 0.002 * low, less = 0.17 * smooth(1.18, 1.27, y) + 0.32 * smooth(1.375, 1.44, y) * smooth(1.47, 1.45, y), behind = 0.013 * smooth(1.12, 1.25, y) * smooth(1.475, 1.40, y)
  // Ribs narrower than the spine: 240 mm at the widest place, for a chest of 269 mm with skin (adult-measurements.md).
  return [x - behind - less * max(0, x - behind), y, 0.87 * p[2] - 0.07 * Math.sign(p[2]) * max(0, abs(p[2]) - 0.03) - 0.010 * smooth(1.44, 1.57, p[1]) * smooth(0.03, -0.03, p[0])] // only the back moves: the breast bone stays in the middle
}
put('pelvis', pick(372, 513, 619).map((p) => moved(p, pelvis)))
const SPINE = [388, 385, 382, 379, 377, 376, 375, 374, 395, 394, 393, 391, 389, 386, 383, 380, 378] // lowest first
SPINE.forEach((n, i) => put('v:' + (i + 1), [moved(all[n], trunk)], { h: 0.00125 }))
const DISCS = [[438], [437], [436], [435], [432], [431], [430], [429], [428], [427], [426], [425], [424], [423], [449], [448], [446], [444]]
DISCS.forEach((n, i) => put('d:' + (i + 1), pick(...n).map((p) => moved(p, i ? trunk : (q) => mix(trunk(q), pelvis(q), 0.3))), { kind: 'cartilage', h: 0.00125 }))
const ribs = pick(450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460, 461, 556, 557, 558, 560, 562, 564, 566, 568, 570, 572, 573, 574)
put('chest', [...ribs, ...pick(398, 515)].map((p) => moved(p, trunk)), { h: 0.0015 })
put('chest', pick(463, 466, 469, 472, 475, 478, 479, 559, 561, 563, 565, 567, 569, 571).map((p) => moved(p, trunk)), { kind: 'cartilage', h: 0.0015 })

// ---------- shoulder: the blade goes with the ball of the arm to the joint of the solver; the collar bone joins it to the breast bone
const ball = [-0.0029, 1.5016, 0.1713], ARM = 0.93, TURN = 4 * PI / 180, blade = (p) => { const d = sub(p, ball); return add(solver[UPPER], [ARM * (cos(TURN) * d[0] + sin(TURN) * d[2]), ARM * d[1], cos(TURN) * d[2] - sin(TURN) * d[0]]) } // the inner edge turns back with the ribs
put('scapula', [moved(all[610], blade)], { pair: true, h: 0.001, thin: 0.0012 })
{ const p = all[589], a = end(p, [0.6, 0, -1], 0.08), b = end(p, [0, 0, 1], 0.08); var sc = add(trunk(a), [0.004, 0.006, 0.0095]), ac = blade(b); put('clavicle', [moved(p, between(a, b, sc, ac, X, X, 0.72))], { pair: true, h: 0.0015 }) }

// ---------- arm
const elbow = (() => { const q = list(all[594]).filter((v) => v[1] < 1.122 + FLOOR), c = mean(q); return [c[0], 1.1235 + FLOOR, 0.224] })()
put('humerus', [moved(all[594], between(ball, elbow, solver[UPPER], solver[FORE], Z, Z, 0.92))], { pair: true })
const wrist = [0.041, 0.872 + FLOOR, 0.276], ulnaEnd = end(all[617], [0, -1, 0], 0.03), radiusEnd = end(all[575], [0, -1, 0], 0.05), radiusHead = end(all[575], [0, 1, 0], 0.05)
// The source has the palm to the front. Ana's hands hang with the thumb to the front: the radius and the hand turn by a quarter about the line from the head of the radius to the end of the ulna.
let low = [...solver[PALM]], ulna, turn, radius
for (let i = 0; i < 12; i++) {
  ulna = between(elbow, wrist, solver[FORE], low, Z, Z, 0.92); const axis = unit(sub(ulna(radiusHead), ulna(ulnaEnd))); turn = about(axis, PI / 2, ulna(ulnaEnd)); radius = (p) => turn(ulna(p))
  low = add(low, sub(solver[PALM], radius(wrist)))
}
put('ulna', [moved(all[617], ulna)], { pair: true, h: 0.0015 }); put('radius', [moved(all[575], radius)], { pair: true, h: 0.0015 })
// Hand: carpal bones and the four long bones of the palm in one body, then each finger bone on its own frame.
const RAYS = [{ meta: 578, bones: [548, 528, 413] }, { meta: 580, bones: [551, 532, 416] }, { meta: 582, bones: [552, 517, 417] }, { meta: 585, bones: [549, 530, 414] }], THUMB = [576, 553, 418], carpals = [588, 593, 600, 608, 609, 614, 615, 616]
const at = (i, t = 0) => { const f = hand[i]; return add(add(solver[PALM], f.at), [f.r[1], f.r[4], f.r[7]], -t * f.long) }, back = (i) => [hand[i].r[2], hand[i].r[5], hand[i].r[8]]
const joint = (p, q) => { const way = unit(sub(mean(list(q)), mean(list(p)))); return mix(end(p, way), end(q, way.map((v) => -v)), 0.5) }
const middleBase = joint(all[614], all[580]), middleTip = joint(all[580], all[551]), W0 = wrist, reach = hypot(...sub(at(3), solver[PALM])) / hypot(...sub(middleTip, W0)), DORSAL = [-1, 0, 0], OUT = [0, 0, 1]
const palm = between(W0, middleTip, solver[PALM], at(3), DORSAL, OUT, 0.88)
// The source joint centres include the cartilaginous space. The rigid
// SDF is the ossified part. Reserve an estimated 0.75 mm at each moving
// surface, keeping the link frames and distal tips in their original places.
const articular = 0.00075
const jointEnd = (i, t, side) => at(i, t + side * articular / hand[i].long)
// At the thumb base the trapezium is part of the shared carpal field.
// Leave the full interval on the first metacarpal side of that joint.
const digitFit = (a, b, k, tip, dorsal, scale) =>
  between(a, b, jointEnd(k, 0, k === 12 ? 2 : 1), k % 3 === 2 ? at(k, tip) : jointEnd(k, 1, -1), dorsal, back(k), scale)
const inPalm = [...pick(...carpals).map((p) => moved(p, palm))]
RAYS.forEach(({ meta, bones }, r) => {
  const m = all[meta], way = unit(sub(mean(list(all[bones[0]])), mean(list(m)))), base = end(m, way.map((v) => -v)), knuckle = joint(m, all[bones[0]]); inPalm.push(moved(m, between(base, knuckle, palm(base), jointEnd(3 * r, 0, -1), DORSAL, OUT, 0.88)))
  bones.forEach((n, i) => { const a = i ? joint(all[bones[i - 1]], all[n]) : knuckle, w = unit(sub(mean(list(all[n])), a)), b = i < 2 ? joint(all[n], all[bones[i + 1]]) : end(all[n], w), k = 3 * r + i; put('finger:' + (k + 1), [moved(all[n], digitFit(a, b, k, 0.78, DORSAL, 0.85))], { pair: true, h: 0.00075 }) })
})
THUMB.forEach((n, i) => { const w0 = unit(sub(mean(list(all[THUMB[1]])), mean(list(all[576])))), a = i ? joint(all[THUMB[i - 1]], all[n]) : end(all[n], w0.map((v) => -v)), b = i < 2 ? joint(all[n], all[THUMB[i + 1]]) : end(all[n], unit(sub(mean(list(all[n])), a))), k = 12 + i; put('finger:' + (k + 1), [moved(all[n], digitFit(a, b, k, 0.82, [0, 0, 1], 0.88))], { pair: true, h: 0.00075 }) })
put('palm', inPalm, { pair: true, h: 0.001 })

// ---------- leg
const knee = [-0.006, 0.4245 + FLOOR, 0.0776], ankle = (() => { const q = list(all[611]).filter((v) => v[1] > -0.004 + FLOOR); return mean(q) })()
put('femur', [moved(all[591], between(hipFrom, knee, solver[THIGH], solver[SHIN], Z, Z, 0.94))], { pair: true })
const shank = between(knee, ankle, solver[SHIN], solver[FOOT], Z, Z, 0.94)
const OUT_TOES = -21 * PI / 180 // her feet point almost straight forward: the shin takes this turn along its length, the foot has all of it
/** The knobs of the ankle: narrower, about 58 mm of bone. Shin and foot take it together, so that the joint still fits. */
const knobs = ([x, y, z]) => [x, y, solver[FOOT][2] + (z - solver[FOOT][2]) * (1 - 0.08 * smooth(0.17, 0.11, y) * smooth(0.035, 0.065, y))]
const shin = (p) => { const q = shank(p), t = OUT_TOES * smooth(solver[SHIN][1] - 0.03, solver[FOOT][1] + 0.03, q[1]), d = sub(q, solver[FOOT]); return knobs(add(solver[FOOT], [cos(t) * d[0] - sin(t) * d[2], d[1], cos(t) * d[2] + sin(t) * d[0]])) }
put('shin', pick(613, 592).map((p) => moved(p, shin)), { pair: true }); put('patella', [moved(all[607], shank)], { pair: true, h: 0.0015 })
const inFoot = all.filter((p) => p.material === 0 && p.link === 0 && box(p.points).lo[2] > 0 && p.points.length > 30), foot = (p) => { const d = sub(p, ankle); return knobs(add(solver[FOOT], [0.95 * (cos(OUT_TOES) * d[0] - sin(OUT_TOES) * d[2]), 0.95 * d[1], 0.95 * (cos(OUT_TOES) * d[2] + sin(OUT_TOES) * d[0])])) } // her feet point almost straight forward
// The bare foot is 260 mm long (foot-form.js), the one in the shoe is less: from the ankle on the free bones get longer and a little wider, and the ball stands lower. Each toe goes along the joints of its skin, so that the bone is in the middle of it.
const free = (q) => { const [x, y, z] = foot(q), f = smooth(0.01, 0.06, x), out = smooth(0.012, 0.035, x) * smooth(0.112, 0.125, z); return [x * (x < 0 ? 1.03 : 1 + 0.1 * f), y - 0.0075 * smooth(0.012, 0.09, x), 0.082 + (z - 0.082) * (1 + 0.05 * f)] }
const TOE_BONES = [[10, 3], [11, 5, 0], [12, 6, 1], [13, 7, 2], [14, 8, 4]].map((r) => r.map((i) => inFoot[i])), META = [15, 16, 17, 18, 19].map((i) => inFoot[i]) // places in inFoot, big toe first
const toeMap = new Map(TOE_BONES.flatMap((bones, i) => { const t = TOES[i], m = (p) => p.map((v) => v / 1000), J = [t.base, t.mid, ...(t.end ? [t.end] : []), toeEnd(i)].map(m), way = unit(sub(mean(list(bones.at(-1))), mean(list(bones[0])))), back = way.map((v) => -v), S = [joint(META[i], bones[0]), ...bones.slice(1).map((b, k) => joint(bones[k], b)), end(bones.at(-1), way, 0.1)]
  return bones.map((b, k) => [b, between(S[k], S[k + 1], J[k], J[k + 1], [0, 1, 0], [0, 1, 0], i ? 0.95 : k ? 0.88 : 0.95)]) }))
put('foot', inFoot.map((p) => moved(p, toeMap.get(p) ?? free)), { pair: true, h: 0.001 })
// In the shoe: heel up, toes flat, straight and a little narrower. The joint of the solver lies low in this shoe, so the foot is also less high (SHOE.high); see the record.
const SHOE = { lift: 14 * PI / 180, high: 0.73, ball: 0.092, soft: 0.016, middle: 0.0685 }
const straight = (() => { const q = inFoot.flatMap((p) => list(p).map(foot)).map((p) => sub(p, solver[FOOT])), heel = mean(q.filter((p) => p[0] < -0.035)), toes = mean(q.filter((p) => p[0] > 0.12)); return Math.atan2(toes[2] - heel[2], toes[0] - heel[0]) })()
const inShoe = (p) => {
  const d = sub(foot(p), solver[FOOT]), s = d[0] * cos(straight) + d[2] * sin(straight), z = d[2] * cos(straight) - d[0] * sin(straight), way = (x) => SHOE.lift * (1 - smooth(SHOE.ball - SHOE.soft, SHOE.ball + SHOE.soft, x)), y = SHOE.high * d[1]
  let x = 0, h = 0; const n = 60; for (let i = 0; i < n; i++) { const a = way((s * (i + 0.5)) / n); x += (cos(a) * s) / n; h -= (sin(a) * s) / n }
  const a = way(s), wide = 1 - 0.14 * smooth(0, 0.07, s) - 0.1 * smooth(0.10, 0.14, s)
  return [solver[FOOT][0] + x + y * sin(a), solver[FOOT][1] + h + y * cos(a), solver[FOOT][2] + wide * z + (SHOE.middle - solver[FOOT][2]) * mix([0.5], [1], smooth(0, 0.07, s))[0]]
}
put('shod', inFoot.map((p) => moved(p, inShoe)), { pair: true, h: 0.001 })

export { abs, ac, all, ankle, at, ball, between, bodies, cos, DISCS, elbow, FLOOR, FORE, hand, hypot, inFoot, knee, list, max, mean, min, mix, mm, PALM, PI, radius, radiusHead, reach, root, sc, shank, SHIN, sin, slopeY, smooth, solver, sub, THIGH, trunk, ulna, ulnaEnd, UPPER, XYZ, Z, hipFrom }
