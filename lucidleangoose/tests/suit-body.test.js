import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readBricks } from '../src/engine/brick-sdf.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { picture } from '../scripts/sdf-body/picture-check.mjs'
import { SAMPLES } from '../src/engine/ana/look.js'
import { COUNT, PARTS, cornersWGSL, markOf, planeOf, poseSuit, suitShadowWGSL, suitWGSL } from '../src/engine/ana/suit-body.js'

const bones = (m) => { const M = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) M.set(m, 12 * i); return M }, rest = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
test('the suit has finite numbers, and its box goes from the feet to the neck', () => {
  const v = poseSuit(bones(rest)); assert.equal(v.length, 4 * COUNT); assert.ok(v.every(Number.isFinite)); assert.ok(v[1] < 0.01 && v[5] > 1.45 && v[5] < 1.6)
})
test('only the parts that no garment covers are drawn', () => {
  const ends = [10, 14, 30, 36]
  assert.deepEqual(PARTS.drawn({ top: true, legs: false, feet: false }, ends), [[0, 14]]); assert.deepEqual(PARTS.drawn({ top: false, legs: true, feet: false }, ends), [[10, 30]])
  assert.deepEqual(PARTS.drawn({ top: true, legs: true, feet: true }, ends), [[0, 36]]); assert.deepEqual(PARTS.drawn({ top: true, legs: false, feet: true }, ends), [[0, 14], [30, 36]])
})
test('the baked file is made from the body numbers of today, and its cage lies on the body', async () => {
  const raw = readFileSync(new URL('../public/characters/ana-suit.bin', import.meta.url)), d = await readHeadSdf(raw), { points, cage, kind } = d.a
  assert.equal(d.mark, markOf()); assert.equal(cage.length, 3 * d.ends[3]); assert.equal(kind.length, d.ends[3])
  let most = 0; for (let i = 0; i < points.length; i += 12) most = Math.max(most, Math.abs(readBricks(d.bodies[0], [0, 1, 2].map((k) => points[i + k] / 1000))))
  assert.ok(most < 0.004, 'a corner is ' + most + ' m from the surface')
})
test('the suit goes with the bones, and a larger person has a larger box', () => {
  const a = poseSuit(bones(rest)), b = poseSuit(bones([1, 0, 0, 2, 0, 1, 0, 0, 0, 0, 1, 0])), c = poseSuit(bones([1.1, 0, 0, 0, 0, 1.1, 0, 0, 0, 0, 1.1, 0]))
  assert.ok(Math.abs(b[0] - a[0] - 2) < 1e-4 && Math.abs(b[5] - a[5]) < 1e-5); assert.ok(Math.abs(c[5] - 1.1 * a[5]) < 1e-4 && Math.abs(c[3] - 1.1) < 1e-6)
})
test('the shaders have no hole, and a garment that is there hides the body', () => {
  for (const t of [suitWGSL(''), suitShadowWGSL(''), cornersWGSL]) assert.doesNotMatch(t, /undefined|NaN|\[object/)
  assert.match(suitWGSL(''), /\(worn&&[^;]*\{ discard;/); assert.match(suitWGSL(''), /\.03,K\[over\]\[0\]\.x>0\.\|\|/)
})
test('with the shoes on, the points of the leg just above the shoe line go with the legs', () => {
  const line = cornersWGSL.match(/select\(6u,4u,p\.rest\.y<([\d.]+)\),p\.rest\.y<([\d.]+)\)/)
  assert.ok(line && +line[2] - +line[1] === 30, 'the band above the shoe line belongs to the legs and to the feet')
})
test('the plane of the slice goes with the pelvis, and the side of the viewer is away', () => {
  const M = [1, 0, 0, 3, 0, 1, 0, 0, 0, 0, 1, 0], near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, a + ' and ' + b))
  near(planeOf({ axis: 'side', at: 0.5 }, M, [3, 1, 4]), [0, 0, 1, 0]); near(planeOf({ axis: 'side', at: 0.5 }, M, [3, 1, -4]), [0, 0, -1, 0])
  near(planeOf({ axis: 'front', at: 1 }, M, [9, 1, 0]), [1, 0, 0, 3.15]); near(planeOf({ axis: 'height', at: 0 }, M, [0, 2, 0]), [0, 1, 0, 0.02])
})
test('in an empty brick a ray may step one cell, but not the band', async () => {
  // The outer corners of the cage in empty bricks: how far is the surface, straight in? Rays: scripts/sdf-body/march-check.mjs.
  const { a, bodies: [b] } = await readHeadSdf(readFileSync(new URL('../public/characters/ana-suit.bin', import.meta.url))), mm = 1000 * b.h, band = 1000 * b.band, deep = []
  for (let i = 0; i < a.thick.length / 2; i++) { const at = (off) => readBricks(b, [0, 1, 2].map((k) => (a.points[12 * i + k] + a.points[12 * i + 4 + k] * off) / 1000)), out = a.thick[2 * i]; if (at(out) < 0.999 * b.band) continue; let way = 0; while (way < 40 && at(out - way) > 0) way += 0.25; deep.push(way) }
  assert.ok(Math.min(...deep) >= mm, 'the surface is at least a cell away: ' + Math.min(...deep)); assert.ok(deep.some((v) => v < band), 'and nearer than the band')
  const code = suitWGSL(''); assert.equal(code.match(/for\(var s=0u;s<28u;s\+\+\)\{ let was=t;/g).length, code.match(/t\+=select\(max\(d,\.03\),B\.lo\.w\*1000\.,d\+lift>=999\.\*B\.more\.x\)\/fast;/g).length)
})
test('the picture of the leg has no hole of single samples', async () => {
  // The whole legs from five sides: scripts/sdf-body/picture-check.mjs. Here a part of them, so that the test is short.
  const part = { high: [330, 560] }, [before, now] = [await picture({ rule: 'before', ...part }), await picture({ rule: 'now', ...part })]
  assert.ok(before.empty + before.behind > 10, 'the old rules have holes here, so this test can fail: ' + JSON.stringify(before)); assert.ok(now.pixels <= 1 && now.pixels < before.pixels / 10, JSON.stringify(now)); assert.ok(now.hits < 1.25 * before.hits, now.hits + ' hits, before ' + before.hits)
  const code = suitWGSL(''); assert.match(code, /inner=i\.tet%3u==0u;/); assert.match(code, /let deep=max\(\.1,select\(3\.,1\.,covers==15u\)\*px\*1000\.\);/); assert.match(code, /\|\|d>-deep;/); assert.match(code, /if\(d<1\.3\*\(end-was\)\*fast\)/); assert.match(code, /@interpolate\(perspective,centroid\) p:/); assert.equal(SAMPLES, 4, 'covers==15u is a whole pixel')
})
test('the slice shows the stored distance of the suit, not the distance functions of the body', () => {
  const t = suitWGSL(''), cut = t.slice(t.indexOf('// The slice:'), t.indexOf('// The suit ends')); assert.match(cut, /bricksAt\(B/); assert.doesNotMatch(t, /fn body\(/)
})
