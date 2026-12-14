import test from 'node:test'
import assert from 'node:assert/strict'
import { compileField } from '../src/engine/field-program.js'
import { scalarOps } from '../src/engine/lucid-rig.js'

test('Specialized field operations broadcast edited channels like scalarOps', () => {
  const v = (name) => ({ var: name })
  const cases = [
    [1, 3, 0.4],
    [[1, 2, 3], -2, 0.3],
    [4, [-1, 0, 1], [0, 1, 0.1]],
    [
      [-0.5, 0.2, 0.6],
      [1, 2, 3],
      [0.4, 0.5, 0.6],
    ],
    [2, -3, 0.25],
  ]
  for (const op of ['add', 'sub', 'mul', 'mix', 'lerp']) {
    const args = ['a', 'b', 't'].slice(0, op === 'mix' || op === 'lerp' ? 3 : 2)
    const p = compileField({
      fieldVersion: 1,
      channels: { a: 0, b: 0, t: 0 },
      root: { type: 'sphere', params: { r: 1 }, material: { color: { expr: op, args: args.map(v) } } },
    })
    const shape = p.groups[0].shapes[0]
    for (const [a, b, t] of cases) {
      const channels = { a, b, t }
      const expected = [0, 1, 2].map((i) =>
        scalarOps[op](...args.map((k) => (Array.isArray(channels[k]) ? channels[k][i] : channels[k]))),
      )
      p.update(channels)
      assert.deepEqual(shape.color.toArray(), expected)
    }
    assert.throws(() => p.update({ a: [0, NaN, 0] }), /finite/)
  }
})

test('Fixed template frames follow live ancestors, and snapshots cannot alter constants', () => {
  const samples = new Map()
  const translation = [1, 0, 0]
  const p = compileField(
    {
      fieldVersion: 1,
      channels: { position: [0, 0, 0], tint: [0.2, 0.4, 0.6] },
      defs: {
        joint: {
          type: 'sphere',
          params: { r: 1 },
          transform: { translate: { var: 'offset' } },
          material: { color: { var: 'tint' } },
        },
      },
      root: {
        type: 'ref',
        id: 'joint',
        params: { offset: translation },
        transform: { translate: { var: 'position' } },
      },
    },
    { samples },
  )
  const marker = p.groups[0].shapes[0]
  assert.deepEqual(marker.center.toArray(), [1, 0, 0])
  translation[0] = 42
  samples.get('joint')().offset[0] = 20
  const position = [2, 4, 6]
  p.update({ position })
  assert.deepEqual(marker.center.toArray(), [3, 4, 6])
  position[0] = 3
  p.update({ tint: [1, 0, 0] })
  assert.deepEqual(marker.center.toArray(), [4, 4, 6])
  assert.deepEqual(marker.color.toArray(), [1, 0, 0])
  assert.deepEqual(samples.get('joint')().offset, [1, 0, 0])
})
