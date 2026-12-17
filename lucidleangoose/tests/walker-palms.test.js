import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { handFrame } from '../scripts/fields/greeting.mjs'
import { loopWindow } from '../scripts/carriers/loop.mjs'
import { bindFigure } from '../scripts/carriers/skin.mjs'
import { trial } from '../scripts/carriers/stride.mjs'
import { J } from '../src/engine/characters/gait.js'

const cast = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json', import.meta.url)))
const vector = values => new Vector3().fromArray(values)
const joint = (frame, name) => new Vector3().fromArray(frame.joints, 3 * J[name])
const degrees = 180 / Math.PI
const projectOff = (vector, axis) => vector.addScaledVector(axis, -vector.dot(axis)).normalize()

function restHand({ s, wrist, elbow }) {
  const origin = vector(wrist)
  const axis = origin.clone().sub(vector(elbow)).normalize()
  // The walking meshes use the carrier rest pose, with hand and forearm aligned.
  const at = handFrame(wrist, s, false, false, axis.toArray())
  return {
    origin,
    axis,
    thumb: vector(at(1, 0, 0)).sub(origin),
    palm: vector(at(0, 0, 1)).sub(origin),
    side: s > 0 ? 'l' : 'r',
    tip: s > 0 ? 0 : 1,
    bone: s > 0 ? 7 : 13,
  }
}

function liveHand(frame, rest, height) {
  const origin = joint(frame, rest.side + 'Wrist').divideScalar(height)
  const tip = vector(frame.tips[rest.tip]).divideScalar(height)
  const axis = tip.clone().sub(origin).normalize()
  return { origin, tip, axis }
}

function assertSmooth(previous, current, label) {
  const swing = new Quaternion().setFromUnitVectors(previous.axis, current.axis)
  const transported = previous.palm.clone().applyQuaternion(swing)
  assert.ok(transported.angleTo(current.palm) * degrees < 8, `${label}: axial roll between frames`)
}

test('free walkers turn both palms inward without moving the solved wrists or hand axes', () => {
  assert.equal(cast.length, 12)
  for (const profile of cast) {
    const { height, name } = profile
    const bind = bindFigure(profile, { free: true })
    const { series } = trial(profile, { free: true, kg: 0, record: true })
    const { first, last } = loopWindow(series)
    const transforms = series.map(frame => bind(frame).slice())
    for (const limb of profile.limbs) {
      const rest = restHand(limb)
      const label = `${name} ${rest.side}`
      let restBiasSamples = 0
      let restBias = 0
      const track = series.map((frame, index) => {
        const hand = liveHand(frame, rest, height)
        const matrix = new Matrix4().fromArray(transforms[index], 16 * rest.bone)
        const palm = rest.palm.clone().transformDirection(matrix)
        const thumb = rest.thumb.clone().transformDirection(matrix)
        const wrist = rest.origin.clone().applyMatrix4(matrix)
        const tip = rest.origin.clone().addScaledVector(rest.axis, hand.origin.distanceTo(hand.tip)).applyMatrix4(matrix)
        assert.ok(wrist.distanceTo(hand.origin) < 1e-6, `${label}: wrist pivot`)
        assert.ok(tip.distanceTo(hand.tip) < 1e-6, `${label}: tip on solved hand axis`)

        const left = joint(frame, 'lShoulder').sub(joint(frame, 'rShoulder')).normalize()
        const up = joint(frame, 'chest').sub(joint(frame, 'pelvis')).normalize()
        const forward = left.clone().cross(up).normalize()
        const inward = projectOff(left.clone().multiplyScalar(-limb.s), hand.axis)
        const across = new Vector3().crossVectors(inward, hand.axis)
        if (across.dot(forward) < 0) across.negate()
        assert.ok(palm.dot(inward) > 0.8, `${label}: palm faces the opposite shoulder`)
        assert.ok(thumb.dot(projectOff(forward.clone(), hand.axis)) > 0.8, `${label}: thumb points forward`)
        if (Math.abs(hand.axis.dot(forward)) < 0.12) {
          restBias += palm.dot(across)
          restBiasSamples++
        }
        return { axis: hand.axis, palm }
      })
      assert.ok(restBiasSamples > 0, `${label}: the hand passes through its resting direction`)
      const backwardBias = restBias / restBiasSamples
      assert.ok(backwardBias < -0.01 && backwardBias > -0.5, `${label}: slight backward palm bias at rest`)
      for (let i = 1; i < track.length; i++) assertSmooth(track[i - 1], track[i], label)
      assertSmooth(track[last], track[first], `${label} loop wrap`)
    }
  }
})

test('carrier mode keeps the original rotation from the rest axis to the solved hand axis', () => {
  const profile = cast.find(({ name }) => name === 'A')
  const { series } = trial(profile, { kg: 10, record: true })
  const bind = bindFigure(profile)
  for (const frame of [series[0], series[74], series.at(-1)]) {
    const transforms = bind(frame)
    for (const limb of profile.limbs) {
      const rest = restHand(limb)
      const hand = liveHand(frame, rest, profile.height)
      const original = new Quaternion().setFromUnitVectors(rest.axis, hand.axis)
      const matrix = new Matrix4().fromArray(transforms, 16 * rest.bone)
      assert.ok(rest.origin.clone().applyMatrix4(matrix).distanceTo(hand.origin) < 1e-6)
      for (const direction of [rest.thumb, rest.palm]) {
        const expected = direction.clone().applyQuaternion(original)
        assert.ok(direction.clone().transformDirection(matrix).distanceTo(expected) < 1e-6)
      }
    }
  }
})
