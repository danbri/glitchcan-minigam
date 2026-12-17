import test from 'node:test'
import assert from 'node:assert/strict'
import { createHandleGrip } from '../src/engine/characters/handle-grip.js'

const h = 1 / 720
const gravity = 9.81
const add = (a, b) => a.map((v, i) => v + b[i])
const scale = (a, factor) => a.map(v => v * factor)
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]

function near(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`)
}

function nearVector(actual, expected, tolerance) {
  actual.forEach((value, i) => near(value, expected[i], tolerance))
}

function rig(options = {}, rotation = [0, 0, 0, 1]) {
  const grip = createHandleGrip({
    mass: 2.5, target: [0, 120, 0], inertia: [0.055, 0.08, 0.115], support: () => 0.08, ...options
  })
  grip.rotation.splice(0, 4, ...rotation)
  const arms = [-1, 1].map(sign => rotate(rotation, [sign * grip.span, grip.height, 0]))
  const pads = arms.map(arm => ({
    position: add(grip.position, arm), velocity: [0, 0, 0], force: [0, 0, 0], inverseMassBound: () => 0
  }))
  return { grip, pads, arms }
}

// Quaternion sandwich via multiplication, independent of the solver's vector rotation.
function multiply([x, y, z, w], [a, b, c, d]) {
  return [w * a + x * d + y * c - z * b, w * b - x * c + y * d + z * a,
    w * c + x * b - y * a + z * d, w * d - x * a - y * b - z * c]
}

const conjugate = ([x, y, z, w]) => [-x, -y, -z, w]
const rotate = (q, v) => multiply(multiply(q, [...v, 0]), conjugate(q)).slice(0, 3)

test('moving connected pads pulls the load toward them and applies the opposite reaction moment', () => {
  const q = [0, 0, Math.SQRT1_2, Math.SQRT1_2]
  const { grip, pads, arms } = rig({}, q)
  grip.close(pads)
  pads[0].position[2] += 0.02
  pads[1].position[2] += 0.01
  grip.step(pads, h)

  assert.equal(grip.state, 'held')
  assert.ok(pads.every(pad => pad.force[2] < 0))
  assert.ok(grip.velocity[2] > 0 && grip.angularMomentum[1] > 0)
  const reaction = add(pads[0].force, pads[1].force)
  const reactionMoment = add(cross(arms[0], pads[0].force), cross(arms[1], pads[1].force))
  nearVector(grip.velocity, add(scale(reaction, -h / grip.mass), [0, -gravity * h, 0]))
  nearVector(grip.torque, scale(reactionMoment, -1))
  nearVector(grip.angularMomentum, scale(reactionMoment, -h))
})

test('the cap limits the combined effort of an opposing pair even with zero net force', () => {
  const maxForce = 40
  const { grip, pads } = rig({ maxForce })
  grip.close(pads)
  pads[0].position[2] += 0.02
  pads[1].position[2] -= 0.02
  grip.step(pads, h)

  assert.equal(grip.limited, true)
  near(grip.forceN, maxForce)
  near(pads.reduce((sum, pad) => sum + Math.hypot(...pad.force), 0), maxForce)
  nearVector(add(pads[0].force, pads[1].force), [0, 0, 0])
  nearVector(grip.velocity, [0, -gravity * h, 0])
  nearVector(grip.angularMomentum, [0, grip.span * maxForce * h, 0])
})

test('symmetric vertical pad forces create no torque or rotation', () => {
  const { grip, pads } = rig()
  grip.close(pads)
  for (const pad of pads) pad.position[1] += 0.01
  for (let i = 0; i < 60; i++) {
    grip.step(pads, h)
    assert.equal(grip.state, 'held')
    nearVector(grip.angularMomentum, [0, 0, 0])
    nearVector(grip.rotation, [0, 0, 0, 1])
  }
})

test('release is continuous and the anisotropic load tumbles with conserved free momentum', () => {
  const { grip, pads } = rig()
  grip.close(pads)
  grip.angularMomentum.splice(0, 3, 0.1, 0.2, 0.3)
  grip.step(pads, h)
  assert.equal(grip.state, 'held')
  const momentum = [...grip.angularMomentum]
  const velocity = [...grip.velocity]
  const rate = [...grip.rate]
  const orientation = [...grip.rotation]

  function energy() {
    const principal = rotate(conjugate(grip.rotation), grip.angularMomentum)
    return principal.reduce((sum, value, i) => sum + value ** 2 / (2 * grip.inertia[i]), 0)
  }
  const initialEnergy = energy()
  grip.open()
  assert.equal(grip.state, 'released')
  assert.deepEqual(grip.velocity, velocity)
  assert.deepEqual(grip.rate, rate)
  assert.deepEqual(grip.rotation, orientation)
  assert.deepEqual(grip.angularMomentum, momentum)

  for (let i = 1; i <= 3 * 720; i++) {
    grip.step(pads, h)
    nearVector(grip.velocity, add(velocity, [0, -i * gravity * h, 0]), 1e-9)
    nearVector(grip.angularMomentum, momentum)
    near(Math.hypot(...grip.rotation), 1)
    near(energy() / initialEnergy, 1, 2e-5)
  }
  assert.equal(grip.state, 'released')
  assert.ok(Math.hypot(...grip.rate.map((value, i) => value - rate[i])) > 0.1)
  assert.ok(pads.every(pad => Math.hypot(...pad.force) === 0))
})

test('both pads must be in range to close, and one pad going out of range causes slip', () => {
  const missed = rig()
  missed.pads[0].position[2] += 0.03
  missed.grip.close(missed.pads)
  assert.equal(missed.grip.state, 'missed')
  near(missed.grip.gap, 0.03)
  missed.pads[0].position[2] -= 0.03
  missed.grip.close(missed.pads)
  assert.equal(missed.grip.state, 'missed')

  const { grip, pads } = rig()
  pads[1].position[2] += 0.02
  grip.close(pads)
  assert.equal(grip.state, 'held')
  grip.step(pads, h)
  assert.ok(grip.forceN > 0)
  pads[1].position[2] += 0.07
  grip.step(pads, h)
  assert.equal(grip.state, 'slipped')
  assert.equal(grip.forceN, 0)
  assert.deepEqual(grip.torque, [0, 0, 0])
  assert.deepEqual(pads.map(pad => pad.force), [[0, 0, 0], [0, 0, 0]])
})
