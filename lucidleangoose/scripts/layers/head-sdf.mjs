// Rest pose of Ana's head and neck as signed distance bricks, and the cage that carries the skin: writes public/characters/ana-head-sdf.bin.
//   node scripts/layers/head-sdf.mjs [triangles of the cage]      (python3 with pymeshlab for the cage; about one minute)
// Skin: the surface of docs/studies/faces/face.js at rest. Bones: public/characters/ana-layers.bin (BodyParts3D, CC BY-SA 2.1 JP; see the licence file there).
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
registerHooks({ resolve: (s, c, next) => next(s.split('?')[0], c), load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') ? 'module' : c.format }) })
const root = new URL('../../', import.meta.url), get = (f) => { const b = readFileSync(new URL(f, root)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const { Face, unpack } = await import(new URL('docs/studies/faces/face.js', root)), { bakeBricks, readBricks } = await import(new URL('src/engine/brick-sdf.js', root)), { readLayers } = await import(new URL('src/engine/characters/body-layers.js', root))
const { boneIndex } = await import(new URL('src/engine/characters/layer-rig.js', root))
// The options are those of docs/studies/faces/head.js for Ana.
const face = new Face(unpack(get('docs/studies/faces/face.bin')), unpack(get('docs/studies/faces/ana.bin')), { uneven: 0, age: (31 - 28) / 50, wide: 1.045, soft: 1 }), a = face.common.a, n = face.n, P = face.pos, id = (i) => (i < n ? i : a.dup[i - n]), at = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]
const { heal } = await import(new URL('docs/studies/faces/hair.js', root))
heal(face); face.pose() // the hair code smooths the skin under the hair before it plants the strands
const corners = Array.from(a.tri), tri = corners.map(id)
// ---------- skin
const next = new Set(); for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) next.add(tri[t + k] * 65536 + tri[t + ((k + 1) % 3)])
const rim = [...next].filter((q) => !next.has((q % 65536) * 65536 + Math.floor(q / 65536))), mid = [0, 1, 2].map((k) => rim.reduce((s, q) => s + P[3 * (q % 65536) + k], 0) / rim.length)
const skin = bakeBricks([{ points: Float64Array.from([...P.slice(0, 3 * n), ...mid]), triangles: [...tri, ...rim.flatMap((q) => [q % 65536, Math.floor(q / 65536), n])] }])
// Room for the shell at each point: how far the surface is alone, along the normal, outward and inward.
const N = face.nor, room = [new Float32Array(n), new Float32Array(n)], OUT = 0.0025, IN = 0.0025
for (let i = 0; i < n; i++) for (const s of [0, 1]) { const w = s ? -1 : 1, p = at(i); let r = 0; for (let k = 1; k <= 8; k++) { const d = k * 0.0005, v = w * readBricks(skin, p.map((x, q) => x + w * d * N[3 * i + q])); if (v < 0.75 * d - 0.00012) break; r = d } room[s][i] = r }
const narrow = (i) => room[0][i] < 0.003 || room[1][i] < 0.003 || face.hold[i] || a.part[i]
// ---------- cage
const dir = mkdtempSync(tmpdir() + '/cage-'); writeFileSync(dir + '/in.json', JSON.stringify({ points: Array.from(P.slice(0, 3 * n)), triangles: tri, fixed: Array.from({ length: n }, (_, i) => +!!narrow(i)) }))
process.stdout.write(execFileSync('python3', [new URL('shell.py', import.meta.url).pathname, dir + '/in.json', dir + '/out.json', process.argv[2] ?? '18000'], { stdio: ['ignore', 'pipe', 'ignore'] }))
const cage = JSON.parse(readFileSync(dir + '/out.json'))
// Texture seams: a point has one or more places in the picture; a cage triangle takes the places that lie together.
const uv = (i) => [a.uv[2 * i], a.uv[2 * i + 1]], twins = new Map(); for (let i = n; i < face.all; i++) twins.set(id(i), [...(twins.get(id(i)) ?? []), i])
const cageCorner = []; for (let t = 0; t < cage.length; t += 3) { const pick = [0, 1, 2].map((k) => [cage[t + k], ...(twins.get(cage[t + k]) ?? [])]); let best = null, low = Infinity; for (const x of pick[0]) for (const y of pick[1]) for (const z of pick[2]) { const s = [[x, y], [y, z], [z, x]].reduce((q, [u, v]) => q + Math.hypot(uv(u)[0] - uv(v)[0], uv(u)[1] - uv(v)[1]), 0); if (s < low) { low = s; best = [x, y, z] } } cageCorner.push(...best) }
// How far the true surface goes from the cage: the shell must contain it.
const off = [new Float32Array(n), new Float32Array(n)]; let far = 0
for (let t = 0; t < cage.length; t += 3) { const q = [0, 1, 2].map((k) => at(cage[t + k])); for (const w of [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]]) { const v = readBricks(skin, [0, 1, 2].map((k) => w[0] * q[0][k] + w[1] * q[1][k] + w[2] * q[2][k])); far = Math.max(far, Math.abs(v)); for (let k = 0; k < 3; k++) { const s = v < 0 ? 0 : 1; off[s][cage[t + k]] = Math.max(off[s][cage[t + k]], Math.abs(v)) } } }
const thick = [0, 1].map((s) => Float32Array.from(off[s], (v, i) => Math.min([OUT, IN][s], Math.max(0.00004, Math.min(0.45 * room[s][i], 1.6 * v + 0.0003)))))
// Share of the cage where the true surface is not inside the prism (places in the middle of the triangles).
{ let bad = 0, all = 0; const list = []; for (let t = 0; t < cage.length; t += 3) for (const w of [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) { const v = readBricks(skin, [0, 1, 2].map((k) => w.reduce((s, x, q) => s + x * P[3 * cage[t + q] + k], 0))), s = v < 0 ? 0 : 1; all++; list.push(Math.abs(v)); if (Math.abs(v) > w.reduce((q, x, r) => q + x * thick[s][cage[t + r]], 0)) bad++ } list.sort((x, y) => x - y); console.log('cage: surface outside its prism at', ((100 * bad) / all).toFixed(2), '% of the places; distance mm median', (1000 * list[all >> 1]).toFixed(3), '99 %', (1000 * list[Math.floor(0.99 * all)]).toFixed(2)) }
// ---------- bones: each piece that moves by itself
const file = readLayers(get('public/characters/ana-layers.bin')), pieces = []
const flat = (p, left) => { const [v0, vn] = p.v, [t0, tn] = p.t, f = left ? -1 : 1, q = file.arrays['part.p'], ix = file.arrays['part.i'], points = Float64Array.from({ length: 3 * vn }, (_, i) => q[3 * v0 + i] * 1e-4 * (i % 3 === 2 ? f : 1)), triangles = []; for (let t = t0; t < t0 + tn; t += 3) { const c = [0, 1, 2].map((k) => ix[t + k] - v0); triangles.push(...(left ? [c[0], c[2], c[1]] : c)) } return { points, triangles } }
const both = (list) => list.flatMap((p) => (p.n.includes('@') ? [0, 1] : [0]).map((left) => flat(p, left))), skull = file.parts.filter((p) => p.l === 'head' && p.k === 0)
pieces.push(['cranium', boneIndex('head'), both(skull.filter((p) => p.n !== 'mandible'))], ['mandible', boneIndex('head'), both(skull.filter((p) => p.n === 'mandible'))])
for (let v = 18; v <= 24; v++) pieces.push(['v:' + v, boneIndex('v:' + v), both(file.parts.filter((p) => p.l === 'v:' + v && p.k === 0))])
const bodies = [['skin', -1, skin], ...pieces.map(([name, matrix, list]) => [name, matrix, bakeBricks(list, { band: 0.003 })])]
// ---------- checks
let sum = 0, most = 0, over = 0; for (let i = 0; i < n; i++) { const v = Math.abs(readBricks(skin, at(i))); sum += v; most = Math.max(most, v); over += v > 0.0005 }
console.log('skin: distance at the', n, 'points of the mesh, mm: mean', (1000 * sum / n).toFixed(3), 'greatest', (1000 * most).toFixed(2), 'over 0.5 mm:', over, '; cage', cage.length / 3, 'triangles,', 9 * 0 + cage.length, 'tetrahedra, greatest distance to the surface', (1000 * far).toFixed(2), 'mm')
// The mouth of the face mesh is a wide bag, so bone next to it reads as outside. Only a point with no skin farther out counts.
for (const [name, , list] of pieces) {
  let bag = 0, out = 0, all = 0, worst = 0
  for (const { points } of list) for (let i = 0; i < points.length; i += 3) {
    const p = [points[i], points[i + 1], points[i + 2]]; all++
    if (readBricks(skin, p) <= 0) continue
    const l = Math.hypot(p[0], p[2]) || 1; let covered = false; for (let d = 0.002; d < 0.15 && !covered; d += 0.002) covered = readBricks(skin, [p[0] + (d * p[0]) / l, p[1], p[2] + (d * p[2]) / l]) < 0
    if (covered) bag++; else { out++; worst = Math.max(worst, readBricks(skin, p)) }
  }
  console.log(name, 'points outside the head', ((100 * out) / all).toFixed(1), '%, worst (limit 4)', (1000 * worst).toFixed(1), 'mm; in the bag of the mouth', ((100 * bag) / all).toFixed(1), '%')
}
// ---------- file
const arrays = {}, blob = []; let size = 0; const put = (k, v) => { const b = Buffer.from(v.buffer, v.byteOffset, v.byteLength); arrays[k] = [size, v.length, v.constructor.name]; blob.push(b, Buffer.alloc((8 - (b.length % 8)) % 8)); size += b.length + ((8 - (b.length % 8)) % 8) }
bodies.forEach(([, , b], i) => { put('map' + i, b.map); const v = new Int8Array(b.kept.length * 729); b.kept.forEach((k, j) => v.set(k, 729 * j)); put('bricks' + i, v) })
put('cage', Uint16Array.from(cageCorner)); put('out', Float32Array.from(cageCorner, (i) => thick[0][id(i)])); put('in', Float32Array.from(cageCorner, (i) => thick[1][id(i)])); put('rest', P.slice(0, 3 * n)); put('base', face.rest.slice(0, 3 * n)); put('normal', N.slice(0, 3 * n))
const head = Buffer.from(JSON.stringify({ rest: file.rest, bodies: bodies.map(([name, matrix, b]) => ({ name, matrix, lo: b.lo, h: b.h, band: b.band, size: b.size, count: b.kept.length })), arrays }).padEnd(1)), pad = Buffer.alloc((8 - (head.length % 8)) % 8, 32), start = Buffer.alloc(8); start.write('LGS1', 0, 'latin1'); start.writeUInt32LE(head.length + pad.length, 4)
const out = gzipSync(Buffer.concat([start, head, pad, ...blob]), { level: 9 }); writeFileSync(new URL('public/characters/ana-head-sdf.bin', root), out); console.log('bricks', bodies.map(([k, , b]) => k + ' ' + b.kept.length).join(', '), '; file', out.length, 'bytes, open', size)
