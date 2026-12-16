import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { ribClearanceProbe } from '../scripts/arm-lift.mjs'
import { adults, greeting, landmarks } from '../scripts/fields/greeting.mjs'
import { createArmLift } from '../src/engine/characters/arm-lift.js'
import { bipedLengths } from '../src/engine/characters/biped.js'
import { compileField } from '../src/engine/field-program.js'

const actor = adults.find(({ name }) => name === 'Salute')
const raised = landmarks(actor).limbs.find(limb => limb.up)
const origin = new Vector3(actor.x, 0, 0)
const world = point => point.clone().multiplyScalar(actor.height).add(origin)
const local = point => point.clone().sub(origin).divideScalar(actor.height)
const radians = Math.PI / 180
const near = (actual, expected, label) => {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${label}: ${actual} vs ${expected}`)
}
const samePoint = (actual, expected, label) => near(actual.distanceTo(expected), 0, label)

test('the salute lift carries the collar and blade, with fixed upper and lower arm lengths', () => {
  const { armLift } = greeting('skeleton')
  const rig = createArmLift(armLift)
  const lengths = bipedLengths(1, actor.build)
  const sternum = new Vector3(...armLift.joints.sternum)
  const acromion = new Vector3(...armLift.joints.acromion)
  const above = new Vector3(0, 1, 0)
  let priorElevation = -Infinity, priorFlexion = -Infinity
  for (let i = 0; i <= 48; i++) {
    const lift = i / 48
    rig.pose(lift)
    const { shoulder, elbow, wrist } = rig.outputs
    const arm = elbow.clone().sub(shoulder), fore = wrist.clone().sub(elbow)
    const elevation = Math.PI - arm.angleTo(above), flexion = arm.angleTo(fore)
    const label = `at lift ${lift}`
    near(arm.length(), lengths.upperArm, 'upper arm ' + label)
    near(fore.length(), lengths.foreArm, 'forearm ' + label)
    near(sternum.distanceTo(rig.outputs.acromion), sternum.distanceTo(acromion), 'collar ' + label)
    samePoint(rig.frames.collar.move(new Vector3(), sternum), sternum, 'sternal anchor ' + label)
    samePoint(rig.frames.blade.move(new Vector3(), acromion), rig.outputs.acromion, 'blade anchor ' + label)
    assert.ok(elevation > priorElevation && flexion > priorFlexion, label)
    if (i === 0) {
      assert.ok(elevation < 20 * radians, 'upper arm hangs close to vertical')
      near(flexion / radians, armLift.angles.flexion, 'low elbow flexion')
      assert.ok(wrist.y < shoulder.y && wrist.z > elbow.z, 'low wrist is below and forward')
    }
    priorElevation = elevation
    priorFlexion = flexion
  }
  for (const joint of ['shoulder', 'elbow', 'wrist']) {
    samePoint(rig.outputs[joint], new Vector3(...raised[joint]), 'authored ' + joint)
  }
})

const poseData = ({ center, quat, size, a, b, c }) =>
  [center, quat, size, a, b, c].flatMap(value => value ? value.toArray() : [])

for (const view of ['skeleton', 'muscle', 'fat', 'surface']) {
  test(`${view} lift moves the right shoulder and arm and restores the raised field`, () => {
    const doc = greeting(view), field = compileField(doc), rig = createArmLift(doc.armLift)
    const rest = field.groups.map(group => group.shapes.map(poseData))
    const group = name => field.groups.find(g => g.shapes[0].layerId === '/Salute_' + name)
    const palm = group('PalmR').shapes
    const finger = palm.find(shape => shape.type === 'taper')
    const fingerTip = local(finger.b)
    const humerus = view === 'surface' ? null : group('ArmR').shapes[0]
    const blade = group('ScapulaR')?.shapes[0]
    const bladePoint = blade && local(blade.a)
    const movingRegions = new Set(['ArmR', 'PalmR'])
    if (blade) movingRegions.add('ScapulaR')
    if (view !== 'skeleton') {
      movingRegions.add('Back')
      movingRegions.add('Torso')
    }
    const allowed = new Set([...movingRegions, 'Axial', 'FlexorsR', 'FatR'])

    for (const lift of [0, 0.5, 0.2]) {
      field.update(rig.pose(lift))
      const moved = new Set()
      for (const [i, { shapes }] of field.groups.entries()) {
        for (const [j, shape] of shapes.entries()) {
          const before = rest[i][j], now = poseData(shape)
          assert.ok(now.every(Number.isFinite), shape.layerId)
          if (now.every((value, k) => Math.abs(value - before[k]) < 1e-6)) continue
          assert.ok(shape.layerId.startsWith('/Salute_'), shape.layerId)
          const region = shape.layerId.slice('/Salute_'.length)
          assert.ok(allowed.has(region), shape.layerId)
          moved.add(region)
        }
      }
      for (const name of movingRegions) assert.ok(moved.has(name), name + ' moves')
      samePoint(finger.b, world(rig.frames.fore.move(new Vector3(), fingerTip)), 'finger follows forearm')
      if (blade) samePoint(blade.a, world(rig.frames.blade.move(new Vector3(), bladePoint)), 'blade follows rig')
      if (humerus) {
        samePoint(humerus.a, world(rig.outputs.shoulder), 'humerus starts at shoulder')
        samePoint(humerus.b, world(rig.outputs.elbow), 'humerus ends at elbow')
      }
    }
    field.update(rig.pose(1))
    assert.deepEqual(field.groups.map(group => group.shapes.map(poseData)), rest)
  })
}

test('the right blade clears the ribs across the sampled lift positions', () => {
  const doc = greeting('skeleton'), field = compileField(doc), rig = createArmLift(doc.armLift)
  const clearance = ribClearanceProbe(field)
  for (const lift of [0, 0.25, 0.5, 0.75, 1]) {
    field.update(rig.pose(lift))
    const gap = clearance()
    assert.ok(gap > 0.002, `lift ${lift}: ${gap * 1000} mm rib clearance`)
  }
})
