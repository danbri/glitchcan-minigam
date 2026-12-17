// Compare a single loaded left-foot strike. No animation interpolation:
// one sample for each force solve, at the pose before integration.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { cast } from '../fields/cast.mjs'
import { trial, peakMean } from './stride.mjs'

const profile = cast[0],
  hz = 60,
  physicsHz = 600,
  speed = 1.15,
  kg = 10
const first = 2760,
  count = 120,
  change = 2811,
  release = 2850
const settings = { hz, speed, kg }
const stamp = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex')
const names = ['heel', 'middle', 'ball']
const scenario = (mode) => {
  const samples = [],
    prefix = []
  let entry,
    peak,
    high = -Infinity,
    rows = [],
    history
  const bench = {
    attach({ body, person, h }) {
      assert.ok(Math.abs(h - 1 / physicsHz) < 1e-12)
      const { sim } = person,
        solve = sim.solve,
        left = sim.limb('hindL'),
        right = sim.limb('hindR')
      if (mode === 'brake') body.swingEdge = { land: 0.25, lift: 0 }
      // Clone the left sole before touching its selection preference.
      // The right may share the same table. The geometry never changes.
      if (mode === 'middle') left.sole = left.sole.map((p) => ({ ...p }))
      const offsets = left.sole.map(({ length, offset }) => [
        0,
        -length * Math.cos(offset),
        length * Math.sin(offset),
      ])
      const score = left.sole[1].prefer
      const prev = solve.onContactStep
      let tick = 0,
        before,
        after
      solve.onPadVelocity = (limb, prior, x, y, z) => {
        if (limb !== left || tick < first || tick >= first + count) return
        if (prior) before = [x, y, z]
        else after = [x, y, z]
      }
      solve.onContactIteration = (limb, it, vn, afterNormal) => {
        if (limb !== left || tick < first || tick >= first + count) return
        const [x, y, z] = limb.lam,
          K = limb.Kfull,
          last = rows[it - 1]
        const dv = K[3] * (x - (last?.impulse[0] ?? 0)) + K[5] * (z - (last?.impulse[2] ?? 0))
        rows.push({
          iteration: it + 1,
          normalIn: vn,
          normalAfterPush: afterNormal,
          normalAfterFriction: afterNormal + dv,
          impulse: [x, y, z],
        })
      }
      solve.onContactStep = (dt) => {
        prev(dt)
        const l = left.force[1],
          r = right.force[1]
        if (tick < change) prefix.push(l, r)
        if (tick >= first && tick < first + count) {
          // The virtual belt moves backward at speed. Undo that motion
          // with a common origin for all takes. The visible pad centres
          // sit one radius above their contacts. Report signed gaps.
          const xy = (pt, dy = 0) => [(pt[2] + (tick - change) * h * speed) * 1000, (pt[1] - dy) * 1000]
          const pads = offsets.map((o) =>
            xy(sim.segmentPoint(left.name, 2, 0, o), left.support + left.radius),
          )
          const knee = xy(sim.trunkPoint(left.points[1]))
          const ankle = xy(sim.trunkPoint(left.points[2]))
          assert.ok(Math.abs(pads[left.soleIdx][1] + left.pen * 1000) < 1e-7)
          const sample = {
            leftN: l,
            rightN: r,
            knee,
            ankle,
            pads,
            index: left.soleIdx,
            phase: left.phase,
            candidate: !!left.contact,
            stance: !!left.stanceOn,
            slide: left.sliding,
            normalIn: before?.[1] ?? null,
            normalOut: after?.[1] ?? null,
          }
          samples.push(sample)
          if (l + r > high) {
            high = l + r
            peak = {
              tick,
              index: tick - first,
              totalN: high,
              leftN: l,
              rightN: r,
              sole: names[left.soleIdx],
              relativeIn: before,
              relativeOut: after,
              K: left.contact ? [...left.Kfull] : null,
              rows,
            }
          }
          rows = []
          before = after = null
        }
        tick++
        if (tick === change) {
          // A fresh deterministic replay to this point. Verify the actual
          // left/right force history and the outgoing state of this step.
          history = stamp(prefix)
          entry = stamp({
            trunk: sim.trunk,
            joints: sim.joints.map((j) => [j.angle, j.rate, j.torque, j.external]),
            muscles: sim.muscles.map((m) => [m.a, m.u, m.force]),
            feet: [left, right].map((l) => [
              l.soleIdx,
              l.phase,
              l.end,
              l.endV,
              l.contact,
              l.force,
              l.lam,
            ]),
          })
        }
        if (mode === 'middle' && (tick === change || tick === release))
          left.sole[1].prefer = score + (tick === change ? 0.1 : 0)
      }
    },
  }
  const { report } = trial(profile, { ...settings, bench })
  assert.equal(samples.length, count)
  assert.equal(report.falls, 0)
  const force = samples.map((r) => r.leftN + r.rightN)
  const peak50N = peakMean(force, 1 / physicsHz)
  const window = physicsHz * 0.05
  let start = 0,
    best = -Infinity
  for (let i = 0; i + window <= count; i++) {
    let sum = 0
    for (let j = i; j < i + window; j++) sum += force[j]
    if (sum > best) {
      best = sum
      start = i
    }
  }
  assert.ok(Math.abs(best / window - peak50N) < 1e-7)
  const mean = (key) => samples.slice(start, start + window).reduce((sum, r) => sum + r[key], 0) / window
  return {
    mode,
    history,
    entry,
    peak,
    peak50N,
    windowStart: start,
    leftMeanN: mean('leftN'),
    rightMeanN: mean('rightN'),
    fullPeak50N: report.peak50N,
    samples,
  }
}
const cases = ['current', 'middle', 'brake'].map(scenario)
const [base, held] = cases
assert.equal(base.history, held.history)
assert.equal(base.entry, held.entry)
assert.deepEqual(base.samples.slice(0, change - first), held.samples.slice(0, change - first))
assert.ok(held.samples.slice(change - first, release - first).every((s) => s.index === 1))
const sweep = []
for (const hz of [60, 72, 90]) {
  for (const steps of [undefined, 720 / hz]) {
    for (const phaseFrames of [0, 0.25, 0.5, 0.75]) {
      const { report: r } = trial(profile, { ...settings, hz, bench: { steps, phaseFrames } })
      sweep.push({
        hz,
        substepsPerSecond: r.samples / 4,
        phaseFrames,
        peak50N: r.peak50N,
        peakN: r.peakN,
        groundN: r.groundN,
      })
    }
  }
}
const data = {
  profile: profile.name,
  hz,
  physicsHz,
  speed,
  kg,
  first,
  count,
  change,
  release,
  units:
    'SI except (forward, height) in mm. Zero ground height. Time is the start of each solve, including the one-second warm-up.',
  cases,
  sweep,
}
for (const c of cases) {
  const { tick, totalN, sole } = c.peak
  console.log(c.mode, {
    tick,
    totalN,
    sole,
    windowN: c.peak50N,
    left: c.leftMeanN,
    right: c.rightMeanN,
    walkN: c.fullPeak50N,
  })
}
writeFileSync(
  new URL('../../docs/studies/05-figures/landing.json', import.meta.url),
  JSON.stringify(data, (_, x) => {
    if (typeof x !== 'number') return x
    assert.ok(Number.isFinite(x))
    return +x.toFixed(6)
  }) + '\n',
)
