import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rookModel } from '../src/worlds/rook-model.js'

test('Rook LODs share the beak, tail and tips throughout the wingbeat', () => {
  for (let step = 0; step <= 16; step++) {
    const phase = (step * Math.PI) / 8
    let reach
    for (const detail of [0, 1, 2]) {
      const g = rookModel(detail, phase)
      const { position, color, normal } = g.attributes
      assert.equal(g.index.count / 3, [6, 30, 250][detail])
      for (const attr of [position, color, normal]) {
        assert.equal(attr.count, position.count)
        assert.ok(attr.array.every(Number.isFinite))
      }
      g.computeBoundingBox()
      const { min, max } = g.boundingBox
      assert.ok(Math.abs(max.z - 0.235) < 1e-6 && Math.abs(min.z + 0.251) < 1e-6)
      assert.equal(-min.x, max.x)
      if (!detail) reach = max.x
      assert.equal(max.x, reach)
      if (step === 0) assert.equal(max.x - min.x, 1)
      if (step === 4) assert.ok(max.y > 0.35 && min.y > -0.08)
      if (step === 12) assert.ok(min.y < -0.35 && max.y < 0.08)
      g.dispose()
    }
  }
})
