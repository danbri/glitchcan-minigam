import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readBricks } from '../src/engine/brick-sdf.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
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
test('no ray steps over the suit from an empty brick', async () => {
  // In an empty brick the reader gives the whole band, but the surface can be one cell away.
  const { check } = await import('../scripts/sdf-body/march-check.mjs'), before = await check('suit', { rays: 1200, step: 'band', empty: true }), now = await check('suit', { rays: 1200, empty: true })
  assert.ok(before.rays > 500 && before.jumped > 0, 'the test sees the fault: ' + JSON.stringify(before)); assert.equal(now.lost, 0, JSON.stringify(now))
  assert.match(suitWGSL(''), /t\+=select\(max\(d,\.03\),B\.lo\.w\*1000\.,d\+lift>=999\.\*B\.more\.x\)\/fast;/)
})
test('the slice shows the stored distance of the suit, not the distance functions of the body', () => {
  const t = suitWGSL(''), cut = t.slice(t.indexOf('// The slice:'), t.indexOf('// The suit ends')); assert.match(cut, /bricksAt\(B/); assert.doesNotMatch(t, /fn body\(/)
})
