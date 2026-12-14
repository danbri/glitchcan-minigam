import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { createGestures, pulse } from '../src/engine/rook-gestures.js'

function setup(...hands) {
  const gesture = createGestures()
  const session = new EventTarget()
  const space = new EventTarget()
  const target = () => ({ transform: { position: new Vector3(), orientation: new Quaternion() } })
  session.inputSources = hands.map((handedness) => ({
    handedness,
    targetRaySpace: target(),
    gripSpace: target(),
    gamepad: { buttons: [{ value: 0 }, { value: 0 }] },
  }))
  const frame = {
    getPose: (source, ref) => {
      assert.equal(ref, space)
      return source.lost ? null : source
    },
  }
  const event = (type, inputSource) =>
    session.dispatchEvent(Object.assign(new Event(type), { inputSource }))
  let time = 0
  function step(dt = 1 / 90) {
    time += dt
    return gesture.sample(frame, session, space, time)
  }
  return { step, event, session, space, gesture, controllers: session.inputSources }
}

test('Casting uses grip position, target ray orientation and one release per trigger', () => {
  const {
    step,
    controllers: [left],
  } = setup('left')
  const trigger = left.gamepad.buttons[0]
  left.gripSpace.transform.position.set(0.5, 1.6, -0.1)
  left.targetRaySpace.transform.orientation.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2)
  assert.equal(step().active, null)
  trigger.value = 0.8
  const start = step()
  assert.ok(start.advance)
  assert.equal(start.active.hand, 'left')
  assert.ok(start.active.held)
  assert.deepEqual(start.active.position, new Vector3(0.5, 1.6, -0.1))
  assert.ok(start.active.direction.distanceTo(new Vector3(-1, 0, 0)) < 1e-7)
  trigger.value = 0.41
  const hold = step()
  assert.ok(hold.active)
  assert.equal(hold.advance, false)
  trigger.value = 0.23
  const { active, released } = step()
  assert.equal(active, null)
  assert.equal(released.source, left)
  assert.ok(released.power >= 0.34 && released.power < 0.4)
  assert.equal(released.speed, 0)
  left.gripSpace.transform.position.z += 0.05
  assert.equal(step().released, null)
  assert.equal(released.position.z, -0.1)
})

test('Pullback stores power and physical sweeps steer the throw consistently at 60 and 90 Hz', () => {
  function sweep(hz, draw, move) {
    const {
      step,
      controllers: [right],
    } = setup('right')
    const grip = right.gripSpace.transform.position
    const trigger = right.gamepad.buttons[0]
    trigger.pressed = true
    step()
    for (let n = 1; n <= hz; n++) {
      const t = n / hz
      grip.z = draw ? Math.min(0.3, t * 0.6) : 0
      if (move && t > 0.8) {
        grip.x = (t - 0.8) * 1.6
        grip.z -= (t - 0.8) * 1.76
      }
      trigger.pressed = n < hz
      const result = step(1 / hz)
      if (n === hz) return result.released
    }
  }
  const steady = sweep(90, false, false)
  const pulled = sweep(90, true, false)
  const a = sweep(60, true, true),
    b = sweep(90, true, true)
  assert.ok(pulled.power > steady.power + 0.1)
  assert.ok(a.power > 0.99 && b.power > 0.99)
  assert.ok(a.speed > 2 && Math.abs(a.speed - b.speed) < 0.03)
  assert.ok(a.direction.distanceTo(b.direction) < 0.01)
  assert.ok(a.direction.x > 0.2 && a.direction.z < -0.9)
  assert.ok(Math.abs(a.direction.length() - 1) < 1e-7)
})

test('A seated wrist flick accelerates a cast without translating the grip', () => {
  const {
    step,
    controllers: [source],
  } = setup('right')
  source.gamepad.buttons[0].pressed = true
  step()
  for (let n = 1; n <= 7; n++) {
    source.targetRaySpace.transform.orientation.setFromAxisAngle(new Vector3(1, 0, 0), 0.105 * n)
    step()
  }
  source.gamepad.buttons[0].pressed = false
  const result = step().released
  assert.ok(result.speed > 1)
  assert.ok(result.direction.y > 0.68)
  assert.deepEqual(result.position, new Vector3())
})

