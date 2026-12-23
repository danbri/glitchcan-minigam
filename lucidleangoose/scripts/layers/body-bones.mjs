// Bake of the bones of the whole body below the neck: public/characters/ana-body-bones.bin, and the check of their place and size.
// Source: docs/studies/picture-house/heath-body.bin (BodyParts3D 4.0, CC BY 4.0). The bones go between the joints of the solver at rest.
// node scripts/layers/body-bones.mjs [--look <folder>] : with --look it writes only the fitted parts for a quick picture. About 3 minutes.
// Record: docs/people-body/body-sdf.md. Movement of the bones: src/engine/characters/layer-rig.js.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { box, cross, sourceParts } from './source-parts.mjs'
import { boneField } from './bone-field.mjs'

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
const pick = (...n) => n.map((i) => all[i]), moved = (p, f) => ({ ...p, points: Float64Array.from(list(p).flatMap(f)) }), mm = (a) => a.map((v) => (1000 * v).toFixed(1)).join(' ')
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
  return [deep + 0.012 * up - 0.002 * low, height(p[1]), 0.87 * p[2] - 0.010 * smooth(1.44, 1.57, p[1]) * smooth(0.03, -0.03, p[0])] // only the back moves: the breast bone stays in the middle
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
const ball = [-0.0029, 1.5016, 0.1713], ARM = 0.93, blade = (p) => solver[UPPER].map((v, k) => v + (k === 2 ? 1 : ARM) * (p[k] - ball[k]))
put('scapula', [moved(all[610], blade)], { pair: true, h: 0.001, thin: 0.0012 })
{ const p = all[589], a = end(p, [0.6, 0, -1], 0.08), b = end(p, [0, 0, 1], 0.08); var sc = add(trunk(a), [0.004, 0.006, 0.0095]), ac = blade(b); put('clavicle', [moved(p, between(a, b, sc, ac, X, X, 0.88))], { pair: true, h: 0.0015 }) }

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
const inPalm = [...pick(...carpals).map((p) => moved(p, palm))]
RAYS.forEach(({ meta, bones }, r) => {
  const m = all[meta], way = unit(sub(mean(list(all[bones[0]])), mean(list(m)))), base = end(m, way.map((v) => -v)), knuckle = joint(m, all[bones[0]]); inPalm.push(moved(m, between(base, knuckle, palm(base), at(3 * r), DORSAL, OUT, 0.88)))
  bones.forEach((n, i) => { const a = i ? joint(all[bones[i - 1]], all[n]) : knuckle, w = unit(sub(mean(list(all[n])), a)), b = i < 2 ? joint(all[n], all[bones[i + 1]]) : end(all[n], w), k = 3 * r + i; put('finger:' + (k + 1), [moved(all[n], between(a, b, at(k), at(k, i < 2 ? 1 : 0.78), DORSAL, back(k), 0.85))], { pair: true, h: 0.00075 }) })
})
THUMB.forEach((n, i) => { const w0 = unit(sub(mean(list(all[THUMB[1]])), mean(list(all[576])))), a = i ? joint(all[THUMB[i - 1]], all[n]) : end(all[n], w0.map((v) => -v)), b = i < 2 ? joint(all[n], all[THUMB[i + 1]]) : end(all[n], unit(sub(mean(list(all[n])), a))), k = 12 + i; put('finger:' + (k + 1), [moved(all[n], between(a, b, at(k), at(k, i < 2 ? 1 : 0.82), [0, 0, 1], back(k), 0.88))], { pair: true, h: 0.00075 }) })
put('palm', inPalm, { pair: true, h: 0.001 })

// ---------- leg
const knee = [-0.006, 0.4245 + FLOOR, 0.0776], ankle = (() => { const q = list(all[611]).filter((v) => v[1] > -0.004 + FLOOR); return mean(q) })()
put('femur', [moved(all[591], between(hipFrom, knee, solver[THIGH], solver[SHIN], Z, Z, 0.94))], { pair: true })
const shank = between(knee, ankle, solver[SHIN], solver[FOOT], Z, Z, 0.94)
put('shin', pick(613, 592).map((p) => moved(p, shank)), { pair: true }); put('patella', [moved(all[607], shank)], { pair: true, h: 0.0015 })
const inFoot = all.filter((p) => p.material === 0 && p.link === 0 && box(p.points).lo[2] > 0 && p.points.length > 30), foot = (p) => [solver[FOOT][0] + 0.95 * (p[0] - ankle[0]), solver[FOOT][1] + 0.95 * (p[1] - ankle[1]), solver[FOOT][2] + 0.95 * (p[2] - ankle[2])]
put('foot', inFoot.map((p) => moved(p, foot)), { pair: true, h: 0.001 })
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

