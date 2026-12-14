import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createLucidState } from '../src/engine/lucid-rig.js'

const scene = (name) =>
  JSON.parse(readFileSync(new URL('../public/lucid/scenes/' + name + '.json', import.meta.url), 'utf8'))
const near = (x, y, eps = 1e-7) => assert.ok(Math.abs(x - y) < eps, `${x} differs from ${y}`)

test('both parametric whale rigs evaluate raw expressions and editable lengths', () => {
  const doc = scene('ablation/whale-parametric')
  const state = createLucidState(doc)
  const { values } = state
  assert.equal(state.animated, false) // swimCycle is declared but unused by this shape
  near(values.flipperLength, 12 * 0.31)
  state.set('bodyLength', 14)
  state.set('flipperRatio', 0.4)
  near(values.flipperLength, 14 * 0.4)
  assert.ok(state.violations.some((v) => v.param === 'flipperRatio'))
  state.step(Math.PI / 2)
  near(values.swimCycle_flukeAngle, 15)
  state.reset()
  assert.equal(values, state.values)
  near(values.time, 0)
  near(values.flipperLength, 12 * 0.31)
  assert.equal(doc.params.bodyLength.value, 12)
  const advanced = createLucidState(scene('ablation/whale-parametric-v3'))
  assert.equal(advanced.animated, true)
  const tail = advanced.values
  near(tail.headLengthRatio, 0.22)
  near(tail.flipperWidthAbsolute, tail.bodyLength * tail.flipperSpan * tail.flipperWidth)
  advanced.step(1 / (4 * tail.tailBeatFrequency))
  near(tail.swimCycle_flukeAngle, tail.tailAmplitude, 1e-5)
})

test('declarative coupling and nested derived expressions recompute on slider changes', () => {
  const arm = createLucidState(scene('tut/constraints'))
  arm.set('shoulderAngle', 180)
  near(arm.values.elbowAngle, 45)
  near(arm.values.forearmTip, 2.1 * arm.values.armLength)
  arm.set('shoulderAngle', 0)
  near(arm.values.elbowAngle, 90)
  const state = createLucidState({
    params: { x: { value: 3 }, y: { value: 2 } },
    rig: {
      derived: {
        reach: { expr: 'mul', args: ['doubled', 2] },
        doubled: { expr: 'mul', args: [{ var: 'x' }, 2] },
      },
      chains: {
        arm: { joints: ['base', 'tip'], bend: 'reach', constraints: { maxBend: 9, taper: 0.5 } },
      },
      conserved: { area: { params: ['x', 'y'], target: 24, adjust: 'y' } },
    },
  })
  near(state.values.arm_joint0, 9)
  near(state.values.arm_joint1, 6)
  near(state.values.y, 8)
  assert.throws(() => createLucidState({ rig: { derived: { x: 'y', y: 'x' } } }), /Cyclic/)
  assert.throws(() => state.set('x', NaN), /Invalid/)
  assert.throws(() => state.set('x', [0, 0, 0]), /Invalid/)
  assert.throws(() => state.set('__proto__', 1), /Invalid/)
  assert.throws(() => state.step(-1), /timestep/)
})

test('gait phase and fixed-step stance agree at 6 and 90 Hz', () => {
  const rig = createLucidState(scene('animation/walk-rig'))
  rig.step(0.43)
  assert.ok(rig.animated)
  near(rig.values.gait_legFL, rig.values.gait_legRR)
  near(rig.values.gait_legFR, -rig.values.gait_legFL)
  const doc = scene('physics/chunky-walk')
  const run = (fps) => {
    const state = createLucidState(doc)
    for (let i = 0; i < 4 * fps; i++) state.step(1 / fps)
    return state.values
  }
  const low = run(6),
    high = run(90)
  for (const b of doc.physics.bodies)
    for (let i = 0; i < 3; i++) near(low['phys_' + b.name][i], high['phys_' + b.name][i])
  assert.ok(low.phys_body[1] > 0)
  assert.ok(low.phys_footFL[1] > low.phys_footFR[1])
})

test('Obstacle Walk accepts lift and forward targets on the same foot, colliding with the balls', () => {
  const state = createLucidState(scene('physics/chunky-obstacle-walk'))
  for (let i = 0; i < 240; i++) state.step(1 / 60)
  assert.ok(state.values.phys_body[2] > 1)
  assert.ok(state.values.phys_body[1] > 0)
  assert.ok(Math.abs(state.values.phys_ball1[2] - 0.5) > 0.1)
  assert.ok(state.values.phys_footFL[2] > 2)
  for (let i = 0; i < 360; i++) state.step(1 / 60)
  assert.ok(state.values.phys_body[2] <= 5.6 + 1e-5)
  state.reset()
  near(state.values.phys_body[2], -2)
})

test('legacy balls use bound vector aliases and respond to gravity, walls and restitution', () => {
  const doc = scene('physics/bouncing-balls')
  const s = createLucidState(doc)
  const { values, params } = s
  assert.equal(values.ball1Pos, values.phys_ball1)
  s.step(0.1)
  assert.ok(values.ball1Pos[1] < 2.5)
  assert.equal(params.ball1Pos[1], 2.5)
  s.set('gravity', [0, 0, 0])
  s.set('ball1Pos', [-1.4, 2, 0])
  s.impulse('ball1', [-3, 0, 0])
  s.step(0.15)
  assert.ok(values.ball1Pos[0] > -1.4)
  near(values.ball1Pos[1], 2)
  s.set('restitution', 0)
  s.set('ball1Pos', [-1.4, 2, 0])
  const reloaded = createLucidState(doc, s.params)
  for (const state of [s, reloaded]) {
    state.impulse('ball1', [-3, 0, 0])
    state.step(0.15)
    near(state.values.ball1Pos[0], -1.45)
  }
  s.reset()
  assert.deepEqual(values.ball1Pos, doc.params.ball1Pos.value)
  const b = createLucidState(scene('physics/bouncing-ball'))
  let previous = 3,
    rising = false
  for (let i = 0; i < 150; i++) {
    const y = b.step(1 / 60).phys_ball[1]
    if (y > previous + 0.01) rising = true
    assert.ok(y >= -1.7)
    previous = y
  }
  assert.ok(rising)
})

test('equal mass elastic collision transfers momentum to the stationary sphere', () => {
  const s = createLucidState({
    physics: {
      enabled: true,
      gravity: [0, 0, 0],
      damping: 1,
      bodies: [
        { name: 'a', pos: [-1, 0, 0], radius: 0.2, restitution: 1 },
        { name: 'b', pos: [0, 0, 0], radius: 0.2, restitution: 1 },
      ],
    },
  })
  s.impulse('a', [2, 0, 0])
  s.step(0.8)
  near(s.values.phys_a[0], -0.4, 0.02)
  near(s.values.phys_b[0], 1, 0.02)
})
