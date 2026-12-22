import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { sampleField } from '../../../src/engine/field-sample.js'
import { settler } from './settlers.js'

const kinds = ['coat', 'android', 'suit']
const shapes = (program) => program.visibleGroups.flatMap((g) => g.shapes)

test('Each settler draws only the parts it wears, with a seeded palette', () => {
  const [coat, android, suit] = kinds.map((kind) => shapes(settler(kind, 0).program))
  const has = (list, part) => list.some((s) => s.layerId === '/' + part)
  assert.ok(has(coat, 'Scarf') && has(coat, 'Face') && has(coat, 'Skirt'))
  assert.ok(!has(coat, 'ShellHead') && !has(coat, 'Bubble'))
  assert.ok(has(android, 'Halo') && has(android, 'Slit') && !has(android, 'Head'))
  assert.ok(has(suit, 'Bubble') && has(suit, 'Pack') && !has(suit, 'Scarf'))
  const colour = (seed) =>
    shapes(settler('coat', seed).program).find((s) => s.layerId === '/Skirt').color
  assert.deepEqual(colour(1), colour(1))
  assert.notDeepEqual(colour(1), colour(2))
})

test('Conversation turns the head and leaves both shoes planted on the surface', () => {
  for (const kind of kinds)
    for (const seed of [0, 1, 7, 13]) {
      const { program, pose } = settler(kind, seed)
      const rest = structuredClone(program.signals)
      for (let n = 0; n < 24; n++) {
        const t = 0.71 * n
        const yaw = 0.78 * Math.cos(t)
        pose(t, yaw, 0.5 + 0.5 * Math.sin(t))
        const s = program.signals
        assert.ok(Math.abs((s.capTurn[1] * Math.PI) / 180 - yaw) < 1e-7)
        for (const side of ['l', 'r']) {
          assert.deepEqual(s[side + 'Heel'], rest[side + 'Heel'])
          const toe = s[side + 'Toe']
          assert.deepEqual(toe, rest[side + 'Toe'])
          const ground = new Vector3(toe[0], 0, toe[2])
          assert.ok(Math.abs(sampleField(program, ground)) < 1e-6)
        }
      }
      assert.notDeepEqual(program.signals.chest, rest.chest)
    }
})
