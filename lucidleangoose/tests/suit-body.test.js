import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readBricks } from '../src/engine/brick-sdf.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { COUNT, KINDS, PARTS, UNDERWEAR, cornersWGSL, markOf, planeOf, poseSuit, suitShadowWGSL, suitWGSL } from '../src/engine/ana/suit-body.js'

const bones = (m) => { const M = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) M.set(m, 12 * i); return M }, rest = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
test('the suit has finite numbers, and its box goes from the feet to the neck', () => {
  const v = poseSuit(bones(rest)); assert.equal(v.length, 4 * COUNT); assert.ok(v.every(Number.isFinite)); assert.ok(v[1] < 0.01 && v[5] > 1.45 && v[5] < 1.6)
})
test('only the parts that no garment covers are drawn', () => {
  const ends = [10, 14, 30, 36]
  assert.deepEqual(PARTS.drawn({ top: true, legs: false, feet: false }, ends), [[0, 14]]); assert.deepEqual(PARTS.drawn({ top: false, legs: true, feet: false }, ends), [[10, 30]])
  assert.deepEqual(PARTS.drawn({ top: true, legs: true, feet: true }, ends), [[0, 36]]); assert.deepEqual(PARTS.drawn({ top: true, legs: false, feet: true }, ends), [[0, 14], [30, 36]])
})
/** covered() of the shader: mm inside the hem of the underwear. */
const inHem = ([x, y, z0]) => {
  const U = UNDERWEAR, z = Math.abs(z0), ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t, d = U.elbow.map((v, k) => v - U.shoulder[k]), q = [x, y, z].map((v, k) => v - U.shoulder[k]), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), t = Math.max(0, Math.min(1, dot(q, d) / dot(d, d)))
  const arm = Math.hypot(...q.map((v, k) => v - t * d[k])) - U.arm, neck = y < U.neck ? (Math.hypot(z / U.wide, (y - U.neck) / mix(U.back, U.front, ease(-20, 20, x))) - 1) * 60 : z - U.wide, side = mix(U.side[0], U.side[1], ease(U.side[2], U.side[3], y)) - z
  return Math.max(Math.min(y - U.top, arm, neck, side), Math.min(U.waist - y, y - U.leg, arm))
}
for (const what of KINDS) test('the stored ' + what + ' is made from the body numbers of today, and its cage lies on it', async () => {
  const raw = readFileSync(new URL(`../public/characters/ana-${what}.bin`, import.meta.url)), d = await readHeadSdf(raw), { points, cage, kind } = d.a
  assert.equal(d.mark, markOf(what)); assert.equal(cage.length, 3 * d.ends[3]); assert.equal(kind.length, d.ends[3])
  // The underwear is cloth only inside its hem: more than 12 mm inside it a corner lies on the cloth.
  let most = 0, many = 0; for (let i = 0; i < points.length; i += 12) { const p = [0, 1, 2].map((k) => points[i + k]); if (what === 'underwear' && inHem(p) < 12) continue; many++; most = Math.max(most, Math.abs(readBricks(d.bodies[0], p.map((v) => v / 1000)))) }
  assert.ok(many > 300, many + ' corners')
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
test('the slice shows the stored distance of the suit, not the distance functions of the body', () => {
  const t = suitWGSL(''), cut = t.slice(t.indexOf('// The slice:'), t.indexOf('// The suit ends')); assert.match(cut, /bricksAt\(B/); assert.doesNotMatch(t, /fn body\(/)
})
test('her skin is whole under every garment: neck, trunk, hips, legs, toes and both forearms', async () => {
  const d = (await readHeadSdf(readFileSync(new URL('../public/characters/ana-skin.bin', import.meta.url)))).bodies[0], at = (x, y, z) => readBricks(d, [x / 1000, y / 1000, z / 1000])
  for (const [name, inside, out] of [['neck', [-10, 1440, 0], [120, 1440, 0]], ['chest', [0, 1250, 60], [250, 1250, 60]], ['waist', [0, 1110, 0], [0, 1110, 190]], ['hips', [0, 930, 60], [0, 930, 260]], ['knee', [-6, 509, 86], [120, 509, 86]], ['foot', [60, 30, 85], [60, 150, 85]], ['forearm', [-20, 960, 231], [60, 960, 231]]])
    for (const side of [1, -1]) { const a = [...inside], b = [...out]; a[2] *= side; b[2] *= side; assert.ok(at(...a) < 0, name + ' is there'); assert.ok(at(...b) > 0, name + ' ends') }
})
test('each stored form has its own layer: the skin hides under whole underwear, the underwear is only cloth', () => {
  for (const what of KINDS) for (const t of [suitWGSL('', 2, what, [0.5, 0.3, 0.2]), suitShadowWGSL('', what)]) assert.doesNotMatch(t, /undefined|NaN|\[object/, what)
  assert.match(suitWGSL('', 2, 'skin', [0.5, 0.3, 0.2]), /covered\(rest\)>4\./); assert.match(suitWGSL('', 2, 'underwear'), /if\(into<=0\./)
  assert.doesNotMatch(suitShadowWGSL('', 'skin'), /there\(K\[\d+\]\[0\]\.x,at/, 'the shadow of the whole body does not depend on one layer')
  assert.equal(PARTS.of('leg', 300, 330, 'underwear'), -1); assert.equal(PARTS.of('leg', 300, 330, 'skin'), 2)
})
