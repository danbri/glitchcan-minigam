// The orchard outfit: its file, the wardrobe and the rules that the shaders and the drape share. The pictures: scripts/clothes-sheet.mjs with WEAR=orchard. Record: docs/people-body/garments.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { root } from '../scripts/garments/figure-node.mjs'

const load = (p) => import(new URL(p, root)), at = (p) => new URL('public/characters/' + p, root)
const { MARGIN, collarIn, drives, open, shapes, tailAt, vertices } = await load('src/engine/ana/outfit.js'), { PART, weaveWGSL } = await load('src/engine/ana/outfit-wgsl.js'), { PLAIN, SETS, WARDROBE, wearText, wearing } = await load('src/engine/ana/wardrobe.js'), { bodyWGSL, castLayersWGSL, castWGSL } = await load('src/engine/ana/skin.js')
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
  const most = 0.085; assert.ok(MARGIN > most); let seen = 0
  for (const [g, under, start, count] of a.groups) if (under) { assert.equal(g, 1); for (let j = start; j < start + count; j++) { const i = 3 * a.index[j]; seen++; assert.ok(a.pos[i + 1] > tailAt(a.tail, a.pos[i], a.pos[i + 2]) + MARGIN - 1e-4) } } assert.ok(seen > 1000)
})
test('raised arms: nothing at rest, one shape at 90 and at 160 degrees, each arm alone', () => {
  const turned = (b, deg, side = false) => { const M = new Float32Array(12 * 115); for (let i = 0; i < 115; i++) M[12 * i] = M[12 * i + 5] = M[12 * i + 10] = 1; const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); if (side) { M.set([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0], 12 * b) } else M.set([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0], 12 * b); return M }
  const near = (x, y) => x.forEach((v, i) => assert.ok(Math.abs(v - y[i]) < 1e-3, x + ' / ' + y)), four = (M, s) => Array.from(drives(M).slice(4 * s, 4 * s + 4))
  near(Array.from(drives(turned(2, 0))), [...Array(17).fill(0), 0.35, 0, 0, 0, 0.35, 0, 0]); near(four(turned(2, 90), 0), [0.05, 1, 0, 0]); near(four(turned(2, 90), 1), [0, 0, 0, 0]); near(four(turned(2, 160), 0), [0.085, 0, 1, 0]); near(four(turned(8, 90), 1), [0.05, 1, 0, 0])
  near(four(turned(2, 90, true), 0), [0.05, 0, 0, 1]); near(four(turned(8, -90, true), 1), [0.05, 0, 0, 1]) // out to her own side
  const leg = (M, s) => Array.from(drives(M).slice(8 + 4 * s, 12 + 4 * s)), sit = turned(10, 90); sit.set(sit.slice(120, 132), 132); near(leg(sit, 0), [0, 0, 1, 0]); near(leg(sit, 1), [0, 0, 0, 0]); near(leg(turned(11, -90), 0), [0, 0, 0, 1])
  assert.ok(shapes(a).some((v) => v))
})
test('picture and both shadows move the loose shirt by one rule', () => {
  const stage = (code, name) => { const at = code.indexOf('@vertex fn ' + name + '('); assert.ok(at >= 0, name); return code.slice(at, code.indexOf('}\n', at)) }
  assert.match(stage(bodyWGSL('', null, [0.5, 0.3, 0.2]) + weaveWGSL, 'weaveVertex'), /hung\(p,way\)/); assert.match(stage(weaveWGSL, 'weaveVertex'), /raised\(i\.p,i\.tint\.y,i\.b1\.z,s0,s1,s2\)/)
  for (const code of [castWGSL(''), castLayersWGSL('')]) { assert.match(stage(code, 'castWeave'), /hung\(raised\(p,t\.y,b1\.z,s0,s1,s2\),way\)/); assert.equal(code.split('fn raised(').length, 2) }
})
test('the vertices carry part, seam and edge in the places that the shader reads', () => {
  const words = 21, data = vertices(a, words, (b) => b), f = new Float32Array(data), b = new Uint8Array(data); assert.equal(data.byteLength, 4 * words * a.n)
  for (let i = 0; i < a.n; i += 101) { assert.equal(b[84 * i + 78], a.part[i]); assert.ok(Math.abs(f[words * i + 1] - a.pos[3 * i + 1]) < 1e-6); assert.ok(f[words * i + 8] >= 0 && f[words * i + 8] <= 1); assert.ok(b[84 * i + 79] <= 255) }
})
test('the wardrobe: every garment alone and together, and a wrong name changes nothing', () => {
  assert.deepEqual(wearing(null), PLAIN); assert.equal(wearText(PLAIN), null); assert.deepEqual(wearing('orchard'), SETS.orchard); assert.equal(wearText(SETS.orchard), 'orchard'); assert.deepEqual(wearing('velvet'), PLAIN)
  for (const [k, { choices }] of Object.entries(WARDROBE)) for (const [id] of choices) { const c = { ...PLAIN, [k]: id }; assert.deepEqual(wearing(wearText(c)), c) }
  assert.deepEqual(wearing('linen.boots'), { ...PLAIN, shirt: 'linen', shoes: 'boots' })
})
test('her hair gets the linen collar in its form: solid between neck and collar, free outside, and never less solid than before', () => {
  const n = [30, 30, 40], h = 0.012, lo = [-0.17, 1.21, -0.23], v = new Int8Array(n[0] * n[1] * n[2]).fill(120), w = collarIn({ lo, h, n, v }, a), at = (p) => { const q = p.map((x, k) => Math.round((x - lo[k]) / h)); return w[q[0] + n[0] * (q[1] + n[1] * q[2])] }
  let i = -1, best = 9; for (let j = 0; j < a.n; j++) if (a.piece[j] === 6 && a.part[j] === PART.linen) { const d = Math.abs(a.pos[3 * j]) + Math.abs(a.pos[3 * j + 1] - 1.42) + (a.pos[3 * j + 2] > 0 ? 0 : 9); if (d < best) { best = d; i = j } } // the leaf at her right side
  const p = [0, 1, 2].map((k) => a.pos[3 * i + k]), side = (mm) => at([p[0], p[1], p[2] + mm / 1000]); assert.ok(side(-14) < 0, 'inside ' + side(-14)); assert.ok(side(24) > 0, 'outside ' + side(24)); assert.ok(w.every((x, k) => x <= v[k]))
})
