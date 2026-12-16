import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { limbIndex, measureBones } from '../scripts/ape-bones.mjs'
import { crumbleBody } from '../src/worlds/crumble-c-body.js'

const read = (name) =>
  JSON.parse(readFileSync(new URL('../docs/studies/05-figures/' + name + '.json', import.meta.url)))

test('the Crumb diagram comes from the street rig and excludes hands and feet', () => {
  const doc = read('ape')
  const measurements = measureBones(doc)
  const { lengths, rise, arm } = measurements
  const saved = read('ape-bones')
  assert.deepEqual(lengths, saved.lengths)
  assert.ok(Math.abs(limbIndex(crumbleBody).index - lengths.index) < 1e-9)
  for (const l of doc.physics.anatomy.limbs) l.segments[2].length *= 2
  assert.deepEqual(limbIndex(doc.physics.anatomy), lengths)
  assert.ok(Math.abs(arm[2][1] - saved.arm[2][1]) < 1e-6)
  assert.ok(Math.abs(rise - saved.rise) < 1e-6)
  assert.ok(Math.abs(rise - 0.245) < 0.001)
})
