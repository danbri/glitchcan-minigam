import test from 'node:test'
import assert from 'node:assert/strict'
import { apePace } from '../src/worlds/crumb-ape-body.js'
import { cases } from '../scripts/ape-release.mjs'
import { reserveCases } from '../scripts/ape-reserve.mjs'

const speeds = [1.2, 1.42, 1.64, 1.86]
const phases = [3 / 32, 7 / 16, 25 / 32]
const rates = [60, 72, 90]

test('the reserve has a deterministic pair of hands for each speed, phase and rate', () => {
  const rows = reserveCases()
  assert.equal(rows.length, 72)
  assert.deepEqual(reserveCases(), rows)
  for (const top of speeds) for (const hz of rates) for (const phase of phases) {
    const pair = rows.filter(r => r.top === top && r.hz === hz && r.phase === phase)
    assert.deepEqual(pair, [{ top, phase, side: -1, hz }, { top, phase, side: 1, hz }])
  }
})

test('the reserve uses new speeds and phases with distinct rounded walking frames', () => {
  const existing = cases()
  const existingSpeeds = new Set(existing.map(r => r.top))
  const existingPhases = new Set(existing.map(r => r.phase))
  for (const top of speeds) {
    assert.ok(top >= 1.1 && top <= 2 && !existingSpeeds.has(top))
    const { stride } = apePace({}, top)
    for (const hz of rates) {
      const frame = phase => Math.round(phase * hz * stride / top)
      const existingFrames = new Set([...existingPhases].map(frame))
      assert.equal(new Set(phases.map(frame)).size, phases.length)
      for (const phase of phases) {
        assert.ok(phase > 0 && phase < 1 && !existingPhases.has(phase))
        assert.ok(!existingFrames.has(frame(phase)), `Walking frame repeats at ${top}, ${hz} Hz, phase ${phase}`)
      }
    }
  }
})
