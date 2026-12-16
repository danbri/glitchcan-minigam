// The muscle wing on every Squibb a driver flies (the patrol, the rooftop stand): dragon.js squibbDrivenWings on
// squibb-body.js / wing.js; the body's pitch from the model's lift arm (squibb-wing.js). Docs:
// docs/squibb-anatomy-20261215.md section 11.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World } from '../src/engine/world.js'
import { patrolContent } from '../src/worlds/moglob-patrol.js'
import { period } from '../src/worlds/sky-route.js'
import { SQUIBB_FLYER, SQUIBB_TRIM } from '../src/worlds/squibb-wing.js'
import { createFlyer, stepFlyer, autopilot, steer, attitude } from '../src/engine/characters/flyer.js'

const skin = (w) => w.objects.get('dragon').children.find((c) => c.program).program.signals

test('a whole patrol loop: the muscle wing beats in the air, its channels stay finite and near the joint limits', () => {
  const w = new World()
  try {
    patrolContent(w, { host: w })
    w.patrol.seek('trees')
    const driven = w.dragon.wings
    assert.ok(driven, 'the patrol dragon has the muscle wing')
    const lim = driven.wings.spec.wing.joints
    let lo = 9,
      hi = -9,
      air = 0,
      ground = 0
    for (let t = 0; t < period; t += 1 / 30) {
      w.step(1 / 30)
      const f = w.patrol.flight
      for (const x of driven.wings.sim.wings)
        for (const j of ['elev', 'sweep', 'pron', 'fold']) {
          assert.ok(Number.isFinite(x.q[j]), j)
          // soft limits: a joint goes past its limit by a little only (7 degrees at most seen in the loop's dive)
          assert.ok(x.q[j] > lim[j].lo - 0.15 && x.q[j] < lim[j].hi + 0.15, `${j} ${x.q[j].toFixed(3)} at ${t.toFixed(1)} s`)
        }
      const s = skin(w)
      for (const k of ['leftStroke', 'rightStroke', 'leftWingLag', 'rightWingLag']) assert.ok(s[k].every(Number.isFinite), k)
      if (f?.air > 0.99) {
        air++
        lo = Math.min(lo, driven.wings.sim.wings[0].q.elev)
        hi = Math.max(hi, driven.wings.sim.wings[0].q.elev)
      } else if (!(f?.air > 0)) ground++
    }
    assert.ok(air > 600, 'frames in the air ' + air)
    // a full stroke from the muscles (the parametric pose gave 14 + 36 x power degrees each way)
    assert.ok(hi - lo > 1, `elevation span ${(((hi - lo) * 180) / Math.PI).toFixed(0)} degrees`)
  } finally {
    w.dispose()
  }
})

test('on foot the wings stay folded (the model is not stepped)', () => {
  const w = new World()
  try {
    patrolContent(w, { host: w })
    w.patrol.seek('walk')
    const t0 = w.dragon.wings.wings.sim.time
    for (let i = 0; i < 60; i++) w.step(1 / 30)
    assert.equal(w.dragon.wings.wings.sim.time, t0)
    assert.equal(skin(w).foldWings, 1)
  } finally {
    w.dispose()
  }
})

test("the patrol and the rooftop stand fly on the model's wing: the body pitches nose down by its lift arm", () => {
  assert.ok(SQUIBB_FLYER.liftArm < 0 && SQUIBB_FLYER.mass === 1800)
  const deg = (SQUIBB_TRIM * 180) / Math.PI
  assert.ok(deg < -3 && deg > -12, 'level trim ' + deg)
  const f = createFlyer(SQUIBB_FLYER, [0, 0, 0], [0, 0, 22])
  for (let i = 0; i < 600; i++) stepFlyer(f, 1 / 60, autopilot(f, steer(f, [0, 0, 1], 22)))
  // the flown attitude has the trim; the path does not (the upset stays 0 in steady flight)
  assert.ok(Math.abs(f.trim - SQUIBB_TRIM) < 0.02, 'trim ' + f.trim)
  assert.ok(Math.abs(f.upset[1]) < 1e-6)
  // the body's pitch (path, angle of attack, trim) is the trim lower than a wing without an arm would give
  const a = attitude(f)
  const plain = attitude({ ...f, trim: 0 })
  assert.ok(Math.abs(a.pitch - plain.pitch - SQUIBB_TRIM) < 0.02, `pitch ${a.pitch} against ${plain.pitch}`)
})
