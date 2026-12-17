import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHingeTendon, hingeAnchors } from '../src/engine/characters/hinge-tendon.js'
import { hipBody } from '../scripts/ape-levers.mjs'
import { routeTrial, tendonSpec } from '../scripts/ape-routes.mjs'
const read = (name) =>
  JSON.parse(readFileSync(new URL('../docs/studies/05-figures/' + name + '.json', import.meta.url)))
const data = read('ape-routes')
const body = hipBody('flexor')

test('rejecting a crossing or coincident pose preserves the last valid curve', () => {
  const path = createHingeTendon({ origin: [0, 2, 0], insertion: [0, 2, 0], radius: 1, sign: 1 })
  const state = path.solve(-1)
  const before = { ...state }
  const end = path.point(1, [])
  assert.throws(() => path.solve(0), /Coincident/)
  assert.throws(() => path.solve(1), /seam/)
  assert.deepEqual(path.point(1, []), end)
  assert.deepEqual(state, before)
})
const near = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) < epsilon, a + ' versus ' + b)
const specs = ['vasL', 'vasR', 'fflL', 'fflR', 'fexL', 'fexR'].map((id) => tendonSpec(body, id))

test('the three routed muscles match minus the length derivative and the insertion force, on both sides', () => {
  for (const spec of specs) {
    const route = createHingeTendon(spec)
    const stats = data.totals[spec.id.slice(0, -1)]
    const lo = Math.min(spec.lo, stats.qMin),
      hi = Math.max(spec.hi, stats.qMax)
    const h = 1e-6
    let free = false,
      contact = false
    for (let i = 0; i <= 250; i++) {
      const q = lo + ((hi - lo) * i) / 250
      const plus = route.solve(q + h).length,
        minus = route.solve(q - h).length
      const state = route.solve(q)
      assert.ok(state.arm * spec.sign > 0)
      near(state.arm, (minus - plus) / (2 * h))
      const [x, y, z] = route.point(1, [])
      const [a, b, c] = route.point(1 - 1e-4, [])
      near(state.arm, (z * (b - y) - y * (c - z)) / Math.hypot(a - x, b - y, c - z))
      assert.ok(state.length >= state.directLength - 1e-10)
      if (state.arc > 0) {
        contact = true
        assert.ok(state.exit > state.enter && state.enter > 0 && state.exit < 1)
        for (const t of [state.enter, (state.enter + state.exit) / 2, state.exit]) {
          const [, u, v] = route.point(t, [])
          near(Math.hypot(u, v), spec.radius)
        }
      } else {
        free = true
        assert.equal(state.arm, state.directArm)
        assert.equal(state.length, state.directLength)
      }
      for (let j = 0; j <= 32; j++) {
        const [, u, v] = route.point(j / 32, [])
        assert.ok(Math.hypot(u, v) >= spec.radius - 1e-10)
      }
    }
    assert.ok(free && contact)
  }
})

test('wrap releases smoothly and the path stays on the selected side through deep flexion', () => {
  for (const spec of specs) {
    const route = createHingeTendon(spec)
    const {
      origin: [, y, z],
      insertion: [, v, w],
      radius: r,
      sign,
    } = spec
    const threshold =
      Math.atan2(w, v) -
      Math.atan2(z, y) -
      sign * (Math.acos(r / Math.hypot(y, z)) + Math.acos(r / Math.hypot(v, w)))
    const a = { ...route.solve(threshold - sign * 1e-8) }
    const b = route.solve(threshold + sign * 1e-8)
    assert.ok(a.arc > 0 && b.arc === 0)
    near(a.arm, b.arm)
    near(a.length, b.length)
    const p = route.solve(sign > 0 ? spec.lo : spec.hi)
    assert.ok(p.directArm * sign < 0 && p.arm * sign > 0)
    const id = route.point(0, [])
    assert.equal(id, route.point(0, id))
    assert.deepEqual(
      id,
      spec.origin.map((x) => (x === 0 ? 0 : x)),
    )
    assert.equal(p, route.solve(spec.lo))
  }
})

test('the preset drive radius is physically out of reach at the knee and cannot be used as its guide', () => {
  const k = specs[0]
  assert.throws(() => createHingeTendon({ ...k, radius: k.motor }), /outside/)
  const route = createHingeTendon(k)
  assert.throws(() => route.point(0.5, []))
  assert.throws(() => route.solve(NaN))
  assert.throws(() => route.solve(8))
  assert.throws(() => createHingeTendon({ ...k, sign: 0 }))
  assert.throws(
    () =>
      hingeAnchors(
        body.limbs[0],
        body.muscles.find((m) => m.name === 'deltR'),
      ),
    /adjacent/,
  )
})

test('all measured reversals reproduce the straight reference and none remain on the guided paths', () => {
  const original = read('ape-levers').audit.flexor
  assert.equal(data.trials.length, 21)
  for (const [name, r] of Object.entries(data.totals)) {
    assert.equal(r.samples, 9324)
    assert.equal(r.reversed, original[name].direct.reversed)
    near(r.directMin, original[name].direct.min, 0.0001)
    assert.ok(r.maxError < 1e-7 && r.routedMin > 0 && r.wrapped > 0)
    assert.equal(r.after, 0)
    assert.ok(r.reversed > r.reversedBeyond)
  }
  const fresh = routeTrial(3.1, 72)
  const saved = data.trials.find((row) => row.speed === 3.1 && row.hz === 72)
  for (const [joint, points] of Object.entries(fresh.trace)) {
    assert.equal(points.length, 216)
    for (const [i, q] of points.entries()) near(q, saved.trace[joint][i])
  }
  assert.equal(data.totals.vas.beyond, 0)
  assert.ok(fresh.sample.ffl.beyond > 0)
})

test('all 126 replays reconstruct the counts and the links to the weakest pull', () => {
  for (const [name, totals] of Object.entries(data.totals)) {
    let worst,
      min = Infinity,
      frames = 0,
      reversed = 0,
      beyond = 0
    for (const [side, profiles] of [
      ['L', data.left],
      ['R', data.profiles],
    ]) {
      const spec = profiles[name],
        route = createHingeTendon(spec)
      for (const { speed, hz, trace } of data.trials) {
        const angles = trace[spec.joint]
        assert.equal(angles.length, hz * 3)
        for (const [frame, q] of angles.entries()) {
          const state = route.solve(q)
          const direct = spec.sign * state.directArm * 1000
          if (direct <= 0) reversed++
          if (q < spec.lo || q > spec.hi) beyond++
          if (direct < min) {
            min = direct
            worst = { speed, hz, side, frame }
          }
          assert.ok(state.arm * spec.sign > 0)
          frames++
        }
      }
    }
    assert.equal(frames, totals.samples)
    assert.equal(reversed, totals.reversed)
    assert.equal(beyond, totals.beyond)
    assert.deepEqual(worst, totals.worst)
    near(min, totals.directMin, 0.00001)
  }
})
