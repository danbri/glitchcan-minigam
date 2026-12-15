// Continuous movement from sticks and held keys (src/engine/nav-drive.js, docs/navigation-20261215.md section 2):
// the layout, the dead zone, the comfort limits (rate of change, reduced motion), the move over a plane and over a
// globe; and a fake foafos host whose stick messages reach the drive through the real finkgame SDK.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { Vector3 } from 'three'
import { DRIVE, createDrive, groundAxes, groundSpeed, sticksOfPad, travel, wantFrom } from '../src/engine/nav-drive.js'

const require = createRequire(import.meta.url)
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e

test('the layout: left stick moves and slides, right stick turns and goes in or out; keys add', () => {
  assert.deepEqual(wantFrom({ l: [0, 1], r: [0, 0] }), { fwd: 1, side: 0, turn: 0, climb: 0 })
  assert.deepEqual(wantFrom({ l: [0, 0], r: [-1, 0] }), { fwd: 0, side: 0, turn: -1, climb: 0 })
  assert.deepEqual(wantFrom({ l: [1, 0], r: [0, 0] }), { fwd: 0, side: 1, turn: 0, climb: 0 })
  assert.deepEqual(wantFrom({ l: [0, 0], r: [0, 1] }), { fwd: 0, side: 0, turn: 0, climb: -1 })
  assert.deepEqual(wantFrom(null, new Set(['w', 'a', 'e', '+'])), { fwd: 1, side: -1, turn: 1, climb: -1 })
  assert.deepEqual(wantFrom(null, new Set(['arrowdown', 'arrowright', 'q', '-'])), { fwd: -1, side: 1, turn: -1, climb: 1 })
  // stick and key together clamp at 1
  assert.equal(wantFrom({ l: [0, 1], r: [0, 0] }, new Set(['w'])).fwd, 1)
})

test('the dead zone: a resting stick is still; past it the value starts from 0', () => {
  assert.equal(wantFrom({ l: [0.1, -0.11], r: [0.12, 0] }).fwd, 0)
  assert.equal(wantFrom({ l: [0.1, -0.11], r: [0.12, 0] }).side, 0)
  const w = wantFrom({ l: [0, 0.2], r: [0, 0] }).fwd
  assert.ok(w > 0 && w < 0.1, String(w))
})

test("a gamepad's axes: left 0 1, right 2 3, y turned so up is +", () => {
  assert.deepEqual(sticksOfPad({ axes: [0.6, -0.5, 0.1, 0.9] }), { l: [0.6, 0.5], r: [0.1, -0.9] })
  assert.deepEqual(sticksOfPad({}), { l: [0, -0], r: [0, -0] })
})

test('comfort: a speed rises at most DRIVE.ACCEL a second and falls at most DRIVE.DECEL', () => {
  const d = createDrive()
  const dt = 1 / 60
  const want = { fwd: 1, side: 0, turn: 0, climb: 0 }
  let prev = 0
  let t = 0
  while (d.v.fwd < 1 && t < 5) {
    d.step(want, dt)
    assert.ok(d.v.fwd - prev <= DRIVE.ACCEL * dt + 1e-12, 'rise per frame')
    prev = d.v.fwd
    t += dt
  }
  assert.ok(near(t, 1 / DRIVE.ACCEL, 2 * dt), 'full speed after 1/ACCEL s: ' + t)
  // release: down to rest within 1/DECEL s, never in one frame
  d.step({ fwd: 0 }, dt)
  assert.ok(d.v.fwd > 0.9)
  let r = dt
  while (d.moving && r < 5) {
    d.step({ fwd: 0 }, dt)
    r += dt
  }
  assert.ok(near(r, 1 / DRIVE.DECEL, 2 * dt), 'stops after 1/DECEL s: ' + r)
  // reversing goes through 0 at the faster rate, never jumps
  d.step({ fwd: 1 }, 1)
  assert.equal(d.v.fwd, 1)
  d.step({ fwd: -1 }, dt)
  assert.ok(near(d.v.fwd, 1 - DRIVE.DECEL * dt))
  // a long frame (a slow page) is not a jump either: the limit is per second
  const e = createDrive()
  e.step(want, 0.1)
  assert.ok(near(e.v.fwd, DRIVE.ACCEL * 0.1))
})

test('reduced motion: half the top speed, and the motion stops at once on release', () => {
  const d = createDrive()
  for (let i = 0; i < 120; i++) d.step({ fwd: 1, turn: -1 }, 1 / 60, { reduced: true })
  assert.equal(d.v.fwd, DRIVE.REDUCED)
  assert.equal(d.v.turn, -DRIVE.REDUCED)
  d.step({ fwd: 0, turn: 0 }, 1 / 60, { reduced: true })
  assert.equal(d.moving, false)
})

