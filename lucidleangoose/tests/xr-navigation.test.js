import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tourControls, xrPacing } from '../src/engine/xr-navigation.js'
import { createRig } from '../src/engine/rook-xr.js'
import { PerspectiveCamera, Vector3, Quaternion } from 'three'

const hand = (handedness) => ({
  handedness,
  gamepad: { axes: [0, 0, 0, 0], buttons: Array.from({ length: 6 }, () => ({ pressed: false })) },
})
function input() {
  const l = hand('left'),
    r = hand('right')
  const state = { open: false, current: 0, selected: 0, items: [1, 2, 3] }
  const controls = tourControls()
  function step(ms, buttons = '', x = 0, y = 0) {
    for (const [source, key, i] of [
      [l, 'X', 4],
      [l, 'Y', 5],
      [r, 'A', 4],
      [r, 'B', 5],
      [r, 'T', 0],
      [r, 'R', 3],
    ])
      source.gamepad.buttons[i].pressed = buttons.includes(key)
    l.gamepad.axes[2] = x
    l.gamepad.axes[3] = y
    return controls.sample([l, r], ms, state)
  }
  step(0)
  return { step, state, controls }
}
test('A held through a menu selection cannot turn into an interaction in another world', () => {
  const { step, state, controls } = input()
  assert.equal(step(20, 'X'), 'open')
  assert.equal(step(32, 'X'), undefined)
  assert.equal(step(52, '', -1), 'move')
  assert.equal(state.selected, 2)
  assert.equal(step(64, 'A'), 'visit')
  state.open = false
  assert.equal(step(320, 'A'), undefined)
  controls.reset()
  assert.equal(step(360, 'A'), undefined)
  step(380)
  assert.equal(step(400, 'A'), 'act')
  assert.equal(step(428, 'T'), 'act')
  assert.equal(step(444, 'R'), 'recenter')
  assert.equal(step(460, 'Y'), 'mode')
  assert.equal(step(472, 'Y'), undefined)
})
test('Stick dead zone, menu repeat, cancel and resume are edge-triggered', () => {
  const { step, state } = input()
  step(14, 'X')
  assert.equal(step(28, '', 0.45), undefined)
  step(42, '', 0, 1)
  assert.equal(state.selected, 1)
  assert.equal(step(130, '', 0, 1), undefined)
  step(450, '', 0, 1)
  assert.equal(state.selected, 2)
  assert.equal(step(490, 'B'), 'close')
  assert.equal(state.open, false)
  step(505, 'X')
  assert.equal(state.selected, 0)
  assert.equal(step(520, 'A'), 'close')
})
test('Stationary screen reserves every other beat for pose updates and ignores stale timings', () => {
  for (const hz of [72, 90]) {
    const pace = xrPacing(true, true, hz)
    for (let i = 0; i <= hz; i++) {
      const time = (1000 * i) / hz
      if (pace.tick(time)) pace.submit(time)
    }
    assert.equal(pace.tracking, hz)
    assert.equal(pace.fps, hz / 2)
    assert.equal(pace.scale, 1)
    pace.reset()
    assert.equal(pace.tick(40000), true)
    assert.equal(pace.fps, hz / 2)
  }
})
test('A slow stereo view loses at most a fifth of each dimension and recovers when stable', () => {
  const pace = xrPacing(true, false, 72)
  for (let i = 0; i <= 216; i++) {
    const time = (i * 1000) / 72
    if (pace.tick(time) && i % 4 === 0) pace.submit(time)
  }
  assert.equal(pace.scale, 0.8)
  assert.equal(pace.tracking, 72)
  assert.equal(pace.fps, 18)
  for (let i = 217; i <= 648; i++) {
    const time = (i * 1000) / 72
    if (pace.tick(time)) pace.submit(time)
  }
  assert.equal(pace.scale, 1)
})
test('Scene rig keeps the horizon level, target scale stable and real leaning proportional', () => {
  const rig = createRig()
  const head = {
    position: new Vector3(5, 1.7, 2),
    orientation: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.87),
  }
  const camera = new PerspectiveCamera(),
    placed = new PerspectiveCamera()
  const target = new Vector3(0, 3, 0)
  camera.position.set(1, 5, 12)
  rig.centerScene(head, camera, target)
  rig.pose(placed, head)
  assert.ok(placed.position.distanceTo(camera.position) < 1e-9)
  assert.ok(
    placed
      .getWorldDirection(new Vector3())
      .distanceTo(target.clone().sub(camera.position).setY(0).normalize()) < 1e-8,
  )
  const units = rig.units
  camera.position.addScalar(2)
  rig.followScene(camera, target)
  rig.pose(placed, { ...head, position: head.position.clone().setY(1.9) })
  assert.equal(rig.units, units)
  assert.ok(Math.abs(placed.position.y - camera.position.y - 0.2 * units) < 1e-9)
})
