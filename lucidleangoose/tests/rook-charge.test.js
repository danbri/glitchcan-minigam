import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createDuel } from '../src/worlds/rook-duel.js'
import { liteSquads, squads } from '../src/worlds/rook-flight.js'
import { fullChargeSeconds } from '../src/worlds/rook-charge.js'
function run(g, seconds, hz = 60) {
  for (let n = 0; n < Math.round(seconds * hz); n++) g.step(0, 1 / hz)
}
function setup() {
  const g = createDuel()
  run(g, 2)
  return g
}
test('Standing holds gather power across input and display rates and retain it at release', () => {
  for (const hz of [6, 30, 60, 90]) {
    const g = setup(),
      c = g.clouds[0]
    assert.ok(g.hold(0.34))
    let speed = 0,
      pitch = 0
    for (let i = 0; i < 5; i++) {
      const [prior, angle, phase] = [g.power, c.spin, c.chargePhase]
      run(g, fullChargeSeconds / 5, hz)
      assert.ok(g.power > prior && g.power <= 1)
      assert.ok(c.spin - angle > speed)
      assert.ok(c.chargePhase - phase > pitch)
      pitch = c.chargePhase - phase
      speed = c.spin - angle
      g.hold(0.34)
    }
    assert.ok(Math.abs(1 - g.power) < 0.0001)
    run(g, 3, hz)
    assert.equal(g.power, 1)
    const snapshot = g.guides.slice()
    g.cast(0.34)
    assert.equal(g.spells[0].power, 1)
    assert.equal(c.power, 1)
    assert.equal(c.serial, 1)
    assert.equal(c.travel, 0)
    assert.equal(c.charge, 0)
    g.step(0, 0)
    for (let k = 0; k < squads; k++) {
      const moved = new Vector3()
        .fromArray(g.guides, k * 8)
        .distanceTo(new Vector3().fromArray(snapshot, k * 8))
      assert.ok(moved < 1e-5)
    }
    run(g, 1.4, hz)
    assert.equal(c.travel, -1)
    assert.equal(g.hp[1], g.limit[1] - 34)
  }
})
test('A boosted throw travels faster and hits harder than a light tap', () => {
  const slow = setup(),
    fast = setup()
  slow.cast(0.43)
  fast.hold(0.43)
  run(fast, 2.5)
  fast.cast(0.43)
  const first = slow.spells[0],
    second = fast.spells[0]
  assert.ok(second.duration < first.duration)
  run(fast, 1.7)
  run(slow, 1.7)
  assert.ok(slow.hp[1] > fast.hp[1])
})
test('Lite keeps three counter-rotating, non-coplanar paths. Their head samples coincide with actual guides', () => {
  const g = setup()
  g.hold(0.43)
  run(g, 2.5)
  const tracks = [[], [], []]
  for (let j = 0; j < 90; j++) {
    g.step(0, 1 / 90)
    assert.ok(g.guides.every(Number.isFinite))
    for (let k = 0; k < liteSquads; k++) {
      const p = new Vector3().fromArray(g.guides, k * 8)
      assert.ok(g.trace(k, 0, new Vector3()).distanceTo(p) < 1e-5)
      if (k < 3) tracks[k].push(p.sub(g.home.position))
    }
  }
  const normal = tracks.map((points) => {
    const centroid = points.reduce((a, b) => a.add(b), new Vector3()).divideScalar(points.length)
    const v = points.map((p) => p.sub(centroid)),
      area = new Vector3()
    for (let i = 1; i < v.length; i++) area.add(v[i - 1].clone().cross(v[i]))
    assert.ok(area.length() > 4)
    return area.normalize()
  })
  assert.ok(normal[0].y * normal[1].y < 0)
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(normal[i].dot(normal[(i + 1) % 3])) < 0.94)
})
test('Cancel, pause, and a subsequent cast have independent charge envelopes', () => {
  const g = setup(),
    c = g.clouds[0]
  g.hold(0.43)
  run(g, 2)
  const phase = c.chargePhase
  g.step(0, 0)
  assert.equal(c.chargePhase, phase)
  g.releaseHold()
  assert.equal(c.energy, 0)
  assert.equal(c.travel, -1)
  assert.equal(c.serial, 0)
  run(g, 1)
  assert.ok(c.light < 0.01)
  g.hold(0.43)
  assert.equal(g.power, 0.43)
  g.cast(0.48)
  assert.equal(c.power, 0.48)
  run(g, 6)
  assert.equal(c.serial, 1)
  assert.equal(g.clouds[1].serial, 1)
})
