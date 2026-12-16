// The near people on the shared body engine (src/engine/characters/person-body.js): one biped table for every level,
// the walk's knees, planted feet and head turn as the bones did them, the joints inside their limits, and the cost.
// Numbers: scripts/person-body-measure.mjs; record docs/people-body-20261216.md; skill goose-crowds.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BIPED, bipedLengths, HEAD_YAW, panelLimits } from '../src/engine/characters/biped.js'
import { bodyParams, J, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { PERSON_LIMITS } from '../src/engine/characters/person-anatomy.js'
import { createPersonBody } from '../src/engine/characters/person-body.js'
import { shapeBody } from '../src/engine/characters/outfits.js'
import { measure } from '../scripts/person-body-measure.mjs'

test('one biped table: the gait (every level and its bakes) and the panel read the same lengths and limits', () => {
  for (const seed of [1, 7, 23]) {
    const b = bodyParams(seed, { age: 35 })
    const L = bipedLengths(b.H, b.weight)
    for (const k of ['leg', 'thigh', 'shin', 'foot', 'ankle', 'torso', 'neck', 'upperArm', 'foreArm', 'hipW', 'shoulderW']) assert.equal(b[k], L[k], k)
    assert.ok(Math.abs(b.thigh / b.H - BIPED.lengths.thigh) < 1e-12)
  }
  assert.deepEqual({ ...PERSON_LIMITS }, panelLimits())
  assert.ok(Math.abs(HEAD_YAW - (55 * Math.PI) / 180) < 1e-12)
})

test('a near person walks on its anatomy: knees bend, planted feet hold, joints stay in their limits', () => {
  for (const [seed, age, kind] of [[11, 35], [23, 72], [5, 9], [31, 35, 'android']]) {
    const b = bodyParams(seed, { age })
    if (kind) shapeBody(b, kind)
    const r = measure(b, { seconds: 8 })
    assert.ok(r.kneeStance.p50 >= 15 && r.kneeStance.p50 <= 20, `stance knee ${r.kneeStance.p50} (seed ${seed})`)
    assert.ok(r.kneeSwingMax > 50 && r.kneeSwingMax < 85, `knee in the swing ${r.kneeSwingMax}`)
    // 2026-12-16: 0.3 to 1.4 cm median, 1.2 to 6.3 cm p95 (a child's quick steps lag most)
    assert.ok(r.slideM.p50 < 0.02, `planted foot slide, median ${r.slideM.p50} m`)
    assert.ok(r.slideM.p95 < 0.08, `planted foot slide, p95 ${r.slideM.p95} m`)
    // (on the stance contact a foot stands where it touched down, not where the planner put it, and the trunk's height
    // is the legs': 2026-12-16 second pass, 0.05 to 0.11 m; on the kinematic trunk it was 0.04 to 0.07)
    assert.ok(r.trackM.p50 < 0.15, `joints against the planner, median of the worst ${r.trackM.p50} m`)
  }
})

test('every state on the anatomy: limits hold, the head turns at most the joint allows, nothing is NaN', () => {
  const b = bodyParams(3, { age: 40 })
  const pb = createPersonBody(b)
  const pose = new Float32Array(JOINT_COUNT * 3)
  const states = [
    { walk: 1, speed: 1.2 },
    { walk: 1, speed: 1.1, carry: 1 },
    { talk: 1, gesture: 1, lookYaw: 2 },
    { browse: 1 },
    { sit: 1, seat: 0.46 },
    { walk: 1, speed: 1.3, lookYaw: -2 },
  ]
  let phase = 0
  for (const st of states)
    for (let f = 0; f < 120; f++) {
      phase += ((st.speed ?? 0) / 60) / 1.4
      const s = { phase, t: f / 60, ...st }
      poseInto(pose, b, s)
      const yaw = pb.update(pose, { ...s, dt: 1 / 60, speed: st.speed ?? 0, lookYaw: st.lookYaw ?? 0, lookPitch: 0 })
      assert.ok(pose.every(Number.isFinite), 'finite pose')
      assert.ok(Math.abs(yaw) <= HEAD_YAW + 0.02, 'head yaw ' + yaw)
      // (the neck turns to the walking limit within about half a second of a change of state)
      if (st.walk && f > 40) assert.ok(Math.abs(yaw) <= (30 * Math.PI) / 180 + 0.05, 'walking head yaw ' + yaw)
      for (const j of pb.sim.joints) assert.ok(j.angle >= j.lo - 0.06 && j.angle <= j.hi + 0.06, `${j.name} ${j.angle.toFixed(3)} in ${j.lo.toFixed(2)}..${j.hi.toFixed(2)}`)
      if (st.sit && f === 119) {
        // seated: the hips at the seat, the knees forward of them, the feet on the ground
        assert.ok(Math.abs(pose[J.lHip * 3 + 1] - 0.5) < 0.06, 'seated hip height ' + pose[J.lHip * 3 + 1])
        assert.ok(pose[J.lKnee * 3 + 2] - pose[J.lHip * 3 + 2] > 0.25, 'seated knee forward')
        assert.ok(pose[J.lToe * 3 + 1] < 0.05, 'seated foot on the ground ' + pose[J.lToe * 3 + 1])
      }
    }
})

test('the shoulders turn against the hips in both halves of the step', () => {
  const b = bodyParams(11, { age: 35 })
  const pb = createPersonBody(b)
  const pose = new Float32Array(JOINT_COUNT * 3)
  for (const phase of [0.25, 0.75]) {
    const s = { phase, speed: b.pace, walk: 1, dt: 1 / 60 }
    poseInto(pose, b, s)
    pb.update(pose, s)
    const side = phase === 0.25 ? 1 : -1
    assert.ok(side * (pose[3 * J.rHip + 2] - pose[3 * J.lHip + 2]) > 0.05 * b.hipW)
    assert.ok(side * (pose[3 * J.lShoulder + 2] - pose[3 * J.rShoulder + 2]) > 0.03 * b.shoulderW)
  }
})

test('cost: a near body is well under a millisecond a frame (Node)', () => {
  const r = measure(bodyParams(11, { age: 35 }), { seconds: 4 })
  // 2026-12-16: 0.13 to 0.17 ms median at 60 Hz (1/600 s substeps) with the kinematic trunk; on the stance contact
  // 0.29 to 0.34 ms alone, 0.94 once with the fox measures running beside the suite; Quest tier: at most 2 bodies
  assert.ok(r.ms.p50 < 1, `ms a frame ${r.ms.p50}`)
})
