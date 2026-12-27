import test from 'node:test'
import assert from 'node:assert/strict'
import { person } from '../src/engine/characters/muscle-body/model.js'
import { createPerson } from '../src/engine/characters/muscle-body/solve.js'
import { roomsWGSL, table } from '../src/engine/characters/muscle-body/solve-gpu.js'
import { packPaths, PATH_WORDS } from '../src/engine/characters/muscle-body/paths-gpu.js'

test('GPU path table round trip and specialization of the factor pass', () => {
  const s = createPerson(person(), { anatomical: true })
  const packed = packPaths(s)
  assert.equal(packed.length, PATH_WORDS)
  assert.ok(packed.every(Number.isFinite))
  s.network.paths.forEach(({ peak, segments }, i) => {
    assert.equal(packed[28*i], peak)
    segments.forEach((seg, k) => {
      const at = 28*i + 4 + k*12
      const tag = packed[at+7]
      assert.equal(packed[at+3], seg.parent)
      assert.equal(tag & 31, seg.child)
      assert.equal((tag >> 5) & 31, seg.first)
      assert.equal((tag >> 10) & 3, seg.count)
      assert.equal(tag >> 12, +seg.ulna)
      assert.equal(packed[at+8], Math.fround(seg.wrap?.r ?? 0))
    })
  })
  const options = { people: 1, things: 0, shapes: 1, most: 48 }
  const legacy = roomsWGSL(options)
  const strict = roomsWGSL({ ...options, pathBase: table(s.model).length / 4 })
  assert.ok(!legacy.includes('recruitPaths();') && legacy.includes('P[me].drive[m]'))
  assert.ok(strict.includes('recruitPaths();') && strict.includes('tq=routedTorque[j]'))
  assert.ok(!strict.includes('P[me].drive[m]') && !strict.includes('gf*fv/peak'))
})
