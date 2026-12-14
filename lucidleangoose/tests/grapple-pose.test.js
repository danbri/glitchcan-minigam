import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { sparDocument, sparPose } from '../src/worlds/spar-body.js'

const up = new Vector3(0, 1, 0)
test('Rotating foxes share a world-space pin between the open jaw and either mirrored wrist', () => {
  const mouth = compileField(sparDocument(0)),
    leg = compileField(sparDocument(1))
  for (const grabSide of [-1, 1]) {
    for (const yaw of [-2.42, 0.63, 2.77]) {
      const grabPoint = new Vector3(0.47, 0.266, -0.227)
      const jawLocal = new Vector3(-grabSide * 0.075, 0.266, 0.475)
      const legLocal = new Vector3(grabSide * 0.124, 0.207, 0.275)
      const at = (angle, local) => ({
        grabPoint,
        grabSide,
        yaw: angle,
        swing: 0.8,
        time: 0.83,
        position: grabPoint.clone().sub(local.clone().applyAxisAngle(up, angle)),
      })
      const a = { ...at(yaw, jawLocal), grip: 1 }
      const b = { ...at(yaw + Math.PI - 0.32, legLocal), caught: 1, challenger: false }
      const holder = sparPose(a),
        caught = sparPose(b)
      mouth.update(holder)
      leg.update(caught)
      // The carpus lies between the jaws with a few mm of soft compression.
      const clearance = sampleField(mouth, jawLocal)
      assert.ok(clearance > 0.005 && clearance < 0.014)
      assert.ok(sampleField(leg, legLocal) < -clearance)
      const arm = leg.groups
        .flatMap((g) => g.shapes)
        .filter((s) => s.layerId === '/Foreleg' && s.c.x * grabSide > 0)
      const [upper, , forearm] = arm
      assert.ok(Math.abs(upper.a.distanceTo(upper.c) - Math.hypot(0.121, 0.059)) < 1e-6)
      assert.ok(Math.abs(upper.c.distanceTo(forearm.c) - Math.hypot(0.139, 0.066)) < 1e-6)
      const wrist = forearm.c.clone().applyAxisAngle(up, b.yaw).add(b.position)
      assert.ok(wrist.distanceTo(grabPoint) < 1e-6)
      assert.ok(caught.neck[1] > holder.neck[1] + 0.13)
      assert.ok(caught.neck[0] * grabSide < 0)
    }
  }
})

test('Release follows the last local pose as the world-space constraint vanishes', () => {
  const actor = {
    position: new Vector3(),
    grabPoint: new Vector3(0.086, 0.235, 0.293),
    yaw: 0,
    time: 1,
    grabSide: 1,
    caught: 1,
    challenger: false,
    swing: 1,
  }
  let previous = new Vector3(...sparPose(actor).leftWrist)
  actor.caught = 0
  actor.grabPoint.set(90, 30, 100)
  actor.tumble = 0.75
  for (let i = 1; i <= 16; i++) {
    actor.time = 1 + i / 120
    actor.position.x += 0.024
    actor.yaw += 0.055
    const pose = sparPose(actor)
    assert.deepEqual(pose, sparPose(actor))
    const wrist = new Vector3(...pose.leftWrist)
    assert.ok(previous.distanceTo(wrist) < 0.06)
    previous = wrist
  }
  assert.ok(previous.distanceTo(new Vector3(0.027, 0.158, 0.104)) > 0.035)
})

test('A planted pad holds ground through a pivot while its opposite takes a step', () => {
  const fox = {
    position: new Vector3(),
    yaw: 0,
    time: 0,
    turnSpeed: 3,
    grip: 1,
    swing: 1,
    grabSide: 1,
    grabPoint: new Vector3(),
  }
  let anchor,
    lift = 0
  for (let i = 0; i < 14; i++) {
    fox.time = i / 120
    fox.yaw = 0.095 + fox.turnSpeed * fox.time
    fox.grabPoint.set(-0.064, 0.237, 0.462).applyAxisAngle(up, fox.yaw)
    const pose = sparPose(fox)
    const pad = new Vector3(...pose.rightForePaw).add(new Vector3(0.059, 0.017, 0.21))
    pad.x = -pad.x
    pad.applyAxisAngle(up, fox.yaw)
    anchor ??= pad
    assert.ok(pad.distanceTo(anchor) < 1e-6)
    lift = Math.max(lift, pose.leftForePaw[1])
  }
  assert.ok(lift > 0.04)
})
