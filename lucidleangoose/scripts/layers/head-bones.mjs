// Skull, jaw, teeth and neck bones of Ana as distance bricks: writes public/characters/ana-head-bones.bin (format: docs/people-body/body-sdf.md).
//   node scripts/layers/head-bones.mjs      (some minutes)
// Only sources: docs/studies/picture-house/heath-body.bin (BodyParts3D 4.0, record docs/people-body/heath.md) and the skin of Ana's own head.
// The source file has no names: the parts are told by place and shape (source-parts.mjs). Licence note: public/characters/ana-head-bones-LICENCE.txt.
import { readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { gzipSync } from 'node:zlib'
import { sourceParts } from './source-parts.mjs'
registerHooks({ resolve: (s, c, next) => next(s.split('?')[0], c), load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') ? 'module' : c.format }) })
const root = new URL('../../', import.meta.url), get = (f) => { const b = readFileSync(new URL(f, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const { Face, unpack } = await import(new URL('docs/studies/faces/face.js', root)), { heal } = await import(new URL('docs/studies/faces/hair.js', root)), { bakeBricks, readBricks } = await import(new URL('src/engine/brick-sdf.js', root)), { boneField } = await import('./bone-field.mjs')
const { cos, sin, hypot, max, min, exp, round, floor, ceil, abs } = Math, XYZ = [0, 1, 2]
const mean = (p) => XYZ.map((k) => { let q = 0; for (let i = k; i < p.length; i += 3) q += p[i]; return (3 * q) / p.length })

// ---------- the parts, told by place and shape in the source (number = place in the file; the names are ours)
const parts = sourceParts(new URL('docs/studies/picture-house/heath-body.bin', root)), pick = (...n) => n.map((k) => parts[k])
const jaw = pick(514), spine = pick(396, 397, 381, 384, 387, 390, 392), cheek = pick(512, 618), nose = pick(496, 604)
const cranium = [...pick(420, 498, 606, 535, 505, 612, 620, 419, 493, 601, 497, 605, 621, 487, 595, 489, 597), ...cheek, ...nose]
const teeth = parts.slice(0, 28), upper = teeth.filter((p) => mean(p.points)[1] > 1.571), lower = teeth.filter((p) => !upper.includes(p)), pieces = [...cranium, ...jaw, ...teeth, ...spine]
if (parts.length !== 622 || upper.length !== 14 || lower.length !== 14 || jaw[0].triangles.length !== 1116 || pieces.some((p) => p.material)) throw Error('The source is not the file that this script knows')

// ---------- Ana's skin, with the openings of eyes, mouth and nose closed, as a coarse distance
const face = new Face(unpack(get('docs/studies/faces/face.bin')), unpack(get('docs/studies/faces/ana.bin')), { uneven: 0, age: (31 - 28) / 50, wide: 1.045, soft: 1 }), a = face.common.a, n = face.n, P = face.pos, id = (i) => (i < n ? i : a.dup[i - n])
heal(face); face.pose()
const outer = []; for (let t = 0; t < a.tri.length; t += 3) { const q = XYZ.map((k) => id(a.tri[t + k])); if (!q.some((i) => a.part[i])) outer.push(...q) }
const shut = Array.from(P.slice(0, 3 * n)), way = new Set(), go = new Map(); for (let t = 0; t < outer.length; t += 3) for (const k of XYZ) way.add(outer[t + k] * 65536 + outer[t + ((k + 1) % 3)])
for (const q of way) { const x = floor(q / 65536), y = q % 65536; if (!way.has(y * 65536 + x)) go.set(y, [...(go.get(y) ?? []), x]) }
for (const start of [...go.keys()]) {
  const loop = []; let v = start; while (go.get(v)?.length) { loop.push(v); v = go.get(v).pop() }
  if (loop.length < 3) continue
  const c = shut.length / 3; for (const k of XYZ) shut.push(loop.reduce((q, i) => q + shut[3 * i + k], 0) / loop.length); loop.forEach((v, i) => outer.push(v, loop[(i + 1) % loop.length], c))
}
const wide = bakeBricks([{ points: Float64Array.from(shut), triangles: outer }], { h: 0.003, band: 0.024 }), E = 0.003, depth = (p) => readBricks(wide, p)
const slope = (p) => XYZ.map((k) => (depth(p.map((v, r) => v + (r === k ? E : 0))) - depth(p.map((v, r) => v - (r === k ? E : 0)))) / (2 * E))

// ---------- first one map for all: move, turn (yaw, nod) and scale in three directions, so that the outside of the skull lies at the wanted depth
const C = [0.015, 1.66, 0], far = new Map()
for (const { points } of [...cranium, ...jaw]) for (let i = 0; i < points.length; i += 3) { const p = Array.from(points.subarray(i, i + 3)), v = p.map((x, k) => x - C[k]), l = hypot(...v), key = [round(Math.atan2(v[2], v[0]) * 6), round(Math.asin(v[1] / l) * 6)].join(); if (!far.has(key) || far.get(key)[1] < l) far.set(key, [p, l]) }
const marks = [...far.values()].map(([p]) => p).filter((p) => p[1] > 1.6 || p[0] > 0.02), want = (p) => (p[1] > 1.68 ? 0.006 : 0.009) // assumed depths, not measured: 6 mm at the vault, 9 mm at the face
const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < 3 * n; i++) if (P[3 * floor(i / 3) + 1] > 1.56) { lo[i % 3] = min(lo[i % 3], P[i]); hi[i % 3] = max(hi[i % 3], P[i]) }
let g = [(lo[0] + hi[0]) / 2 - 0.004, hi[1] - 0.107, (lo[2] + hi[2]) / 2, 0, 0, 1, 1, 1]
const map = (p, g) => { const x = (p[0] - C[0]) * g[5], y = (p[1] - C[1]) * g[6], z = p[2] * g[7], X = cos(g[4]) * x - sin(g[4]) * y, Y = sin(g[4]) * x + cos(g[4]) * y; return [g[0] + cos(g[3]) * X + sin(g[3]) * z, g[1] + Y, g[2] - sin(g[3]) * X + cos(g[3]) * z] }
const solve = (A, b) => { const m = A.map((r, i) => [...r, b[i]]), k = b.length; for (let i = 0; i < k; i++) { let p = i; for (let j = i + 1; j < k; j++) if (abs(m[j][i]) > abs(m[p][i])) p = j;[m[i], m[p]] = [m[p], m[i]]; for (let j = 0; j < k; j++) if (j !== i) { const f = m[j][i] / m[i][i]; for (let c = i; c <= k; c++) m[j][c] -= f * m[i][c] } } return m.map((r, i) => r[k] / r[i]) }
const miss = (g) => marks.map((p) => depth(map(p, g)) + want(p)), unit = [0.01, 0.01, 0.01, 0.1, 0.1, 0.1, 0.1, 0.1], rms = (r) => (1000 * Math.sqrt(r.reduce((s, v) => s + v * v, 0) / r.length)).toFixed(1), start = rms(miss(g))
for (let round = 0; round < 40; round++) {
  const r = miss(g), J = unit.map((s, k) => miss(g.map((v, i) => v + (i === k ? 0.05 * s : 0))).map((v, i) => (v - r[i]) / 0.05)), w = r.map((v) => 1 / (1 + (v / 0.006) ** 2))
  const d = solve(J.map((x, i) => J.map((y, j) => x.reduce((s, v, q) => s + w[q] * v * y[q], 0) + (i === j ? (i > 4 ? 2e-3 : 1e-4) : 0))), J.map((x) => -x.reduce((s, v, q) => s + w[q] * v * r[q], 0))); g = g.map((v, k) => v + 0.6 * d[k] * unit[k])
}
console.log('fit:', marks.length, 'places, distance to the wanted depth, rms mm: before', start, 'after', rms(miss(g)), '; move', g.slice(0, 3).map((v) => v.toFixed(3)).join(' '), 'turn deg', g.slice(3, 5).map((v) => (57.3 * v).toFixed(1)).join(' '), 'scale', g.slice(5).map((v) => v.toFixed(3)).join(' '))
for (const { points } of pieces) for (let i = 0; i < points.length; i += 3) points.set(map(Array.from(points.subarray(i, i + 3)), g), i)

// ---------- the lower face of the source is longer: bring its bite to Ana's own teeth and its chin above her chin. The back of the head keeps its place.
{
  const H = unpack(get('docs/studies/faces/ana.bin')).hard, own = { low: 9, front: -9, all: [] }, src = { low: 9, front: -9 }
  for (let i = 0; i < a.hardKind.length; i++) if (!(a.hardKind[i] & 1) && a.hardJaw[i] < 128) { const v = XYZ.map((k) => a.hard[3 * i + k] / 1000); own.all.push(H.map((m) => m[0] * v[0] + m[1] * v[1] + m[2] * v[2] + m[3])) }
  own.front = max(...own.all.map((p) => p[0])); own.low = min(...own.all.filter((p) => p[0] > own.front - 0.012).map((p) => p[1]))
  const up = upper.flatMap(({ points }) => Array.from({ length: points.length / 3 }, (_, i) => Array.from(points.subarray(3 * i, 3 * i + 3)))); src.front = max(...up.map((p) => p[0])); src.low = min(...up.filter((p) => p[0] > src.front - 0.012).map((p) => p[1]))
  const eye = face.eyes[0].at[1], mid = (face.eyes[0].at[2] + face.eyes[1].at[2]) / 2, j = jaw[0].points, chin = min(...j.filter((_, i) => i % 3 === 1)), at = own.front - 0.012; let y = own.low - 0.01; while (depth([at, y, mid]) < -0.008 && y > 1.4) y -= 0.0005
  console.log('bite of the source', (1000 * (src.low - own.low)).toFixed(1), 'mm above her own; front of the teeth', (1000 * (src.front - own.front)).toFixed(1), 'mm farther out; chin moved up mm', (1000 * (y - chin)).toFixed(1))
  const soft = (e, f, x) => { const t = max(0, min(1, (x - e) / (f - e))); return t * t * (3 - 2 * t) }, back = min(...j.filter((_, i) => i % 3 === 0))
  for (const { points } of [...cranium, ...jaw, ...teeth]) for (let i = 0; i < points.length; i += 3) {
    const h = points[i + 1]; if (h >= eye) continue
    const w = soft(back - 0.01, back + 0.05, points[i]), to = h > src.low ? eye + ((h - eye) * (own.low - eye)) / (src.low - eye) : own.low + ((h - src.low) * (y - own.low)) / (chin - src.low)
    points[i] += w * soft(eye, src.low, h) * (own.front - src.front) * (h > src.low ? 1 : 1 - 0.5 * soft(src.low, chin, h)); points[i + 1] += w * (to - h)
  }
}
// ---------- the sockets: each tooth of the source goes to the same tooth of Ana, and the bone round it goes with it
const own = (() => {
  const H = unpack(get('docs/studies/faces/ana.bin')).hard, m = a.hardKind.length, up = Array.from({ length: m }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, seen = new Map()
  for (let i = 0; i < m; i++) { const k = XYZ.map((q) => a.hard[3 * i + q]).join(); if (seen.has(k)) up[find(i)] = find(seen.get(k)); else seen.set(k, i) }
  for (let t = 0; t < a.hardTri.length; t += 3) for (const k of [1, 2]) up[find(a.hardTri[t])] = find(a.hardTri[t + k])
  const lots = new Map(); for (let i = 0; i < m; i++) if (!(a.hardKind[i] & 1)) { const v = XYZ.map((k) => a.hard[3 * i + k] / 1000), p = H.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2] + r[3]), r = find(i); lots.has(r) ? lots.get(r).p.push(...p) : lots.set(r, { jaw: a.hardJaw[i] > 128, p: [...p] }) }
  return [false, true].map((j) => [...lots.values()].filter((t) => t.jaw === j).map(({ p }) => { const c = mean(p), y = p.filter((_, i) => i % 3 === 1), lo = min(...y), hi = max(...y), root = mean(p.filter((_, i) => (j ? p[3 * floor(i / 3) + 1] < lo + 0.35 * (hi - lo) : p[3 * floor(i / 3) + 1] > hi - 0.35 * (hi - lo)))); return { c, lo, hi, root } }))
})()
const middle = (face.eyes[0].at[2] + face.eyes[1].at[2]) / 2, order = (list, at) => [-1, 1].map((s) => list.filter((t) => s * (at(t)[2] - middle) > 0).sort((x, y) => abs(at(x)[2] - middle) + at(y)[0] - abs(at(y)[2] - middle) - at(x)[0]))
for (const [list, mine, move] of [[upper, own[0], [...cranium, ...upper]], [lower, own[1], [...jaw, ...lower]]]) {
  const A = order(list, (p) => mean(p.points)), B = order(mine, (t) => t.c), pairs = A.flatMap((side, s) => side.map((p, i) => { const c = mean(p.points), y = p.points.filter((_, k) => k % 3 === 1), t = B[s][i]; return { at: c, by: [t.c[0] - c[0], (t.lo + t.hi - min(...y) - max(...y)) / 2, t.c[2] - c[2]] } }))
  console.log('teeth: source to Ana, mm', pairs.map((q) => q.by.map((v) => (1000 * v).toFixed(0)).join('/')).join(' '))
  for (const { points } of move) for (let i = 0; i < points.length; i += 3) { let w = 0; const m = [0, 0, 0]; for (const q of pairs) { const e = exp(-((points[i] - q.at[0]) ** 2 + (points[i + 1] - q.at[1]) ** 2 + (points[i + 2] - q.at[2]) ** 2) / (2 * 0.009 ** 2)); w += e; for (const k of XYZ) m[k] += e * q.by[k] } if (w > 1e-9) { const f = min(1, w / 0.6); for (const k of XYZ) points[i + k] += (f * m[k]) / w } }
}
// ---------- then a smooth push inward where the skin leaves less than 3.5 mm
// The skin over the bridge of the nose is thin.
const least = (p) => (abs(p[2] - middle) < 0.014 && p[0] > face.eyes[0].at[0] && p[1] > face.eyes[0].at[1] - 0.025 ? 0.0018 : 0.0035)
for (const [name, list] of [['cranium', cranium], ['jaw', jaw], ['teeth', teeth], ['neck', spine]]) {
  const all = list.flatMap(({ points }) => Array.from({ length: points.length / 3 }, (_, i) => [points, 3 * i])), place = ([q, i]) => [q[i], q[i + 1], q[i + 2]], first = all.map(place)
  const near = () => { const d = all.map((x) => depth(place(x))); return ((100 * d.filter((v) => v > -0.003).length) / d.length).toFixed(1) + ' % (worst ' + (1000 * max(...d)).toFixed(1) + ' mm)' }, before = near()
  for (let r = 0; r < 24 && name !== 'neck'; r++) {
    const push = []; for (const x of all) { const p = place(x), d = depth(p); if (d <= -least(p)) continue; const s = slope(p), l = hypot(...s); if (l > 0.05) push.push([...p, ...s.map((v) => (-v / l) * (d + least(p)))]) }
    if (!push.length) break
    const reach = r < 8 ? 0.024 : r < 16 ? 0.014 : 0.007, some = push.filter((_, i) => i % Math.ceil(push.length / 500) === 0)
    for (const [q, i] of all) { let w = 0; const m = [0, 0, 0]; for (const v of some) { const e = exp(-((q[i] - v[0]) ** 2 + (q[i + 1] - v[1]) ** 2 + (q[i + 2] - v[2]) ** 2) / (2 * reach * reach)); w += e; for (const k of XYZ) m[k] += e * v[3 + k] } if (w > 1e-6) for (const k of XYZ) q[i + k] += m[k] / max(w, 1) }
  }
  const moved = all.map((x, j) => hypot(...place(x).map((v, k) => v - first[j][k]))); console.log(name, 'nearer than 3 mm to the skin: before', before, 'after', near(), '; pushed mm mean', (1000 * moved.reduce((s, v) => s + v, 0) / moved.length).toFixed(1), 'greatest', (1000 * max(...moved)).toFixed(1))
}

// The nose bones of the source end in a sharp point near the skin: shorter by a quarter, and the end goes back.
for (const { points } of nose) { const y = points.filter((_, i) => i % 3 === 1), top = max(...y), low = min(...y); for (let i = 0; i < points.length; i += 3) { const t = (top - points[i + 1]) / (top - low); points[i + 1] += 0.0075 * t * t; points[i] -= 0.0055 * t * t } }
// ---------- the fields. The vault is a smooth shell, 6 mm thick (assumed): the triangles of the source are 8 mm wide there. Bone closes round the roots of her own teeth.
const soft01 = (e, f, x) => { const t = max(0, min(1, (x - e) / (f - e))); return t * t * (3 - 2 * t) }, eyeAt = face.eyes[0].at
const vault = (p) => { const side = soft01(0.03, 0.045, abs(p[2] - middle)) * soft01(eyeAt[0] - 0.03, eyeAt[0] - 0.045, p[0]), from = eyeAt[1] + 0.018 - 0.008 * side; return max(soft01(from, from + 0.016, p[1]), soft01(eyeAt[0] - 0.105, eyeAt[0] - 0.125, p[0]) * soft01(eyeAt[1] - 0.035, eyeAt[1] - 0.015, p[1])) }
const sockets = (list, down) => {
  const pins = list.map((t) => { const y = down ? t.hi - 0.0105 : t.lo + 0.0105, end = down ? t.lo - 0.001 : t.hi + 0.001; return [[t.c[0] - 0.0015, y, t.c[2]], [t.root[0] - 0.002, end, t.root[2]]] })
  return (p, d) => { for (const [A, B] of pins) { const u = XYZ.map((k) => B[k] - A[k]), v = XYZ.map((k) => p[k] - A[k]), l = u[0] * u[0] + u[1] * u[1] + u[2] * u[2], t = max(0, min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / l)), e = hypot(v[0] - t * u[0], v[1] - t * u[1], v[2] - t * u[2]) - 0.0047 + 0.001 * t, q = max(0, 0.004 - abs(e - d)); d = min(d, e) - (q * q) / 0.016 } return d }
}
// The arch of the cheek: the two parts of the source meet in a point. A bar 5 mm thick joins them.
const end = (p, many, s) => { const q = Array.from({ length: p.points.length / 3 }, (_, i) => Array.from(p.points.subarray(3 * i, 3 * i + 3))).filter((v) => v[1] < eyeAt[1] - 0.006 && v[1] > eyeAt[1] - 0.04 && abs(v[2] - middle) > 0.05).sort((x, y) => s * (y[0] - x[0])); return mean(q.slice(0, many).flat()) }
const bars = cheek.map((p, i) => { const A = end(p, 6, -1), tip = end(pick(505, 612)[i], 6, 1), P = pick(505, 612)[i].points, near = Array.from({ length: P.length / 3 }, (_, k) => Array.from(P.subarray(3 * k, 3 * k + 3))).filter((v) => v[0] < tip[0] - 0.008 && v[0] > tip[0] - 0.022 && abs(v[1] - tip[1]) < 0.009 && abs(v[2] - middle) > abs(tip[2] - middle) - 0.004), B = near.length ? mean(near.flat()) : tip; console.log('arch: cheek', A.map((v) => v.toFixed(3)).join(' '), 'temple', B.map((v) => v.toFixed(3)).join(' '), 'eye', eyeAt.map((v) => v.toFixed(3)).join(' ')); return [A, B] })
const arch = (p, d) => { for (const [A, B] of bars) { const u = XYZ.map((k) => B[k] - A[k]), l = u[0] ** 2 + u[1] ** 2 + u[2] ** 2 || 1e-9, v = XYZ.map((k) => p[k] - A[k]), t = max(0, min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / l)), e = hypot(...XYZ.map((k) => v[k] - t * u[k])) - 0.0025, q = max(0, 0.005 - abs(e - d)); d = min(d, e) - (q * q) / 0.02 } return d }
const upperSockets = sockets(own[0], false)
const HEAD = 16, bodies = [['cranium', cranium, { join: 0.004, soft: 0.0015, dome: { centre: [eyeAt[0] - 0.075, eyeAt[1] + 0.025, middle], thick: 0.006, weight: vault, spread: 0.1 }, add: (p, d) => arch(p, upperSockets(p, d)), seams: true }], ['mandible', jaw, { soft: 0.0014, add: sockets(own[1], true) }], ...spine.map((p, i) => ['neck ' + (i + 1), [p], { soft: 0.001 }])].map(([name, list, o]) => { const b = boneField(list, o); console.log(name, list.length, 'parts,', b.kept.length, 'bricks, volume cm3', b.report.volume, 'step outward mm', b.report.out.join(' ')); return [name, b] })
for (const [name, b] of bodies) { // the depth of the finished bone under the skin
  let worst = -9, at = null, near = 0, count = 0; b.map.forEach((id, i) => { if (id < 2) return; const c = [i % b.size[0], floor(i / b.size[0]) % b.size[1], floor(i / b.size[0] / b.size[1])]; b.kept[id - 2].forEach((v, j) => { if (v > 0 || v < -50) return; const p = [j % 9, floor(j / 9) % 9, floor(j / 81)].map((x, k) => b.lo[k] + (8 * c[k] + x) * b.h), d = depth(p); count++; if (d > -0.002) near++; if (d > worst) { worst = d; at = p } }) })
  console.log(name, 'nearest to the skin', (-1000 * worst).toFixed(1), 'mm at', at.map((v) => v.toFixed(3)).join(' '), '; nearer than 2 mm', ((100 * near) / count).toFixed(2), '%')
}
bodies.push(['seams', bodies[0][1].seams])

// ---------- file. neck: the middle of each neck bone from above, for the rule of their movement in src/engine/ana/head-field.js
const arrays = {}, blob = []; let size = 0; const put = (k, v) => { const b = Buffer.from(v.buffer, v.byteOffset, v.byteLength); arrays[k] = [size, v.length, v.constructor.name]; blob.push(b, Buffer.alloc((8 - (b.length % 8)) % 8)); size += b.length + ((8 - (b.length % 8)) % 8) }
bodies.forEach(([, b], i) => { put('map' + i, b.map); const v = new Int8Array(b.kept.length * 729); b.kept.forEach((k, j) => v.set(k, 729 * j)); put('bricks' + i, v) })
const neck = spine.map(({ points }) => XYZ.map((k) => points.filter((_, i) => i % 3 === k).reduce((s, v) => s + v, 0) / (points.length / 3)))
const head = Buffer.from(JSON.stringify({ neck, bodies: bodies.map(([name, b]) => ({ name, matrix: HEAD, lo: b.lo, h: b.h, band: b.band, size: b.size, count: b.kept.length })), arrays })), pad = Buffer.alloc((8 - (head.length % 8)) % 8, 32), begin = Buffer.alloc(8); begin.write('LGS1', 0, 'latin1'); begin.writeUInt32LE(head.length + pad.length, 4)
const out = gzipSync(Buffer.concat([begin, head, pad, ...blob]), { level: 9 }); writeFileSync(new URL('public/characters/ana-head-bones.bin', root), out); console.log('file', out.length, 'bytes, open', size)