test('ground axes: the view forward on the ground; looking straight down, the screen up; no flip at the nadir', () => {
  const up = new Vector3(0, 1, 0)
  const [f, r] = groundAxes(new Vector3(0, -0.6, -0.8), new Vector3(0, 0.8, -0.6), up)
  assert.ok(f.distanceTo(new Vector3(0, 0, -1)) < 1e-9 && r.distanceTo(new Vector3(1, 0, 0)) < 1e-9)
  const [fd] = groundAxes(new Vector3(0, -1, 0), new Vector3(0, 0, -1), up)
  assert.ok(fd.distanceTo(new Vector3(0, 0, -1)) < 1e-9)
  // near the nadir the forward blends toward the screen's up and stays in the same half
  const [fn] = groundAxes(new Vector3(0, -0.999, -0.0447), new Vector3(0, 0.0447, -0.999), up)
  assert.ok(fn.z < -0.99 && Math.abs(fn.y) < 1e-9)
})

test('travel on a plane shifts eye and target; on a globe the height over the ground holds', () => {
  const pose = { eye: new Vector3(0, 50, 50), target: new Vector3(0, 0, 0) }
  travel(pose, new Vector3(0, 0, -10), new Vector3(0, 0, 0))
  assert.ok(pose.eye.distanceTo(new Vector3(0, 50, 40)) < 1e-9 && pose.target.distanceTo(new Vector3(0, 0, -10)) < 1e-9)
  const C = new Vector3(0, -1000, 0)
  const g = { eye: new Vector3(0, 100, 0), target: new Vector3(0, 0, -50) }
  const h0 = g.eye.distanceTo(C)
  const P = new Vector3(0, 0, 0)
  for (let i = 0; i < 100; i++) travel(g, new Vector3(0, 0, -5), P, C)
  assert.ok(near(g.eye.distanceTo(C), h0, 1e-6), 'height over the sphere')
  // 500 units of arc at radius 1000: half a radian
  assert.ok(near(Math.atan2(-g.eye.z, g.eye.y + 1000), 0.5, 1e-6))
})

test('ground speed: a share of the range a second, at least MOVE_MIN_M metres', () => {
  assert.equal(groundSpeed(1000), DRIVE.MOVE * 1000)
  assert.equal(groundSpeed(0.1, 0.1), DRIVE.MOVE_MIN_M * 0.1)
})

test('a fake foafos host: its stick messages reach the drive through the real finkgame SDK', () => {
  // the stub window of packages/finkgame/test/run.js: a parent to post to and a message listener
  const listeners = []
  const sent = []
  const win = { addEventListener: (type, fn) => type === 'message' && listeners.push(fn), parent: { postMessage: (m) => sent.push(m) } }
  win.parent.window = win
  const had = globalThis.window
  globalThis.window = win
  try {
    const path = require.resolve('../../packages/finkgame/src/minigame-sdk.js')
    delete require.cache[path]
    const { MinigameSDK } = require(path)
    const sdk = new MinigameSDK()
    // what fink-drift.js and fink-world.js do: sdk.onSticks -> navigation.setSticks
    let level = { l: [0, 0], r: [0, 0] }
    sdk.onSticks((s) => (level = s))
    const deliver = (data) => listeners.forEach((fn) => fn({ data }))
    deliver({ type: 'init', config: {}, variables: {} })
    assert.ok(sent.some((m) => m.type === 'conformance' && m.contracts.includes('sticks')), 'the sticks contract is declared')
    // the host sends levels, only when they change: a thumb up on the left stick, held 1 s, then lifted
    const d = createDrive()
    const pose = { eye: new Vector3(0, 30, 40), target: new Vector3(0, 0, 0) }
    const step = (dt) => {
      const v = d.step(wantFrom(level), dt)
      const [f] = groundAxes(pose.target.clone().sub(pose.eye).normalize(), new Vector3(0, 1, 0), new Vector3(0, 1, 0))
      travel(pose, f.multiplyScalar(v.fwd * groundSpeed(pose.eye.distanceTo(pose.target)) * dt), pose.target)
    }
    deliver({ type: 'sticks', l: [0, 0.95], r: [0, 0] })
    const z0 = pose.target.z
    for (let i = 0; i < 60; i++) step(1 / 60)
    assert.ok(d.v.fwd > 0.9, 'up to speed in a second: ' + d.v.fwd)
    assert.ok(pose.target.z < z0 - 5, 'moved forward (toward -z): ' + pose.target.z)
    deliver({ type: 'sticks' }) // the thumb lifts: the SDK gives zeros
    assert.deepEqual(level, { l: [0, 0], r: [0, 0] })
    for (let i = 0; i < 20; i++) step(1 / 60)
    assert.equal(d.moving, false, 'stopped within a third of a second')
    const zs = pose.target.z
    step(1 / 60)
    assert.equal(pose.target.z, zs)
  } finally {
    globalThis.window = had
  }
})
