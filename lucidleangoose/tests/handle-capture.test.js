import test from 'node:test'
import assert from 'node:assert/strict'
import { createHandleGrip } from '../src/engine/characters/handle-grip.js'

const options = {
  mass: 2.5, target: [0.25, 1, 0.5], inertia: [0.055, 0.08, 0.115],
  orientation: [0, 0, Math.SQRT1_2, Math.SQRT1_2], support: () => 0.08,
}
const spin = 8
const captureSpeed = 0.125

function rig(overrides) {
  const grip = createHandleGrip({ ...options, ...overrides })
  grip.velocity.splice(0, 3, 0.5, -0.25, 0.75)
  grip.rate[2] = spin
  grip.angularMomentum[2] = options.inertia[2] * spin
  // After a quarter turn about +Z, the anchors sit at [-height, ±span, 0]
  // relative to the centre. Their spin contribution is [-ω * y, ω * x, 0].
  const pads = [-1, 1].map(side => ({
    position: [grip.position[0] - grip.height, grip.position[1] + side * grip.span, grip.position[2]],
    velocity: [...grip.velocity],
  }))
  function matchAnchorSpeeds() {
    pads.forEach((pad, i) => {
      const side = 2 * i - 1
      pad.velocity[0] -= spin * side * grip.span
      pad.velocity[1] -= spin * grip.height
    })
  }
  return { grip, pads, matchAnchorSpeeds }
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`)
}

function checkClose(grip, pads, expected) {
  const motion = () => [grip.position, grip.rotation, grip.velocity, grip.rate, grip.angularMomentum].map(v => [...v])
  const before = motion()
  grip.close(pads)
  assert.equal(grip.state, expected)
  assert.deepEqual(motion(), before)
}

test('capture rejects a rotating load with matching centre velocity and slipping anchors', () => {
  const { grip, pads } = rig({ captureSpeed })
  near(grip.measure(pads), 0)
  near(grip.relativeSpeed, spin * Math.hypot(grip.height, grip.span))
  checkClose(grip, pads, 'missed')
})

test('capture accepts co-moving pads and rechecks each anchor at close', () => {
  const matching = rig({ captureSpeed })
  matching.matchAnchorSpeeds()
  near(matching.grip.measure(matching.pads), 0)
  near(matching.grip.relativeSpeed, 0)
  checkClose(matching.grip, matching.pads, 'held')

  for (const [slip, expected] of [[captureSpeed, 'held'], [captureSpeed * 1.5, 'missed']]) {
    const { grip, pads, matchAnchorSpeeds } = rig({ captureSpeed })
    matchAnchorSpeeds()
    grip.measure(pads)
    pads[1].velocity[2] += slip
    checkClose(grip, pads, expected)
    near(grip.relativeSpeed, slip)
  }
})

test('capture still requires proximity with or without a speed limit', () => {
  const legacy = rig()
  checkClose(legacy.grip, legacy.pads, 'held')

  for (const overrides of [{}, { captureSpeed }]) {
    const { grip, pads, matchAnchorSpeeds } = rig(overrides)
    matchAnchorSpeeds()
    pads[0].position[2] += 0.04
    checkClose(grip, pads, 'missed')
    near(grip.gap, 0.04)
  }
})

test('capture speed must be finite and positive when supplied', () => {
  for (const invalid of [0, -1, Infinity, -Infinity, NaN, '0.125', null]) {
    assert.throws(() => createHandleGrip({ ...options, captureSpeed: invalid }), RangeError)
  }
})
