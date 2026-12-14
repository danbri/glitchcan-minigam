import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { packBounds, packPrimitive } from '../src/engine/field-portable.js'
import { sampleField } from '../src/engine/field-sample.js'
import { applyFlightPose } from '../src/worlds/flight-pose.js'
import { gait } from '../src/worlds/gait.js'
import squibb from '../public/dragon/squibb.json' with { type: 'json' }

test('Portable intervals enclose the full moving wing and its smooth joins with less empty space', () => {
  const program = compileField({ ...squibb, root: { type: 'ref', id: 'Wings' } })
  const record = new Float32Array(24)
  const area = (a, b, c) => a * b + b * c + c * a
  const axis = new Vector3()
  let before = 0,
    after = 0
  for (const flap of [null, -1.2, 0, 1.2]) {
    const state = { ...squibb.channels, ...gait(0.2) }
    if (flap !== null) applyFlightPose(state, { tail: Array(14) }, { air: 1, power: 1, flap })
    program.update(state)
    for (const group of program.groups) {
      packBounds(group, record, 0)
      const { x, y, z } = group.bounds.getSize(new Vector3())
      before += area(x, y, z)
      after += area(record[4] - record[0], record[5] - record[1], record[6] - record[2])
      for (let j = 0; j < 3; j++) {
        axis.fromArray(record, 12 + j * 4)
        assert.ok(Math.abs(axis.lengthSq() - 1) < 1e-6)
        for (const { a, b, c, size } of group.shapes) {
          if (!a) continue
          const check = (point, radius) => {
            const d = axis.dot(point)
            const padding = radius + group.margin - 1e-5
            assert.ok(d - padding >= record[j] && d + padding <= record[j + 4])
          }
          check(a, size.x)
          check(b, c ? size.y : size.z)
          if (c) check(c, size.z)
        }
      }
    }
  }
  assert.ok(after < before * 0.7)
})

test('Packed cone distance matches CPU field queries at caps, flanks and collapsed tips', () => {
  const data = new Float32Array(24)
  for (const [end, r1, r2] of [
    [[1, 2, 3], 0.4, 0.3],
    [[3, 0, 1], 0.1, 1],
    [[0, 0, 0], 0.2, 1],
    [[0, 0.1, 0], 1, 0.2],
    [[0, 0, 1], 0.3, 0.3],
  ]) {
    const p = compileField({
      fieldVersion: 1,
      root: { type: 'taper', params: { start: [0, 0, 0], end, r1, r2 } },
    })
    packPrimitive(p.groups[0].shapes[0], data, 0)
    const axis = new Vector3().fromArray(data, 16)
    const center = new Vector3().fromArray(data)
    for (let i = -5; i < 16; i++) {
      const point = new Vector3().fromArray(end).multiplyScalar(i / 10)
      point.x += Math.sin(i / 2)
      const v = point.clone().sub(center)
      const height = v.dot(axis)
      const radius = v.clone().addScaledVector(axis, -height).length()
      const u = Math.max(data[21], Math.min(data[22], height - radius * data[20]))
      const d = v.addScaledVector(axis, -u).length() - (data[23] - u * data[19])
      assert.ok(Math.abs(d - sampleField(p, point)) < 1e-6)
    }
  }
})
