import test from 'node:test'
import assert from 'node:assert/strict'
import { createHandleGrip } from '../src/engine/characters/handle-grip.js'

const h = 1 / 720
const halfDiameter = 0.016
const torsion = { stiffness: 34, damping: 1.2, maxTorque: 5.5 }
const zero = [0, 0, 0]
const add = (a, b) => a.map((value, i) => value + b[i])
const scale = (a, factor) => a.map(value => value * factor)
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]

function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`)
}

function nearVector(actual, expected) {
  actual.forEach((value, i) => near(value, expected[i]))
}

function rig({ angle = 0, maxForce = 500 } = {}) {
  const grip = createHandleGrip({
    mass: 2.5, target: [0, 2, 0], inertia: [0.055, 0.08, 0.115],
    support: () => 0.08, torsion, maxForce
  })
  const pads = Array.from({ length: 4 }, () => ({
    position: [...zero], velocity: [...zero], force: [...zero], inverseMassBound: () => 0
  }))
  function align(tilt, bodyRate = zero, handRate = zero) {
    const bar = [0, grip.height, 0]
    const arms = [[-grip.span, grip.height, 0], [grip.span, grip.height, 0]]
    const diameter = scale([0, Math.cos(tilt), Math.sin(tilt)], halfDiameter)
    const barVelocity = add(grip.velocity, cross(bodyRate, bar))
    for (const [i, pad] of pads.entries()) {
      const radial = scale(diameter, i === 2 ? 1 : -1)
      pad.position = add(grip.position, arms[i] ?? add(bar, radial))
      pad.velocity = i < 2
        ? add(grip.velocity, cross(bodyRate, arms[i]))
        : add(barVelocity, cross(handRate, radial))
    }
  }
  align(angle)
  grip.close(pads)
  assert.equal(grip.state, 'held')
  return { grip, pads, align }
}

function forces(pads) {
  return pads.reduce((total, pad) => total + Math.hypot(...pad.force), 0)
}

test('tilting away from the captured diameter applies a restoring couple without a net force', () => {
  const initial = 0.37
  const tilt = 0.09
  const { grip, pads, align } = rig({ angle: initial })
  align(initial + tilt)
  const diameter = add(pads[2].position, scale(pads[3].position, -1))
  grip.step(pads, h)

  nearVector(pads[0].force, zero)
  nearVector(pads[1].force, zero)
  nearVector(add(pads[2].force, pads[3].force), zero)
  const reactionMoment = cross(diameter, pads[2].force)
  const expected = torsion.stiffness * Math.sin(tilt)
  nearVector(reactionMoment, [-expected, 0, 0])
  nearVector(grip.torque, scale(reactionMoment, -1))
  nearVector(grip.angularMomentum, scale(reactionMoment, -h))
  near(grip.coupleNm, expected)
  near(grip.forceN, forces(pads))
})

test('torsion damping opposes only relative spin transverse to the diameter', () => {
  for (const [loadSpin, handSpin, axialSpin] of [[1.5, 0, 0], [0, 1.5, 0], [1.5, 1.5, 0], [0, 0, 1.5]]) {
    const { grip, pads, align } = rig()
    grip.angularMomentum[0] = grip.inertia[0] * loadSpin
    grip.angularMomentum[1] = grip.inertia[1] * axialSpin
    align(0, [loadSpin, axialSpin, 0], [handSpin, 0, 0])
    grip.step(pads, h)

    const relative = loadSpin - handSpin
    nearVector(grip.torque, [-torsion.damping * relative, 0, 0])
    near(grip.coupleNm, torsion.damping * Math.abs(relative))
    if (relative) assert.ok(grip.torque[0] * relative < 0, 'Damping must remove relative angular energy')
    else near(forces(pads), 0)
  }
})

test('torque and force caps both apply to the physical grip reactions', () => {
  const capped = rig()
  capped.align(Math.PI / 2)
  capped.grip.step(capped.pads, h)
  near(capped.grip.coupleNm, torsion.maxTorque)
  nearVector(capped.grip.torque, [torsion.maxTorque, 0, 0])
  near(forces(capped.pads), torsion.maxTorque / halfDiameter)

  const maxForce = 80
  const shared = rig({ maxForce })
  shared.align(0.3)
  for (const pad of shared.pads.slice(0, 2)) pad.position[2] += 0.004
  const diameter = add(shared.pads[2].position, scale(shared.pads[3].position, -1))
  shared.grip.step(shared.pads, h)
  assert.equal(shared.grip.limited, true)
  assert.ok(shared.pads.every(pad => Math.hypot(...pad.force) > 0))
  near(shared.grip.forceN, maxForce)
  near(forces(shared.pads), maxForce)
  near(shared.grip.coupleNm, Math.hypot(...cross(diameter, shared.pads[2].force)))
  assert.ok(shared.grip.coupleNm < maxForce * halfDiameter, 'Longitudinal forces share the couple budget')
})

test('zero squeeze disables torsion and opening clears the reactions on all four pads', () => {
  const { grip, pads, align } = rig()
  align(0.1)
  grip.squeeze = 0
  grip.step(pads, h)
  assert.equal(grip.state, 'held')
  near(grip.coupleNm, 0)
  near(forces(pads), 0)

  grip.squeeze = 1
  align(0.1)
  grip.step(pads, h)
  assert.ok(grip.coupleNm > 0)
  assert.ok(forces(pads) > 0)
  const momentum = [...grip.angularMomentum]
  grip.open()
  grip.step(pads, h)
  assert.equal(grip.state, 'released')
  nearVector(grip.angularMomentum, momentum)
  nearVector(grip.torque, zero)
  near(grip.coupleNm, 0)
  near(grip.forceN, 0)
  near(forces(pads), 0)
})
