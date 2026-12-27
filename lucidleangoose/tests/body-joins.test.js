// Where the skin of Ana's body meets the head mesh and the hand meshes: one owner for each place, and the points of the mesh on the surface of the body there.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { readBricks } from '../src/engine/brick-sdf.js'
import { NECK, joinLine, neckShare, onBody, overNeck, putOn, wristShare } from '../src/engine/ana/body-joins.js'
import { calmNeck, suitWGSL, withHead } from '../src/engine/ana/suit-body.js'
import { DYE } from '../docs/studies/faces/skin.js'
import { bodyWGSL, faceWGSL } from '../src/engine/ana/skin.js'
import { layered } from '../src/engine/ana/look.js'

const { a, bodies: [B] } = await readHeadSdf(readFileSync(new URL('../public/characters/ana-skin.bin', import.meta.url))), at = (x, y, z) => 1000 * readBricks(B, [x / 1000, y / 1000, z / 1000])
test('between neck and shoulder is one slope, no groove', () => {
  // From the neck out to the side the form goes down all the way: once outside, never inside again.
  for (const x of [20, 0, -20, -40, -60]) for (let h = 40; h >= -20; h -= 4) for (const side of [1, -1]) { let out = false; for (let z = 0; z <= 120; z += 3) { const d = at(x, NECK + h - 0.32 * x, side * z); if (d > 1) out = true; else if (d < -1) assert.ok(!out, `x ${x}, ${h} mm over the line, z ${side * z}`) } }
})
test('the line of the neck rises from front to back, the same on both sides; mesh and body share no place', () => {
  assert.equal(joinLine(60, 0), 0); assert.ok(Math.abs(joinLine(-80, 0) - 30) < 0.01); assert.equal(joinLine(-15, 50), joinLine(-15, -50)); assert.ok(joinLine(-15, 50) > 8 && joinLine(-15, 50) < 16)
  assert.equal(neckShare([40, NECK - 12.8, 0]), 1); assert.equal(neckShare([40, NECK + 30, 0]), 0); assert.equal(wristShare([0, 912, 230]), 1); assert.equal(wristShare([0, 870, 230]), 0)
  const shape = { tone: [0.5, 0.3, 0.2], lash: [0, 0, 0, 1], brow: 0.8, eyes: [0, 0, 0, 0], own: [0.1, 0.1, 0.1] }, face = faceWGSL('', shape, layered(3)), hand = bodyWGSL('', DYE.Ana, shape.tone, layered(3)), body = suitWGSL('', 2, 'skin', shape.tone)
  assert.equal(face.match(/if\(P\.whole\.x>\.5&&i\.kind\.x<\.5&&overNeck\([^;]*<0\.\)\{discard;\}/g).length, 2); assert.match(hand, /i\.flesh\.y>912\.\)\{discard;\}/); assert.match(body, /overNeck\(rest\)/); assert.match(body, /912\.-rest\.y/)
  assert.doesNotMatch(faceWGSL('', shape), /overNeck\(i\.rest/, 'dressed: no discard in the face'); assert.doesNotMatch(body, /52\.9829189\*fract\(dot\(frag,vec2f\(\.06711056,\.00583715\)\)\)\)\; let many=u32\(floor\(end/, 'no fade')
})
test('a point goes on to the surface, its normal too, and back again', () => {
  const near = (p) => ({ d: Math.hypot(...p) - 0.05, n: p.map((v) => v / Math.hypot(...p)) }), pos = Float32Array.from([0.053, 0, 0, 0, 0.048, 0, 0, 0, 0.09]), nor = Float32Array.from([0, 1, 0, 0, 1, 0, 0, 0, 1]), was = [pos.slice(), nor.slice()]
  const join = onBody(pos, 3, ([x]) => (x > 1 ? 1 : 0.5), near); assert.deepEqual([...join.at], [0, 1], 'a point more than 12 mm away stays')
  const back = putOn(join, pos, nor); assert.ok(Math.abs(pos[0] - 0.05) < 1e-6); assert.ok(Math.abs(nor[0] - 1) < 1e-6); assert.ok(Math.abs(pos[4] - 0.049) < 1e-6); back(); assert.deepEqual([pos, nor], was)
})
test('near the line the corners of the cage go with the head mesh alone', () => {
  const points = a.points.slice(); calmNeck(points); withHead(points, () => 0.75)
  for (let o = 0; o < points.length; o += 12) { const h = points[o + 1] + 0.32 * points[o] - NECK, trunk = points[o + 3] < 0.01; assert.equal(points[o + 11], trunk && h > -6 ? 1 : trunk && h > -32 ? points[o + 11] : 0); if (trunk && h > -50) assert.ok(points[o + 7] >= 4) }
})
