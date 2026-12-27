// The orchard outfit: its file, the wardrobe and the rules that the shaders and the drape share. The pictures: scripts/clothes-sheet.mjs with WEAR=orchard. Record: docs/people-body/garments.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { dressed, root } from '../scripts/garments/figure-node.mjs'

const load = (p) => import(new URL(p, root)), at = (p) => new URL('public/characters/' + p, root)
const { ARMS, MARGIN, PRESS, TUCK, collarIn, drives, limbs, ofArm, oneLayer, open, outward, overBoot, pack, pressed, pulled, shapes, tailAt, tucked, vertices } = await load('src/engine/ana/outfit.js'), { pictureWGSL, placeOf, plan } = await load('src/engine/ana/outfit-picture.js'), { PART, patternWGSL, weaveWGSL } = await load('src/engine/ana/outfit-wgsl.js'), { PLAIN, SETS, WARDROBE, wearText, wearing } = await load('src/engine/ana/wardrobe.js'), { bodyWGSL, castLayersWGSL, castWGSL } = await load('src/engine/ana/skin.js')
const u = gunzipSync(readFileSync(at('ana-orchard.bin'))), a = open(u.buffer.slice(u.byteOffset, u.byteOffset + u.length))

test('the files of all clothes together are at most 1.3 times those of the present clothes', () => {
  const size = (p) => statSync(at(p)).size, before = size('ana-clothes-mesh.bin') + size('ana-clothes-fit.bin'); assert.ok((before + size('ana-orchard.bin')) / before <= 1.3)
})
test('the file: whole triangles, weights, known parts, soles on the floor', () => {
  assert.ok(a.n < 65536 && a.index.length % 3 === 0 && a.index.every((i) => i < a.n)); const known = new Set(Object.values(PART))
  for (let i = 0; i < a.n; i++) { let s = 0; for (let k = 6 * i; k < 6 * i + 6; k++) s += a.wt[k]; assert.ok(Math.abs(s - 1) < 0.02); assert.ok(known.has(a.part[i])) }
  let low = 1; for (let i = 0; i < a.n; i++) low = Math.min(low, a.pos[3 * i + 1]); assert.ok(low > -0.003 && low < 0.003, 'lowest point ' + low)
  assert.equal(a.groups.reduce((s, g) => s + g[3], 0), a.index.length)
})
test('what the loose shirt hides is far above its edge, also when her arms pull it up', () => {
  const most = 0.05; assert.ok(MARGIN > most); let seen = 0
  for (const [g, under, start, count] of a.groups) if (under) { assert.equal(g, 1); for (let j = start; j < start + count; j++) { const i = 3 * a.index[j]; seen++; assert.ok(a.pos[i + 1] > tailAt(a.tail, a.pos[i], a.pos[i + 2]) + MARGIN - 1e-4) } } assert.ok(seen > 1000)
})
test('each garment is in two halves, front and back; the shadow has one layer without buttons and turned edges', () => {
  const side = (j) => a.pos[3 * a.index[j]] + a.pos[3 * a.index[j + 1]] + a.pos[3 * a.index[j + 2]] > 0
  for (const [, , start, count, front] of a.groups) { assert.ok(front % 3 === 0 && front > 0 && front < count); for (let j = start; j < start + count; j += 3) assert.equal(side(j), j < start + front) }
  const d = oneLayer(a), key = (l, j) => l[j] + ' ' + l[j + 1] + ' ' + l[j + 2], all = new Set(), room = (i, j, k) => Math.hypot(...[0, 1, 2].map((c) => { const p = (c + 1) % 3, q = (c + 2) % 3, v = (n, x) => a.pos[3 * n + x] - a.pos[3 * i + x]; return v(j, p) * v(k, q) - v(j, q) * v(k, p) })) / 2
  for (let j = 0; j < a.index.length; j += 3) all.add(key(a.index, j)); let kept = 0, whole = 0; for (let j = 0; j < d.index.length; j += 3) { assert.ok(all.has(key(d.index, j))); assert.ok(![PART.horn, PART.metal, PART.lining].includes(a.part[d.index[j]])); kept += room(...d.index.subarray(j, j + 3)) }
  for (let j = 0; j < a.index.length; j += 3) if ([PART.linen, PART.denim, PART.leather, PART.sole].includes(a.part[a.index[j]])) whole += room(...a.index.subarray(j, j + 3)); assert.ok(kept > 0.9 * whole, 'cloth that is left: ' + kept / whole)
  assert.deepEqual(d.groups.map((g) => g.slice(0, 2)), a.groups.map((g) => g.slice(0, 2))); assert.equal(d.groups.reduce((s, g) => s + g[3], 0), d.index.length); assert.ok(d.index.length < a.index.length)
})
test('the turned cuff lies outside the sleeve all the way round', () => {
  const K = 5, at = (i) => [0, 1, 2].map((c) => 1000 * a.pos[3 * i + c]), mix = (t) => { const p = t.map(at), l = []; for (let x = 0; x <= K; x++) for (let y = 0; y <= K - x; y++) l.push([0, 1, 2].map((c) => (p[0][c] * x + p[1][c] * y + p[2][c] * (K - x - y)) / K)); return l }, turns = [], sleeve = []
  for (let j = 0; j < a.index.length; j += 3) {
    const t = Array.from(a.index.subarray(j, j + 3)), [i, k, l] = t, wide = Math.abs((a.uv[2 * k] - a.uv[2 * i]) * (a.uv[2 * l + 1] - a.uv[2 * i + 1]) - (a.uv[2 * l] - a.uv[2 * i]) * (a.uv[2 * k + 1] - a.uv[2 * i + 1])) > 1; if (!wide) continue
    if (a.part[i] === PART.inner) { const [p, q, r] = t.map(at), u = q.map((v, c) => v - p[c]), w = r.map((v, c) => v - p[c]); let m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const h = Math.hypot(...m) * Math.sign(m.reduce((s, v, c) => s + v * a.nor[3 * i + c], 0)); m = m.map((v) => v / h); for (const p of mix(t)) turns.push([p, m]) }
    else if (a.part[i] === PART.linen && a.piece[i] === 3 && a.pos[3 * i + 1] < 1.12) sleeve.push(...mix(t))
  }
  let near = 0, most = -99; for (const p of sleeve) { let best = 144, h = null; for (const [q, m] of turns) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < best) { best = d; h = [p[0] - q[0], p[1] - q[1], p[2] - q[2]].reduce((s, v, c) => s + v * m[c], 0) } } if (h === null || Math.sqrt(Math.max(0, best - h * h)) > 1.5) continue; near++; most = Math.max(most, h) }
  assert.ok(near > 1000, 'places under the cuffs: ' + near); assert.ok(most < 0.3, 'the sleeve comes ' + most.toFixed(1) + ' mm through the cuff')
})
test('no triangle of the shirt goes across her neck, and the neck stays inside the collar when the head moves', async () => {
  const { neck } = await import('../scripts/garments/outfit/neck.mjs'), { rest } = await import('../scripts/garments/figure-node.mjs'), at = (await rest())[16], N = neck(), P = (i) => [0, 1, 2].map((c) => 1000 * a.pos[3 * i + c]), leaf = []
  for (let j = 0; j < a.index.length; j += 3) { const t = Array.from(a.index.subarray(j, j + 3)); if (a.part[t[0]] !== PART.linen) continue; const q = t.map(P), l = Math.max(...q.map((v, k) => Math.hypot(...v.map((x, c) => x - q[(k + 1) % 3][c])))); assert.ok(l < 90, 'an edge of ' + l.toFixed(0) + ' mm at ' + q[0].map(Math.round)); if (a.piece[t[0]] === 6) leaf.push(t) }
  const ring = [...new Set(leaf.flat())].map(P), mid = [0, 2].map((c) => (Math.min(...ring.map((v) => v[c])) + Math.max(...ring.map((v) => v[c]))) / 2), head = (i) => { let s = 0, all = 0; for (let b = 0; b < 6; b++) { all += a.wt[6 * i + b]; if (a.bone[6 * i + b] === 16) s += a.wt[6 * i + b] } return s / all }
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], sub = (u, v) => u.map((x, c) => x - v[c])
  for (const [name, x, y, z] of [['stand', 0, 0, 0], ['down', 0, 0, -30], ['up', 0, 0, 15], ['left', 0, 35, 0], ['right', 0, -35, 0], ['tilt', 15, 0, 0]]) {
    const turn = (p, w) => { let [u, v, t] = p.map((q, c) => q - 1000 * at[c]); for (const [deg, k] of [[x, 0], [y, 1], [z, 2]]) { const c = Math.cos(deg / 57.2958), s = Math.sin(deg / 57.2958); if (k === 0) [v, t] = [c * v - s * t, s * v + c * t]; else if (k === 1) [u, t] = [c * u + s * t, c * t - s * u]; else [u, v] = [c * u - s * v, s * u + c * v] } return [u, v, t].map((q, c) => p[c] + w * (q + 1000 * at[c] - p[c])) }
    const V = leaf.map((t) => t.map((i) => turn(P(i), head(i)))), low = Math.min(...V.flat().map((v) => v[1])), high = Math.max(...V.flat().map((v) => v[1])); let area = 0, most = 0
    for (let j = 0; j < N.index.length; j += 3) {
      const q = N.index.slice(j, j + 3).map((i) => turn(N.pos.slice(3 * i, 3 * i + 3), N.head[i])), c = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k]) / 3); if (c[1] < low || c[1] > high) continue
      const o = [mid[0], c[1], mid[1]], d = sub(c, o); let out = 999
      for (const [A, B, C] of V) { const e = sub(B, A), f = sub(C, A), h = cross(d, f), k = dot(e, h); if (Math.abs(k) < 1e-3) continue; const s = sub(o, A), u = dot(s, h) / k, g = cross(s, e), v = dot(d, g) / k, t = dot(f, g) / k; if (u >= 0 && v >= 0 && u + v <= 1 && t > 0.02 && t < 1) out = Math.min(out, (1 - t) * Math.hypot(...d)) }
      if (out > 1 && out < 45) { area += Math.hypot(...cross(sub(q[1], q[0]), sub(q[2], q[0]))) / 200; most = Math.max(most, out) } // over 45 mm: her chin, in front of the collar
    }
    assert.ok(area < 1, `${name}: ${area.toFixed(1)} cm2 of the neck outside the collar, most ${most.toFixed(0)} mm`)
  }
})
test('a turned edge goes back under its own cloth and does not come through it', () => {
  const sub = (u, v) => u.map((x, c) => x - v[c]), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], long = (v) => Math.hypot(...v), P = (i) => [0, 1, 2].map((c) => 1000 * a.pos[3 * i + c]), cloth = {}, strips = []
  for (let j = 0; j < a.index.length; j += 3) {
    const t = Array.from(a.index.subarray(j, j + 3)), denim = a.part[t[0]] === PART.denim; if (!denim && a.part[t[0]] !== PART.linen && a.part[t[0]] !== PART.inner) continue
    const [u, v] = [1, 2].map((k) => [0, 1].map((c) => a.uv[2 * t[k] + c] - a.uv[2 * t[0] + c])), q = t.map(P), e = q.map((p, k) => sub(q[(k + 1) % 3], p)), high = long(cross(e[0], e[1])) / Math.max(...e.map(long)), key = (denim ? 'jeans ' : 'shirt ') + a.piece[t[0]]
    if (Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.3) (cloth[key] ??= []).push(q); else if (high > 3) strips.push([key, t, q]) // the strip has no place of its own in the pattern; its first 2 mm are the thickness of the edge
  }
  const bare = {}
  for (const [key, t, q] of strips) {
    const m = [0, 1, 2].map((c) => -t.reduce((s, i) => s + a.nor[3 * i + c], 0)), d = m.map((v) => v / long(m)); let most = 0
    for (const w of [[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]]) { const all = w[0] + w[1] + w[2], o = [0, 1, 2].map((c) => (w[0] * q[0][c] + w[1] * q[1][c] + w[2] * q[2][c]) / all); most += +!cloth[key].some(([A, B, C]) => { if (Math.abs(A[0] - o[0]) > 60 || Math.abs(A[1] - o[1]) > 60) return false; const e = sub(B, A), f = sub(C, A), h = cross(d, f), k = dot(e, h); if (Math.abs(k) < 1e-9) return false; const s = sub(o, A), u = dot(s, h) / k, g = cross(s, e), v = dot(d, g) / k, way = dot(f, g) / k; return u >= -0.01 && v >= -0.01 && u + v <= 1.01 && way > 0 && way < 12 }) }
    bare[key] ??= 0; bare[key] += +(most > 1)
  }
  assert.ok(strips.length > 600); const { 'shirt 0': front, ...rest } = bare; assert.ok(front <= 6, 'front: ' + front) // the slit above the top button, where the two halves meet
  assert.deepEqual(Object.entries(rest).filter(([, n]) => n), [])
})
test('raised arms: nothing at rest, the two nearest shapes of the row, each arm alone', () => {
  const turned = (b, deg, side = false) => { const M = new Float32Array(12 * 115); for (let i = 0; i < 115; i++) M[12 * i] = M[12 * i + 5] = M[12 * i + 10] = 1; const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); if (side) { M.set([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0], 12 * b) } else M.set([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0], 12 * b); return M }
  const near = (x, y) => x.forEach((v, i) => assert.ok(Math.abs(v - y[i]) < 1e-3, x + ' / ' + y)), four = (M, s) => Array.from(drives(M).slice(4 * s, 4 * s + 4))
  near(Array.from(drives(turned(2, 0))).filter((v, i) => i !== 2 && i !== 6), [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0.35, 1, 0, 0, 0.35, 1, 0]); ARMS.forEach((e, k) => { near(four(turned(2, e), 0).slice(1), [k + 1, 1, 0]); near(four(turned(2, e), 1).slice(0, 2), [0, 0]) }); near(four(turned(8, 90), 1), [0.03, 2.5, 1, 0]); near(four(turned(2, 90), 0), [0.03, 2.5, 1, 0])
  const out = four(turned(2, 90, true), 0); near([out[0], out[2], out[3]], [0.03, 0, 1]); const left = four(turned(8, -90, true), 1); near([left[2], left[3]], [0, 1]) // out to her own side
  const leg = (M, s) => Array.from(drives(M).slice(8 + 4 * s, 12 + 4 * s)), sit = turned(10, 90); sit.set(sit.slice(120, 132), 132); near(leg(sit, 0), [0, 2, 1, 0]); near(leg(sit, 1), [0, 0, 1, 0]); near(leg(turned(11, -90), 0), [0, 0, 1, 1])
  assert.ok(shapes(a).some((v) => v))
})
test('a sleeve slides and rolls round the arm, and it never goes into the arm; the seam at the armhole stays', () => {
  const still = [[0, 0, 0], [0, 0, 0]], up = [[0.05, 0.09, 1.3], [0.05, 0.09, 1.9]]; let sleeve = 0
  for (let i = 0; i < a.n; i++) { const p = a.pos.slice(3 * i, 3 * i + 3), l = a.lift[i], close = (q) => q.every((v, c) => Math.abs(v - p[c]) < 1e-6); assert.ok(close(pulled(p, l, still))); if (l === 0) assert.ok(close(pulled(p, l, up))); if (l > -0.99 || a.free[i] < 1) continue
    sleeve++; const q = pulled(p, l, up), y = Math.max(q[1], 1.07), h = Math.hypot((q[0] + 0.019) / 0.036, (Math.abs(q[2]) - 0.23 + 0.175 * (y - 1.07)) / 0.035); assert.ok(h > 1, i + ': ' + h); const n = pulled(p, l, up, [1, 0, 0]); assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6) } assert.ok(sleeve > 1000)
})
test('picture and both shadows move the clothes by one rule', () => {
  const stage = (code, name) => { const at = code.indexOf('@vertex fn ' + name + '('); assert.ok(at >= 0, name); const end = code.slice(at + 1).search(/\n(@|fn |struct |`)/); return end < 0 ? code.slice(at) : code.slice(at, at + 1 + end) }
  assert.match(stage(bodyWGSL('', null, [0.5, 0.3, 0.2]) + weaveWGSL, 'weaveVertex'), /worn\(m,i\.p,way,i\.tint\.y,i\.b1\.z,s0,s1\)/)
  for (const code of [castWGSL(''), castLayersWGSL('')]) { assert.match(stage(code, 'castWeave'), /worn\(/); assert.equal(code.split('fn worn(').length, 2) }
})
test('the pattern is drawn once: no noise and no seams in the frame; the pieces do not touch in their picture', () => {
  const frame = weaveWGSL.slice(weaveWGSL.indexOf('@fragment fn weaveFragment')); assert.ok(!/linenAt|denimAt/.test(weaveWGSL)); assert.ok((frame.match(/sk_noise/g) ?? []).length <= 1, 'only the horn of the buttons'); assert.match(pictureWGSL(0.9), /linenAt\(i\.u/); assert.match(patternWGSL, /fn denimAt/)
  for (const mm of [0.9, 1.2]) {
    const l = plan(a, mm), [w, h] = l.size, box = []; assert.ok(w * h <= 2048 * 2048, w + ' x ' + h)
    for (let i = 0; i < a.n; i++) { const s = l.slot(i); if (s < 0) continue; const [x, y] = placeOf(l, a, i); assert.ok(x > 0 && x < 1 && y > 0 && y < 1); const b = (box[s] ??= [1e9, 1e9, -1e9, -1e9]); b[0] = Math.min(b[0], x * w); b[1] = Math.min(b[1], y * h); b[2] = Math.max(b[2], x * w); b[3] = Math.max(b[3], y * h) }
    const list = box.filter(Boolean); assert.equal(list.length, 11); for (const p of list) for (const q of list) if (p !== q) assert.ok(p[0] > q[2] + 6 || q[0] > p[2] + 6 || p[1] > q[3] + 6 || q[1] > p[3] + 6, 'pieces ' + list.indexOf(p) + ' and ' + list.indexOf(q))
  }
})
test('the vertices carry part, seam and edge in the places that the shader reads', () => {
  const words = 21, data = vertices(a, words, (b) => b, plan(a, 0.9)), f = new Float32Array(data), b = new Uint8Array(data); assert.equal(data.byteLength, 4 * words * a.n)
  for (let i = 0; i < a.n; i += 101) { assert.equal(b[84 * i + 78], a.part[i]); assert.ok(Math.abs(f[words * i + 1] - a.pos[3 * i + 1]) < 1e-6); assert.ok(f[words * i + 8] >= 0 && f[words * i + 8] <= 1); assert.ok(b[84 * i + 79] <= 255) }
})
test('the wardrobe: every garment alone and together, and a wrong name changes nothing', () => {
  assert.deepEqual(wearing(null), PLAIN); assert.equal(wearText(PLAIN), null); assert.deepEqual(wearing('orchard'), SETS.orchard); assert.equal(wearText(SETS.orchard), 'orchard'); assert.deepEqual(wearing('velvet'), PLAIN)
  for (const [k, { choices }] of Object.entries(WARDROBE)) for (const [id] of choices) { const c = { ...PLAIN, [k]: id }; assert.deepEqual(wearing(wearText(c)), c) }
  assert.deepEqual(wearing('linen.boots'), { ...PLAIN, shirt: 'linen', shoes: 'boots' })
  // In the orchard she starts in the orchard clothes, and an address with her clothes goes before that.
  const start = SETS.orchard; assert.deepEqual(wearing(null, start), start); assert.deepEqual(wearing('velvet', start), start); assert.equal(wearText(start, start), null); assert.deepEqual(wearing('navy', start), PLAIN)
  for (const shirt of ['navy', 'linen']) for (const trousers of ['brown', 'jeans']) for (const shoes of ['black', 'boots']) { const c = { shirt, trousers, shoes }; for (const from of [PLAIN, start]) assert.deepEqual(wearing(wearText(c, from), from), c) }
})
test('her hair gets the linen collar in its form: solid between neck and collar, free outside, and never less solid than before', () => {
  const n = [30, 30, 40], h = 0.012, lo = [-0.17, 1.21, -0.23], v = new Int8Array(n[0] * n[1] * n[2]).fill(120), w = collarIn({ lo, h, n, v }, a), at = (p) => { const q = p.map((x, k) => Math.round((x - lo[k]) / h)); return w[q[0] + n[0] * (q[1] + n[1] * q[2])] }
  let i = -1, best = 9; for (let j = 0; j < a.n; j++) if (a.piece[j] === 6 && a.part[j] === PART.linen) { const d = Math.abs(a.pos[3 * j]) + Math.abs(a.pos[3 * j + 1] - 1.42) + (a.pos[3 * j + 2] > 0 ? 0 : 9); if (d < best) { best = d; i = j } } // the leaf at her right side
  const p = [0, 1, 2].map((k) => a.pos[3 * i + k]), side = (mm) => at([p[0], p[1] + Math.max(0, mm) / 1400, p[2] + (mm > 0 ? mm / 1400 : mm / 1000)]); assert.ok(side(-14) < 0, 'inside ' + side(-14)); assert.ok(side(24) > 0, 'outside ' + side(24)); /* up and out: straight out lies the shoulder */ assert.ok(w.every((x, k) => x <= v[k]))
})
const REST = () => { const M = new Float32Array(12 * 115); for (let i = 0; i < 115; i++) M[12 * i] = M[12 * i + 5] = M[12 * i + 10] = 1; return M }
test('an arm that lies on her side presses the loose shirt toward the trunk, never farther than the room under it, and not where the sleeve is sewn on', () => {
  const M = REST(); M[12 * 2 + 11] = M[12 * 3 + 11] = -0.05; const L = limbs(M); let far = 0, moved = 0 // her right arm 50 mm nearer
  for (let i = 0; i < a.n; i++) { if (a.part[i] > 9 || a.lift[i] < 0) continue; const p = Array.from(a.pos.slice(3 * i, 3 * i + 3)), out = outward(p), room = a.room[i] / 1000, [way, , share] = pressed(p, p, L, [0, 0, -1], room, out), into = -way.reduce((s, v, k) => s + v * out[k], 0); assert.ok(into <= room + 2e-3, `${i}: ${into} of ${room}`); assert.ok(share >= 0 && share <= 0.8); if (p[1] > PRESS.high[1]) assert.equal(Math.hypot(...way), 0); if (Math.hypot(...way) > 1e-3) moved++; far = Math.max(far, into) }
  assert.ok(moved > 50 && far > 0.005, moved + ' points, most ' + far)
})
test('a bent elbow pushes the sleeve out of the forearm', () => {
  const L = limbs(REST()), a = [L[4], L[5], L[6]], b = [L[8], L[9], L[10]], mid = a.map((v, k) => v + 0.3 * (b[k] - v)), w = [mid[0] + 0.02, mid[1], mid[2]], p = [0, 1.02, 0.23], [way] = pressed(w, p, L, [0, 0, -1], 0, [1, 0, 0], -1), q = w.map((v, k) => v + way[k]), ab = b.map((v, k) => v - a[k]), t = ab.reduce((s, v, k) => s + v * (q[k] - a[k]), 0) / ab.reduce((s, v) => s + v * v, 0)
  assert.ok(Math.hypot(...q.map((v, k) => v - a[k] - t * ab[k])) > PRESS.arm - 1e-3)
})
test('the leg of the jeans stops at the shaft of the boot, and only there', () => {
  assert.equal(overBoot([0.06, 0.5, 0.085], [-0.09, 0, 0]), 1, 'above the boot'); assert.equal(overBoot([0.06, 0.15, 0.085], [0.05, 0, 0]), 1, 'away from it')
  const s = overBoot([0.07, 0.15, 0.085], [-0.09, 0, 0]), x = 0.07 - 0.09 * s; assert.ok(s < 0.5 && x > 0.04 && x < 0.046, 'front ' + x); assert.equal(s, overBoot([0.07, 0.15, -0.085], [-0.09, 0, 0]), 'both legs')
})
test('no fold wraps round in its one byte: a long way stays a long way to the same side', () => {
  const n = 2, zero = (w) => new Array(w * n).fill(0), v = { n, keys: a.keys, tail: [], groups: [], rest: 0, index: [0, 1, 0], meet: zero(1) }; for (const [k, w] of Object.entries({ pos: 3, nor: 3, uv: 2, piece: 1, d: 1, free: 1, along: 1, shade: 1, part: 1, bone: 6, wt: 6, way: 4, shape: 18, lift: 1, room: 1 })) v[k] = zero(w); v.part = [10, 10]; v.nor[1] = v.nor[4] = 1; v.shape[0] = -119; v.shape[1] = 200; const u = pack(v), b = open(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); assert.ok(b.shape[0] < -85 && b.shape[1] > 85, b.shape[0] + ' ' + b.shape[1])
})
test('on a raised arm the stored light side of the sleeve is the outer side, also next to the elbow', () => {
  const s = shapes(a), W = 48; let wrong = 0, seen = 0
  for (let i = 0; i < a.n; i++) { if (a.piece[i] !== 3 || a.part[i] !== PART.linen || a.free[i] < 2 || a.lift[i] > -0.6 || a.lift[i] < -0.98) continue; seen++; if (Math.hypot(...[0, 1, 2].map((c) => s[W * i + 4 * (6 + 1) + c])) > 64) wrong++ } // 64: the normal turns more than 60 degrees
  assert.ok(seen > 200); assert.ok(wrong / seen < 0.02, wrong + ' of ' + seen)
})
test('the present shirt goes into the jeans along one line behind the waistband, and its sleeves stay whole', async () => {
  const g = await dressed(false), b = g.userData, index = g.geometry.index.array, all = []; for (let j = 0; j < index.length; j += 3) if (b.part[index[j]] === 2) all.push([index[j], index[j + 1], index[j + 2]])
  const trunk = all.filter((t) => !t.some((i) => ofArm(b, i))), keep = trunk.filter((t) => t.some((i) => b.pos[3 * i + 1] > TUCK)), map = tucked(b, keep.flat(), a), y = (i) => map.get(i)?.[1] ?? b.pos[3 * i + 1]; assert.ok(map.size > 60, map.size + ' points')
  for (const t of keep) for (const i of t) assert.ok(y(i) >= TUCK - 1e-6)
  let band = 0; for (let i = 0; i < a.n; i++) if (a.part[i] === PART.denim && Math.abs(a.pos[3 * i + 1] - TUCK) < 0.012) band = Math.max(band, Math.hypot(a.pos[3 * i], a.pos[3 * i + 2])); for (const p of map.values()) assert.ok(p.every(Number.isFinite) && (p[1] > TUCK + 1e-6 || Math.hypot(p[0], p[2]) < band))
  assert.ok(all.some((t) => t.every((i) => ofArm(b, i) && b.pos[3 * i + 1] < TUCK)), 'the turned cuffs hang lower than the waistband')
})