// ---------- checks
const boxOf = (name, n = null) => { const q = bodies.filter((b) => b.name === name).flatMap((b) => (n === null ? b.parts : [b.parts[n]])), b = q.map((p) => box(p.points)); return { lo: XYZ.map((k) => min(...b.map((v) => v.lo[k]))), hi: XYZ.map((k) => max(...b.map((v) => v.hi[k]))) } }
const part = (name, f, k) => { const q = bodies.filter((b) => b.name === name).flatMap((b) => b.parts.flatMap(list)).filter(f).map((v) => v[k]); return max(...q) - min(...q) }
const rows = [
  ['pelvis width (biiliac)', 1000 * (boxOf('pelvis').hi[2] - boxOf('pelvis').lo[2]) + 6, 291, 22], ['hip width (bitrochanteric)', 2000 * boxOf('femur').hi[2] + 6, 326, 18], ['shoulder width (biacromial)', 2000 * boxOf('scapula').hi[2], 382, 15],
  ['chest width', 1000 * (boxOf('chest').hi[2] - boxOf('chest').lo[2]) + 6, 269, 17], ['chest depth, breast bone to spine', 1000 * (boxOf('chest').hi[0] - boxOf('v:12').lo[0]) + 6, 181, 19],
  ['elbow width, both', 2000 * part('humerus', (v) => v[1] < 1.14, 2) + 12, 129, 7], ['wrist width, both', 2 * 1000 * (max(boxOf('radius').hi[0], -9) - min(...bodies.find((b) => b.name === 'ulna').parts.flatMap(list).filter((v) => v[1] < 0.90).map((v) => v[0]))) + 12, 103, 6],
  ['knee width, both', 2000 * part('femur', (v) => v[1] < 0.54, 2) + 12, 187, 11], ['ankle width, both', 2000 * part('shin', (v) => v[1] < 0.11, 2) + 12, 136, 8]]
console.log('size, mm: this body with 3 mm of skin on each side, table at 1763 mm, difference in spreads')
for (const [n, v, t, s] of rows) console.log(' ', n.padEnd(36), v.toFixed(0).padStart(4), String(t).padStart(4), ((v - t) / s).toFixed(1))
console.log('scale along the bone: trunk', slopeY.toFixed(2), 'humerus', between(ball, elbow, solver[UPPER], solver[FORE], Z, Z, 1).long.toFixed(2), 'forearm', ulna.long.toFixed(2), 'palm', reach.toFixed(2), 'femur', between(hipFrom, knee, solver[THIGH], solver[SHIN], Z, Z, 1).long.toFixed(2), 'shin', shank.long.toFixed(2))
{ // the shoe of the figure at rest: [x, low, high, inner side, outer side] in mm (from the mesh of the app)
  const shoe = [[-75, 68, 124, 67, 87], [-60, 45, 124, 51, 102], [-45, 42, 124, 45, 107], [-30, 42, 124, 45, 109], [-15, 49, 124, 43, 111], [0, 45, 124, 42, 113], [15, 38, 124, 42, 118], [30, 23, 124, 43, 122], [45, 7, 124, 40, 127], [60, 6, 124, 38, 130], [75, 1, 78, 33, 132], [90, 0, 66, 31, 130], [105, 0, 45, 34, 128], [120, 0, 32, 34, 120], [135, 0, 28, 39, 111], [150, 1, 21, 49, 104], [165, 3, 9, 68, 84]]
  const q = bodies.find((b) => b.name === 'shod').parts.flatMap(list).map((p) => p.map((v) => 1000 * v))
  console.log('foot in the shoe, bone outside the shoe at x: below, above, inner, outer, mm (above 0: outside)')
  for (const [x, lo, hi, a, b] of shoe) { const w = q.filter((p) => abs(p[0] - x) < 7.5); if (w.length) console.log('  ', String(x).padStart(4), [lo - min(...w.map((p) => p[1])), max(...w.map((p) => p[1])) - hi, a - min(...w.map((p) => p[2])), max(...w.map((p) => p[2])) - b].map((v) => v.toFixed(0).padStart(4)).join(' ')) }
}
console.log('collar bone', mm(sc), 'to', mm(ac), '; elbow of the source', mm(elbow), '; ankle', mm(ankle), '; foot low', (1000 * boxOf('foot').lo[1]).toFixed(1), 'long', (1000 * (boxOf('foot').hi[0] - boxOf('foot').lo[0])).toFixed(0), 'parts', inFoot.length)
// Depth under the clothes: the form of dress-form.js (trunk as ellipses, limbs as rows of balls). It is a form for the clothes, not her skin.
{ const f = JSON.parse(readFileSync(new URL('src/engine/ana/dress-form.json', root))), over = []
  for (const b of bodies.filter((b) => /^(pelvis|chest|v:|d:|scapula|clavicle)/.test(b.name))) { let worst = -9, where; for (const p of b.parts.flatMap(list)) { const y = 1000 * p[1], i = (y - f.low) / ((f.top - f.low) / (f.trunk.length - 1)); if (i < 0 || i > f.trunk.length - 1) continue; const e = f.trunk[Math.floor(i)], g = f.trunk[Math.ceil(i)], [c, d, w] = mix(e, g, i % 1), r = (abs((1000 * p[0] - c) / d) ** f.power + abs((1000 * p[2]) / w) ** f.power) ** (1 / f.power), o = (r - 1) * min(d, w); if (o > worst) { worst = o; where = p } } if (worst > -4) over.push(b.name + ' ' + worst.toFixed(0) + ' at ' + mm(where)) }
  console.log('trunk bones less than 4 mm inside the clothes form, mm (above 0: outside):', over.join('; ') || 'none') }

