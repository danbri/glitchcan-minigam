// Skull, jaw, teeth and neck bones of Ana as distance bricks: writes public/characters/ana-head-bones.bin (format: docs/people-body/body-sdf.md).
//   node scripts/layers/head-bones.mjs      (about two minutes)
// Only sources: docs/studies/picture-house/heath-body.bin (BodyParts3D 4.0, record docs/people-body/heath.md) and the skin of Ana's own head.
// The source file has no names: the pieces are told by place and shape. Licence note: public/characters/ana-head-bones-LICENCE.txt.
import { readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { gzipSync } from 'node:zlib'
registerHooks({ resolve: (s, c, next) => next(s.split('?')[0], c), load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') ? 'module' : c.format }) })
const root = new URL('../../', import.meta.url), get = (f) => { const b = readFileSync(new URL(f, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const { Face, unpack } = await import(new URL('docs/studies/faces/face.js', root)), { heal } = await import(new URL('docs/studies/faces/hair.js', root)), { bakeBricks, readBricks } = await import(new URL('src/engine/brick-sdf.js', root))
const { cos, sin, hypot, max, min, exp, round, floor, abs } = Math, XYZ = [0, 1, 2]
const cross = (e, f) => [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]

// ---------- the pieces of bone in the source: points in m, x forward, y up, z to her right
const file = new DataView(get('docs/studies/picture-house/heath-body.bin')), vn = file.getUint32(4, true), ixn = file.getUint32(8, true)
const link = new Map(), spot = new Int32Array(vn), spots = [], up = [], find = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }
for (let i = 0; i < vn; i++) {
  const p = [0, 2, 4].map((k) => file.getInt16(16 + 12 * i + k, true)), key = p.join()
  if (!link.has(key)) { link.set(key, spots.length); up.push(spots.length); spots.push(p.map((v) => v * 1e-4)) }
  spot[i] = link.get(key)
}
const bone = [], nth = new Map()
for (let t = 0; t < ixn; t += 3) {
  const c = XYZ.map((k) => file.getUint32(16 + 12 * vn + 4 * (t + k), true)), q = c.map((i) => spot[i])
  if (((file.getInt16(16 + 12 * c[0] + 6, true) & 63) >> 2) !== 0 || q[0] === q[1] || q[1] === q[2] || q[0] === q[2]) continue
  nth.set(q, t); bone.push(q); up[find(q[0])] = find(q[1]); up[find(q[1])] = find(q[2])
}
const lots = new Map(); for (const q of bone) { const k = find(q[0]); lots.has(k) ? lots.get(k).push(q) : lots.set(k, [q]) }
// The triangles of one bone follow each other in the file. A small fragment goes to the large piece whose place in the file holds it.
const large = [...lots.values()].filter((l) => l.length >= 20).map((l) => ({ own: l, l: [...l], from: min(...l.map((q) => nth.get(q))), to: max(...l.map((q) => nth.get(q))) })); let back = 0, lost = 0
for (const l of lots.values()) if (l.length < 20) { const t = nth.get(l[0]), home = large.filter((x) => x.from - 30 <= t && t <= x.to + 30).map((x) => [x, min(...x.own.flat().map((i) => hypot(...spots[l[0][0]].map((v, k) => v - spots[i][k]))))]).sort((x, y) => x[1] - y[1])[0]?.[0]; if (home) { home.l.push(...l); back += l.length } else lost += l.length }
console.log('triangles of small fragments given back', back, 'without a home', lost)
let turned = 0
const pieces = large.map(({ l, own }) => {
  const ids = new Map(), points = [], triangles = l.flatMap((q) => q.map((i) => { if (!ids.has(i)) { ids.set(i, points.length / 3); points.push(...spots[i]) } return ids.get(i) })), lo = [9, 9, 9], hi = [-9, -9, -9]
  own.flat().forEach((i) => spots[i].forEach((v, k) => { lo[k] = min(lo[k], v); hi[k] = max(hi[k], v) }))
  // Some pieces of the source are inside out: their volume is negative.
  let volume = 0; const c = lo.map((v, k) => (v + hi[k]) / 2), at = (i) => XYZ.map((k) => points[3 * i + k] - c[k]); for (let t = 0; t < triangles.length; t += 3) { const x = cross(at(triangles[t + 1]), at(triangles[t + 2])), o = at(triangles[t]); volume += o[0] * x[0] + o[1] * x[1] + o[2] * x[2] }
  if (volume < 0) { turned++; for (let t = 0; t < triangles.length; t += 3) [triangles[t + 1], triangles[t + 2]] = [triangles[t + 2], triangles[t + 1]] }
  return { points: Float64Array.from(points), triangles, mid: lo.map((v, k) => (v + hi[k]) / 2), size: lo.map((v, k) => hi[k] - v) }
})
console.log('pieces that were inside out:', turned, 'of', pieces.length)
const jaw = pieces.filter((p) => p.mid[1] > 1.55 && p.mid[1] < 1.6 && p.size[2] > 0.1 && p.size[1] > 0.07)
const tooth = (p) => p.mid[1] > 1.55 && p.mid[1] < 1.592 && p.mid[0] > 0.06 && max(...p.size) < 0.036, teeth = pieces.filter(tooth), upper = teeth.filter((p) => p.mid[1] > 1.572), lower = teeth.filter((p) => p.mid[1] <= 1.572)
const spine = pieces.filter((p) => p.mid[1] > 1.48 && p.mid[1] < 1.6 && p.mid[0] < 0.02 && p.size[0] > 0.045 && p.size[2] > 0.05 && p.size[2] < 0.1).sort((a, b) => b.mid[1] - a.mid[1])
const cranium = pieces.filter((p) => p.mid[1] > 1.588 && !tooth(p) && !jaw.includes(p) && !spine.includes(p))
console.log('pieces: cranium', cranium.length, 'jaw', jaw.length, 'teeth above and below', upper.length, lower.length, 'neck bones', spine.length, spine.map((p) => (1000 * p.mid[1]).toFixed(0)).join(' '))
if (jaw.length !== 1 || spine.length !== 7) throw Error('The pieces are not the ones that this script knows')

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
// ---------- then a smooth push inward where the skin leaves less than 3.5 mm
const LEAST = 0.0035
for (const [name, list] of [['cranium', cranium], ['jaw', jaw], ['teeth', teeth], ['neck', spine]]) {
  const all = list.flatMap(({ points }) => Array.from({ length: points.length / 3 }, (_, i) => [points, 3 * i])), place = ([q, i]) => [q[i], q[i + 1], q[i + 2]], first = all.map(place)
  const near = () => { const d = all.map((x) => depth(place(x))); return ((100 * d.filter((v) => v > -0.003).length) / d.length).toFixed(1) + ' % (worst ' + (1000 * max(...d)).toFixed(1) + ' mm)' }, before = near()
  for (let r = 0; r < 24 && name !== 'neck'; r++) {
    const push = []; for (const x of all) { const p = place(x), d = depth(p); if (d <= -LEAST) continue; const s = slope(p), l = hypot(...s); if (l > 0.05) push.push([...p, ...s.map((v) => (-v / l) * (d + LEAST))]) }
    if (!push.length) break
    const reach = r < 12 ? 0.016 : 0.007, some = push.filter((_, i) => i % Math.ceil(push.length / 500) === 0)
    for (const [q, i] of all) { let w = 0; const m = [0, 0, 0]; for (const v of some) { const e = exp(-((q[i] - v[0]) ** 2 + (q[i + 1] - v[1]) ** 2 + (q[i + 2] - v[2]) ** 2) / (2 * reach * reach)); w += e; for (const k of XYZ) m[k] += e * v[3 + k] } if (w > 1e-6) for (const k of XYZ) q[i + k] += m[k] / max(w, 1) }
  }
  const moved = all.map((x, j) => hypot(...place(x).map((v, k) => v - first[j][k]))); console.log(name, 'nearer than 3 mm to the skin: before', before, 'after', near(), '; pushed mm mean', (1000 * moved.reduce((s, v) => s + v, 0) / moved.length).toFixed(1), 'greatest', (1000 * max(...moved)).toFixed(1))
}

// ---------- the source file lost some small triangles: close each hole with a fan
let holes = 0
for (const p of [...cranium, ...jaw, ...teeth, ...spine]) {
  const q = p.triangles, count = new Set(), next = new Map(), points = Array.from(p.points); for (let t = 0; t < q.length; t += 3) for (const k of XYZ) count.add(q[t + k] * 65536 + q[t + ((k + 1) % 3)])
  for (const e of count) { const x = floor(e / 65536), y = e % 65536; if (!count.has(y * 65536 + x)) next.set(y, [...(next.get(y) ?? []), x]) }
  for (const first of [...next.keys()]) { const loop = []; let v = first; while (next.get(v)?.length) { loop.push(v); v = next.get(v).pop() } if (loop.length < 3) continue; holes++; const c = points.length / 3; for (const k of XYZ) points.push(loop.reduce((s, i) => s + points[3 * i + k], 0) / loop.length); loop.forEach((v, i) => q.push(v, loop[(i + 1) % loop.length], c)) }
  p.points = Float64Array.from(points)
}
console.log('holes closed:', holes)

// The teeth of the source are not used: Ana has her own (docs/studies/faces/face.bin), which belong to the layer of the mouth.
// ---------- the source is coarse: round the triangles (Phong tessellation, Boubekeur and Alexa 2008), then bake
function rounded({ points, triangles }, N = 3) {
  const nor = new Float64Array(points.length), p = (i) => points.subarray(3 * i, 3 * i + 3)
  for (let t = 0; t < triangles.length; t += 3) for (const k of XYZ) {
    const [A, B, D] = [0, 1, 2].map((r) => p(triangles[t + ((k + r) % 3)])), e = XYZ.map((r) => B[r] - A[r]), f = XYZ.map((r) => D[r] - A[r]), c = cross(e, f), l = hypot(...c) || 1, w = Math.acos(max(-1, min(1, (e[0] * f[0] + e[1] * f[1] + e[2] * f[2]) / (hypot(...e) * hypot(...f) || 1))))
    for (const r of XYZ) nor[3 * triangles[t + k] + r] += (w * c[r]) / l
  }
  for (let i = 0; i < nor.length; i += 3) { const l = hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; for (const k of XYZ) nor[i + k] /= l }
  const out = [], tris = [], ids = new Map(), add = (v) => { const key = v.map((x) => round(x * 1e7)).join(); if (!ids.has(key)) { ids.set(key, out.length / 3); out.push(...v) } return ids.get(key) }, tri = (x, y, z) => { if (x !== y && y !== z && x !== z) tris.push(x, y, z) }
  for (let t = 0; t < triangles.length; t += 3) {
    const q = triangles.slice(t, t + 3), row = []
    for (let i = 0; i <= N; i++) { row.push([]); for (let j = 0; j <= N - i; j++) {
      const w = [(N - i - j) / N, i / N, j / N], x = XYZ.map((k) => q.reduce((s, v, r) => s + w[r] * points[3 * v + k], 0)), y = [0, 0, 0]
      q.forEach((v, r) => { const h = XYZ.reduce((s, k) => s + nor[3 * v + k] * (x[k] - points[3 * v + k]), 0); for (const k of XYZ) y[k] += w[r] * (x[k] - h * nor[3 * v + k]) })
      row[i].push(add(x.map((v, k) => 0.4 * v + 0.6 * y[k])))
    } }
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { tri(row[i][j], row[i + 1][j], row[i][j + 1]); if (j < N - i - 1) tri(row[i + 1][j], row[i + 1][j + 1], row[i][j + 1]) }
  }
  return { points: Float64Array.from(out), triangles: tris }
}
const HEAD = 16, bodies = [['cranium', cranium], ['mandible', jaw], ...spine.map((p, i) => ['neck ' + (i + 1), [p]])].map(([name, list]) => { const b = bakeBricks(list.map((p) => rounded(p)), { band: 0.003, gaps: true }); console.log(name, list.length, 'pieces,', b.kept.length, 'bricks'); return [name, b] })

// ---------- file. neck: the middle of each neck bone from above, for the rule of their movement in src/engine/ana/head-field.js
const arrays = {}, blob = []; let size = 0; const put = (k, v) => { const b = Buffer.from(v.buffer, v.byteOffset, v.byteLength); arrays[k] = [size, v.length, v.constructor.name]; blob.push(b, Buffer.alloc((8 - (b.length % 8)) % 8)); size += b.length + ((8 - (b.length % 8)) % 8) }
bodies.forEach(([, b], i) => { put('map' + i, b.map); const v = new Int8Array(b.kept.length * 729); b.kept.forEach((k, j) => v.set(k, 729 * j)); put('bricks' + i, v) })
const neck = spine.map(({ points }) => XYZ.map((k) => points.filter((_, i) => i % 3 === k).reduce((s, v) => s + v, 0) / (points.length / 3)))
const head = Buffer.from(JSON.stringify({ neck, bodies: bodies.map(([name, b]) => ({ name, matrix: HEAD, lo: b.lo, h: b.h, band: b.band, size: b.size, count: b.kept.length })), arrays })), pad = Buffer.alloc((8 - (head.length % 8)) % 8, 32), begin = Buffer.alloc(8); begin.write('LGS1', 0, 'latin1'); begin.writeUInt32LE(head.length + pad.length, 4)
const out = gzipSync(Buffer.concat([begin, head, pad, ...blob]), { level: 9 }); writeFileSync(new URL('public/characters/ana-head-bones.bin', root), out); console.log('file', out.length, 'bytes, open', size)
