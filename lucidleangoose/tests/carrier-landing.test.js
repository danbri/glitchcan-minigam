import test from 'node:test'
import assert from 'node:assert/strict'
import { cast } from '../scripts/fields/cast.mjs'
import { trial, frameBody, peakMean } from '../scripts/carriers/stride.mjs'
import { cycleLength, gaitShape, poseInto, J, JOINT_COUNT } from '../src/engine/characters/gait.js'
import { readFileSync } from 'node:fs'

const profile = cast[0]
const kg = 10
const seconds = 4
const speed = 1.15

function near(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${label}: ${actual} vs ${expected}`)
}

test('contact iteration observers preserve the walk and report resolved normal and friction impulses', () => {
  const hz = 60,
    stepsPerFrame = 10
  const baseline = trial(profile, { kg, hz, record: true })
  let substeps = 0,
    normalChanges = 0,
    frictionChanges = 0,
    attached = 0
  const bench = {
    phaseFrames: 0,
    steps: stepsPerFrame,
    attach({ person, h, steps, warm }) {
      attached++
      assert.equal(steps, stepsPerFrame)
      assert.equal(warm, hz)
      near(h, 1 / (hz * stepsPerFrame), 'solver duration')
      const { sim, body } = person
      const last = new Map()
      sim.solve.onContactIteration = (limb, it, vn, afterNormal) => {
        const previous = last.get(limb)
        assert.equal(it, previous ? previous.it + 1 : 0)
        assert.ok(limb.contact)
        const [x, y, z] = limb.lam
        const delta = y - (previous?.impulse[1] ?? 0)
        near(afterNormal - vn, limb.Kfull[4] * delta, `${limb.name} normal row velocity`)
        assert.ok(y >= 0 && Math.hypot(x, z) <= body.contact.mu * y + 1e-10)
        if (Math.abs(delta) > 1e-8) normalChanges++
        if (Math.hypot(x, z) > 1e-8) frictionChanges++
        last.set(limb, { it, impulse: [x, y, z] })
      }
      const original = sim.solve.onContactStep
      sim.solve.onContactStep = (duration) => {
        original(duration)
        near(duration, h, 'observed solver duration')
        for (const limb of sim.limbs) {
          if (!limb.contact) {
            assert.ok(!last.has(limb) && limb.force.every((force) => force === 0))
            continue
          }
          const result = last.get(limb)
          assert.equal(result.it, sim.solve.iterations - 1)
          for (let i = 0; i < 3; i++)
            near(limb.force[i] * duration, result.impulse[i], `${limb.name} final impulse`)
        }
        last.clear()
        substeps++
      }
    },
  }
  const instrumented = trial(profile, { kg, hz, record: true, bench })
  assert.equal(attached, 1)
  assert.equal(substeps, (1 + seconds) * hz * stepsPerFrame)
  assert.ok(normalChanges > 0 && frictionChanges > 0)
  assert.deepEqual(instrumented, baseline)
})

test('60, 72 and 90 Hz trials use uniform 720 Hz steps and honor quarter-frame phase shifts', () => {
  const contactHz = 720
  for (const hz of [60, 72, 90]) {
    const steps = contactHz / hz
    const options = { kg, hz, speed, record: true }
    const baseline = trial(profile, { ...options, bench: { steps } })
    let sampled = 0
    const shifted = trial(profile, {
      ...options,
      bench: {
        steps,
        phaseFrames: 0.25,
        attach({ person, h, steps: solverSteps, warm }) {
          assert.equal(solverSteps, steps)
          assert.equal(warm, hz)
          near(h, 1 / contactHz, 'uniform solver duration')
          const original = person.sim.solve.onContactStep
          person.sim.solve.onContactStep = (duration) => {
            original(duration)
            near(duration, 1 / contactHz, 'observed uniform solver duration')
            sampled++
          }
        },
      },
    })
    assert.equal(sampled, (1 + seconds) * contactHz)
    const phaseDelta = (0.25 * speed) / (hz * cycleLength(shifted.body, speed))
    for (const run of [baseline, shifted]) {
      assert.equal(run.report.samples, seconds * contactHz)
      assert.equal(run.series.length, seconds * hz)
      near(run.report.impulse.residual, 0, 'vertical impulse balance')
    }
    shifted.series.forEach((row, i) =>
      near(row.phase - baseline.series[i].phase, phaseDelta, 'quarter-frame phase offset'),
    )
  }
})
test('matching the landing speed leaves stance and the first three quarters of the swing alone', () => {
  const b = frameBody(profile)
  const { Lc, beta } = gaitShape(b, speed)
  const at = (phase, enabled) => {
    const actor = enabled ? { ...b, swingEdge: { land: 0.25 } } : b
    return poseInto(new Float64Array(JOINT_COUNT * 3), actor, { phase, speed, walk: 1, t: 0 })[
      J.lAnkle * 3 + 2
    ]
  }
  for (const p of [0, 0.02, 0.3, beta, beta + (1 - beta) * 0.6, beta + (1 - beta) * 0.75, 1])
    near(at(p, false), at(p, true))
  const dt = 1e-6
  const delta = (dt * speed) / Lc
  const v = (enabled) => (at(1, enabled) - at(1 - delta, enabled)) / dt
  assert.ok(Math.abs(v(false)) < 1e-3)
  assert.ok(Math.abs(v(true) + speed) < 1e-3)
  assert.ok(Math.abs((at(1 + delta, true) - at(1, true)) / dt + speed) < 1e-3)
  for (const bench of [{ steps: 0 }, { steps: 2.5 }, { phaseFrames: NaN }])
    assert.throws(() => trial(profile, { bench }), RangeError)
})

test('the published plate pairs the same contact history and integrates each 50 ms strip', () => {
  const plate = JSON.parse(
    readFileSync(new URL('../docs/studies/05-figures/landing.json', import.meta.url)),
  )
  const [base, held, brake] = plate.cases
  assert.equal(base.history, held.history)
  assert.equal(base.entry, held.entry)
  assert.notEqual(base.entry, brake.entry)
  const start = plate.change - plate.first
  assert.deepEqual(base.samples.slice(0, start), held.samples.slice(0, start))
  assert.ok(held.samples.slice(start, plate.release - plate.first).every((row) => row.index === 1))
  for (const take of plate.cases) {
    const force = take.samples.map((s) => s.leftN + s.rightN)
    const n = 0.05 * plate.physicsHz
    assert.equal(force.length, plate.count)
    assert.ok(Math.abs(peakMean(force, 1 / plate.physicsHz) - take.peak50N) < 2e-6)
    const integral = force.slice(take.windowStart, take.windowStart + n).reduce((a, b) => a + b, 0) / n
    assert.ok(Math.abs(integral - take.peak50N) < 2e-6)
    assert.ok(Math.abs(Math.max(...force) - take.peak.totalN) < 2e-6)
    const last = take.peak.rows.at(-1)
    assert.ok(Math.abs(last.impulse[1] * plate.physicsHz - take.peak.leftN) < 0.001)
  }
})