const look = process.argv.indexOf('--look')
if (look > 0) { writeFileSync(process.argv[look + 1] + '/fitted.json', JSON.stringify(bodies.map((b) => ({ name: b.name, pair: b.pair, kind: b.kind, parts: b.parts.map((p) => ({ points: Array.from(p.points, (v) => +v.toFixed(5)), triangles: p.triangles })) })))); process.exit(0) }

// ---------- what the rule of movement needs (layer-rig.js): the discs from the lowest, the ends of the collar bone, the line that the radius turns about
const headFile = gunzipSync(readFileSync(new URL('public/characters/ana-head-bones.bin', root))), neck = JSON.parse(headFile.subarray(8, 8 + headFile.readUInt32LE(4))).neck
const middle = (name) => { const b = boxOf(name); return mix(b.lo, b.hi, 0.5) }, disc = [...DISCS.slice(0, 18).map((_, i) => middle('d:' + (i + 1))), ...[6, 5, 4, 3, 2].map((i) => mix(neck[i], neck[i - 1], 0.5))]
const rest = { disc, sc, ac, radius: [radius(radiusHead), ulna(ulnaEnd)] }

// ---------- the fields
const arrays = {}, blob = []; let size = 0, bricks = 0
const store = (k, v) => { const b = Buffer.from(v.buffer, v.byteOffset, v.byteLength), gap = (8 - (b.length % 8)) % 8; arrays[k] = [size, v.length, v.constructor.name]; blob.push(b, Buffer.alloc(gap)); size += b.length + gap }
const made = bodies.map((b, i) => {
  const f = boneField(b.parts, { h: b.h, band: 3 * b.h, join: b.name === 'pelvis' ? 0.002 : 0.0003, soft: 0.8 * b.h, thin: b.thin }); bricks += f.kept.length
  store('map' + i, f.map); const v = new Int8Array(f.kept.length * 729); f.kept.forEach((k, j) => v.set(k, 729 * j)); store('bricks' + i, v)
  console.log(b.name.padEnd(10), b.kind.padEnd(9), 'cell', 1000 * b.h, 'mm, bricks', f.kept.length, 'volume', f.report.volume, 'ml, moved out', f.report.out.join(' '), 'mm')
  return { name: b.name, pair: b.pair, kind: b.kind, lo: f.lo, h: f.h, band: f.band, size: f.size, count: f.kept.length }
})
const head = Buffer.from(JSON.stringify({ rest, bodies: made, arrays })), pad = Buffer.alloc((8 - (head.length % 8)) % 8, 32), begin = Buffer.alloc(8); begin.write('LGS1', 0, 'latin1'); begin.writeUInt32LE(head.length + pad.length, 4)
const out = gzipSync(Buffer.concat([begin, head, pad, ...blob]), { level: 9 }); writeFileSync(new URL('public/characters/ana-body-bones.bin', root), out)
console.log('file', out.length, 'bytes, open', size, ', bricks', bricks, ', bodies', made.length, ', drawn', made.reduce((s, b) => s + 1 + b.pair, 0))
