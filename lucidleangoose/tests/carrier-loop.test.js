import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { loopWindow } from '../scripts/carriers/loop.mjs'
import { trial } from '../scripts/carriers/stride.mjs'
import { J } from '../src/engine/characters/gait.js'

const cast = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json', import.meta.url)))
const extremities = ['lWrist', 'rWrist', 'lAnkle', 'rAnkle', 'lToe', 'rToe']
const point = (frame, joint) => new Vector3().fromArray(frame.joints, 3 * J[joint])

test('carrier loop retains whole strides and reduces the seam across the cast', () => {
  assert.equal(cast.length, 12)
  for (const profile of cast) {
    for (const kg of [0, 10]) {
      const { series } = trial(profile, { kg, record: true })
      const { first, last } = loopWindow(series)
      const label = `${profile.name} with ${kg} kg`
      assert.ok(Number.isInteger(first) && Number.isInteger(last), label)
      assert.ok(first > 0 && last > first && last + 2 < series.length, label)
      const phase = series[last + 1].phase - series[first].phase
      const phaseStep = series[1].phase - series[0].phase
      assert.ok(phase >= 2 - phaseStep && Math.abs(phase - Math.round(phase)) <= phaseStep, label)

      const largestJump = (from, to) => Math.max(...extremities.map(joint =>
        point(series[from], joint).distanceTo(point(series[to], joint))))
      assert.ok(largestJump(last, first) < largestJump(series.length - 1, 0) / 3, label)
      assert.ok(largestJump(last + 1, first) < 0.04, label)
      for (const joint of extremities) {
        const travel = index => point(series[index + 1], joint).sub(point(series[index - 1], joint))
        const speedDifference = travel(last + 1).distanceTo(travel(first)) * 72 / 2
        assert.ok(speedDifference < 0.5, `${label}, ${joint} velocity across seam`)
      }
    }
  }
})
