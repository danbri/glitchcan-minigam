import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSparring } from '../src/worlds/spar-physics.js'

function contest(big, lead) {
  const s = createSparring()
  s.setParams(big, { mass: 12, strength: 2 })
  s.setParams(1 - big, { mass: 3, strength: 0.4 })
  s.reset(lead)
  s.grab(lead)
  return s
}

for (const i of [0, 1]) {
  const name = i ? 'Silver' : 'Red'
  test(
    name + ' braces, turns under load and releases the other fox into a ballistic flight and slide',
    () => {
      const s = contest(i, i),
        a = s.actors[i],
        b = s.actors[1 - i]
      let holds = 0,
        load = 0,
        onset,
        landing,
        height = 0,
        speed = 0
      const labels = new Set()
      for (let tick = 0; tick < 336; tick++) {
        s.step(1 / 120)
        labels.add(s.label)
        if (s.grapple) {
          assert.ok(s.impact && s.impact.time <= s.grapple.time)
          assert.equal(s.grapple.leader, i)
          assert.equal(a.grip, b.caught)
          assert.equal(a.caught + b.grip, 0)
          assert.deepEqual(a.grabPoint, b.grabPoint)
          assert.ok(a.contactForce.clone().add(b.contactForce).length() < 1e-10)
          load = Math.max(s.grapple.tension, load)
          holds++
        }
        if (!s.release) continue
        assert.equal(a.grip + b.caught, 0)
        const v = Math.hypot(b.velocity.x, b.velocity.z)
        if (!onset) {
          assert.ok(s.release.flung && !s.release.broken)
          assert.ok(Math.abs(s.release.arc) > 2.8)
          onset = b.position.clone()
          speed = v
          assert.ok(3 < speed && speed < 4)
          assert.equal(s.release.speed, speed)
        }
        if (b.position.y > 0) {
          height = Math.max(height, b.position.y)
          assert.ok(Math.abs(v - speed) < 1e-6)
          // The takeoff step includes the last ground reaction before release.
          if (b.time - s.release.time > 1.01 / 120) assert.equal(b.groundForce.length(), 0)
        } else if (!landing) {
          landing = b.position.clone()
          assert.ok(b.tumble > 0.85 && b.skid > 0.85)
        }
      }
      for (const phase of ['Leg hold', 'Swing', 'Thrown', 'Slide']) assert.ok(labels.has(phase))
      assert.ok(load > 40 && holds > 90 && height > 0.09)
      assert.ok(landing.distanceTo(onset) > 0.8)
      assert.ok(b.position.distanceTo(landing) > 0.65)
      assert.ok(Math.hypot(b.velocity.x, b.velocity.z) < speed)
      assert.ok(b.tumble < 0.05)
    },
  )

  test(name + ' loses the hold against a much heavier, stronger fox', () => {
    const s = contest(1 - i, i)
    s.step(1)
    assert.equal(s.release?.leader, i)
    assert.ok(s.release.broken && !s.release.flung)
    assert.equal(s.actors[1 - i].tumble, 0)
    assert.equal(s.actors[1 - i].position.y, 0)
    assert.ok(s.release.speed < 0.5)
  })
}

test('A queued challenge waits until separation, resetting clears both the grip and the queue', () => {
  const s = contest(0, 0)
  s.step(0.88)
  assert.ok(s.grapple)
  s.grab(1)
  assert.equal(s.grapple.leader, 0)
  for (let t = 0; t < 360 && !s.round; t++) s.step(1 / 120)
  assert.equal(s.round, 1)
  assert.equal(s.leader, 1)
  assert.equal(s.phase, 'load')
  s.reset()
  assert.equal(s.grapple, null)
  assert.equal(s.release, null)
  assert.equal(s.phase, 'watch')
  for (const a of s.actors) {
    assert.equal(a.grip + a.caught + a.tumble, 0)
    assert.equal(a.release, null)
  }
  s.step(1)
  assert.equal(s.leader, 0)
})
