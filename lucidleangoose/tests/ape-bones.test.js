import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { limbIndex, measureBones } from '../scripts/ape-bones.mjs'
import { trialBody, fitTrial } from '../scripts/ape-fit.mjs'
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

test('the shared fit preserves the length sum and moving the attachments restores standing support', () => {
  const baseline = trialBody('current')
  const sum = ({ upper, forearm, thigh, shin }) => upper + forearm + thigh + shin
  const straight = l => l.attach[1] - l.segments[0].length - l.segments[1].length
  for (const mode of ['arms', 'share', 'roots']) {
    const body = trialBody(mode)
    const lengths = limbIndex(body)
    assert.ok(Math.abs(lengths.index - 116) < 1e-9)
    if (mode !== 'arms') assert.ok(Math.abs(sum(lengths) - sum(limbIndex(baseline))) < 1e-9)
    if (mode === 'roots') for (const l of body.limbs) {
      const before = baseline.limbs.find(other => other.name === l.name)
      assert.ok(Math.abs(straight(l) - straight(before)) < 1e-9)
    }
    const trial = fitTrial(mode)
    assert.ok(Math.abs(trial.meanBW - 1) < 0.01)
    assert.equal(trial.samples, 720)
    if (mode === 'roots') {
      assert.equal(trial.bothHands, trial.samples)
      assert.ok(Math.abs(trial.handShare - 0.464) < 0.005)
    } else assert.equal(trial.handsLoaded, 0)
  }
  assert.deepEqual(trialBody('current'), baseline)
})
