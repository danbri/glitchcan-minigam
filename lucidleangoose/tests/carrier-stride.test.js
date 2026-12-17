import test from 'node:test'
import assert from 'node:assert/strict'
import { frameBody, peakMean, trial } from '../scripts/carriers/stride.mjs'
import { cast } from '../scripts/fields/cast.mjs'
import { cycleLength, JOINT_COUNT } from '../src/engine/characters/gait.js'
import { bipedBody } from '../src/engine/characters/person-body.js'

const profile = cast[0]
const duration = 4
const gravity = 9.81

function near(actual, expected, label = 'measurement') {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${label}: ${actual} vs ${expected}`)
}

test('stature sets the frame and the walk rejects invalid inputs', () => {
  const scale = 1.12
  const original = frameBody(profile)
  const taller = frameBody({ ...profile, height: scale * profile.height })
  assert.equal(original.H, profile.height)
  near(original.shoulderW, profile.frame.shoulders * profile.height)
  near(original.hipW, profile.frame.hips * profile.height)
  for (const key of ['H', 'hipW', 'shoulderW', 'leg']) near(taller[key], scale * original[key], key)
  for (const height of [0, -1, Infinity, NaN]) {
    assert.throws(() => frameBody({ ...profile, height }), RangeError)
  }
  for (const options of [
    { hz: 75 },
    { kg: -1 },
    { kg: Infinity },
    { speed: 0 },
    { speed: -1 },
    { speed: NaN },
    { speed: Infinity },
    { strength: 0 },
    { strength: Infinity },
  ]) {
    assert.throws(() => trial(profile, options), RangeError)
  }
})

test('arm capacity changes elbow limits without changing stature, support mass, or load input', () => {
  const base = bipedBody(frameBody(profile)),
    weak = bipedBody(frameBody(profile, 0.5))
  assert.deepEqual(weak.trunk, base.trunk)
  assert.deepEqual(weak.limbs, base.limbs)
  for (const name of ['bicL', 'bicR', 'triL', 'triR']) {
    const muscle = base.muscles.find((m) => m.name === name)
    assert.equal(weak.muscles.find((m) => m.name === name).fmax, muscle.fmax * 0.5)
  }
  assert.deepEqual(
    weak.muscles.filter((m) => m.joint.startsWith('hind')),
    base.muscles.filter((m) => m.joint.startsWith('hind')),
  )
  const standard = trial(profile).report,
    reduced = trial(profile, { strength: 0.5 }).report
  assert.equal(reduced.mass, standard.mass)
  assert.equal(reduced.impulse.palms, standard.impulse.palms)
  assert.ok(reduced.elbowLimit > standard.elbowLimit)
  assert.ok(reduced.handHeight < standard.handHeight)
})

test('cast I–IV have identical recorded walks under the same load and arm capacity', () => {
  const firstRow = cast.slice(0, 4)
  assert.deepEqual(
    firstRow.map((p) => p.name),
    ['I', 'II', 'III', 'IV'],
  )
  assert.notDeepEqual(firstRow[0].tissue, firstRow[1].tissue)
  const reference = trial(firstRow[0], { record: true })
  for (const other of firstRow.slice(1))
    assert.deepEqual(trial(other, { record: true }), reference, other.name)
  const control = trial(firstRow[0], { kg: 0 })
  assert.equal(control.series, null)
  assert.equal(control.report.impulse.palms, 0)
  assert.ok(control.report.groundN < reference.report.groundN)
})

test('60, 72 and 90 Hz records span the same walk with alternating stance and balanced impulses', () => {
  const kg = 5,
    speed = 1.15
  for (const hz of [60, 72, 90]) {
    const { body, report, series } = trial(profile, { hz, kg, speed, record: true })
    const dt = 1 / hz,
      phaseStep = (speed * dt) / cycleLength(body, speed)
    const substeps = Math.ceil(dt / bipedBody(body).substeps)
    assert.equal(series.length, duration * hz)
    assert.equal(report.samples, duration * hz * substeps)
    const areas = [0, 0]
    for (const [i, row] of series.entries()) {
      near(row.phase, body.phase0 + (hz + i + 1) * phaseStep, 'recorded phase')
      assert.equal(row.joints.length, JOINT_COUNT * 3)
      assert.ok(row.joints.every(Number.isFinite))
      assert.equal(row.tips.length, 2)
      assert.ok(row.tips.every((tip) => tip.length === 3 && tip.every(Number.isFinite)))
      assert.ok(row.left >= 0 && row.right >= 0 && row.activation >= 0 && row.activation <= 1)
      areas[0] += row.left * dt
      areas[1] += row.right * dt
    }
    assert.notEqual(series[0].joints, series.at(-1).joints)
    const {
      left,
      right,
      gravity: weight,
      palms,
      damping,
      other,
      reset,
      delta,
      residual,
    } = report.impulse
    near(left, areas[0], 'left ground impulse')
    near(right, areas[1], 'right ground impulse')
    near(weight, -report.mass * gravity * duration, 'gravity impulse')
    near(palms, -kg * gravity * duration, 'palm impulse')
    near(report.groundN, (left + right) / duration, 'mean ground reaction')
    near(delta, weight + palms + left + right + damping + other + reset, 'vertical momentum change')
    near(residual, 0)
    assert.ok(left > 0 && right > 0 && report.changes >= 4)
    assert.equal(report.falls, 0)
    assert.equal(report.assist, 0)
    assert.equal(report.airborneMs, 0)
    assert.ok(report.singleMs > 0 && report.singleMs < duration * 1000)
    assert.ok(report.peakN >= report.peak50N && report.peak50N > report.groundN)
  }
})

test('peakMean integrates full windows and checks both orientations of fractional windows', () => {
  near(peakMean([1, 9, 3, 1], 1, 2), 6)
  near(peakMean([8, 4, 1], 1, 1.5), 20 / 3)
  near(peakMean([1, 4, 8], 1, 1.5), 20 / 3)
  near(peakMean([-4, -2, -6], 1, 2), -3)
  near(peakMean([2, 4], 0.025), 3)
  for (const [dt, window] of [
    [0, 1],
    [-1, -1],
    [1, 0],
    [1, 0.5],
    [1, 3],
    [NaN, 2],
    [1, Infinity],
  ]) {
    assert.throws(() => peakMean([1, 2], dt, window), RangeError)
  }
})