test('A second trigger or squeeze casts a ward without a second throw or advance', () => {
  const {
    step,
    controllers: [a, b],
  } = setup('left', 'right')
  a.gamepad.buttons[0].value = 1
  assert.ok(step().advance)
  b.gamepad.buttons[0].value = 1
  const held = step()
  assert.equal(held.active.source, a)
  assert.ok(!held.advance && held.ward)
  a.gamepad.buttons[0].value = 0
  assert.equal(step().released.source, a)
  assert.equal(step().active, null)
  b.gamepad.buttons[0].value = 0
  assert.equal(step().released, null)
  a.gamepad.buttons[1].value = 1
  assert.equal(step().ward, true)
  a.gamepad.buttons[1].value = 0
  assert.equal(step().ward, false)
})

test('Input loss, occlusion and origin resets cancel gestures cleanly', () => {
  for (const loss of ['pose', 'hidden', 'recenter', 'gap', 'disconnect', 'jump']) {
    const {
      step,
      space,
      controllers,
      controllers: [source],
      session,
    } = setup('left')
    const trigger = source.gamepad.buttons[0]
    trigger.pressed = true
    assert.ok(step().active)
    if (loss === 'pose') source.targetRaySpace.lost = true
    if (loss === 'hidden') session.visibilityState = 'visible-blurred'
    if (loss === 'recenter') space.dispatchEvent(new Event('reset'))
    if (loss === 'disconnect') controllers.pop()
    if (loss === 'jump') source.gripSpace.transform.position.x = 1.7
    const dropped = step(loss === 'gap' ? 0.5 : 0.015)
    assert.ok(!dropped.active && !dropped.released && !dropped.ward, loss)
    source.targetRaySpace.lost = false
    session.visibilityState = 'visible'
    if (loss === 'disconnect') controllers.push(source)
    else assert.ok(!step().active, loss)
    trigger.pressed = false
    assert.ok(!step().released, loss)
    trigger.pressed = true
    assert.ok(step().advance, loss)
  }
})

test('Select/squeeze fallback handles hand tracking and short pinches between frames', () => {
  const {
    step,
    event,
    gesture,
    controllers: [source],
  } = setup('right')
  delete source.gamepad
  delete source.gripSpace
  step()
  event('selectstart', source)
  assert.ok(step().active)
  event('squeezestart', source)
  assert.ok(step().ward)
  event('squeezeend', source)
  event('selectend', source)
  assert.ok(step().released)
  event('selectstart', source)
  event('selectend', source)
  const short = step()
  assert.ok(short.released && short.advance && !short.ward)
  assert.equal(step().released, null)
  gesture.reset()
  event('selectstart', source)
  assert.equal(step().active, null)
})

test('Haptics support both Gamepad APIs and tolerate actuator failure', () => {
  let args
  pulse(
    {
      gamepad: {
        hapticActuators: [
          {
            pulse(...values) {
              args = values
            },
          },
        ],
      },
    },
    2,
    74,
  )
  assert.deepEqual(args, [1, 74])
  pulse(
    {
      gamepad: {
        vibrationActuator: {
          playEffect(...values) {
            args = values
          },
        },
      },
    },
    0.8,
    75,
  )
  assert.deepEqual(args, ['dual-rumble', { duration: 75, strongMagnitude: 0.8, weakMagnitude: 0.4 }])
  pulse({
    gamepad: {
      hapticActuators: [
        {
          pulse() {
            throw Error('lost')
          },
        },
      ],
    },
  })
  pulse({
    gamepad: {
      hapticActuators: [
        {
          pulse() {
            return Promise.reject(Error('unavailable'))
          },
        },
      ],
    },
  })
  pulse({})
})

test('Quest A and B coexist with trigger and grip without duplicate edges or X/Y actions', () => {
  const {
    step,
    controllers: [left, right],
  } = setup('left', 'right')
  for (const hand of [left, right]) {
    hand.gamepad.mapping = 'xr-standard'
    hand.gamepad.buttons = Array.from({ length: 6 }, () => ({ value: 0 }))
  }
  step()
  left.gamepad.buttons[4].value = left.gamepad.buttons[5].value = 1
  const ignored = step()
  assert.equal(ignored.active, null)
  assert.equal(ignored.ward, false)
  const buttons = right.gamepad.buttons
  buttons[4].value = 1
  const held = step()
  assert.equal(held.active.assisted, true)
  assert.equal(held.advance, true)
  buttons[5].value = buttons[0].value = 1
  assert.equal(step().ward, true)
  buttons[4].value = 0
  assert.equal(step().released, null)
  buttons[0].value = buttons[5].value = 0
  assert.equal(step().released.assisted, true)
  assert.equal(step().released, null)
  buttons[0].value = 1
  assert.equal(step().active.assisted, false)
})
