import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import {
  age,
  breachStart,
  breachEnd,
  clock,
  gravity,
  heightAt,
  period,
  pose,
  surface,
} from '../src/worlds/breach.js'
import { createSpray } from '../src/worlds/spray.js'
import { createWhale } from '../src/worlds/whale.js'

function close(a, b, tolerance = 1e-6) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} differs from ${b}`)
}

test('the breach decelerates under gravity and loops completely underwater', () => {
  const whale = createWhale()
  const at = (t) => {
    pose(whale, t)
    return whale.position.clone()
  }
  const h = 0.05
  const acceleration = at(-h)
    .add(at(h))
    .addScaledVector(at(0), -2)
    .divideScalar(h * h)
  close(acceleration.x, 0)
  close(acceleration.y, -gravity)
  close(acceleration.z, 0)
  for (const end of [breachStart, breachEnd]) {
    pose(whale, end)
    const p = new Vector3()
    for (let i = 0; i < whale.geometry.attributes.position.count; i++) {
      whale.getVertexPosition(i, p).applyMatrix4(whale.matrix)
      assert.ok(p.y < -0.5)
    }
  }
  whale.dispose()
  whale.geometry.dispose()
  whale.material.dispose()
})

test('a passing crest drives the buoy and dissipates continuously across the loop', () => {
  const x = 10.6,
    z = -4.3
  const signal = (t) => heightAt(x, z, t) - heightAt(x, z, t, false)
  let highest = 0
  for (let i = 0; i <= 24 * period; i++) {
    const t = i / 24
    close(signal(t + period), signal(t))
    close(clock(t + period), clock(t))
    highest = Math.max(signal(t), highest)
    // At real-time speed the steep impact front can rise at ~5.2 m/s.
    assert.ok(Math.abs(signal(t) - signal(t + 0.001)) < 0.006)
  }
  assert.ok(highest > 0.24)
  close(heightAt(80, 0, 3), 0)
})

test('breach, spray and water share a phase even when seeking backwards', () => {
  const whale = createWhale()
  const spray = createSpray(whale)
  const [mist, drops] = spray.children
  const water = surface(whale, spray)
  const u = water.uniforms
  assert.ok(drops.geometry.attributes.position.count > 10000)
  for (const t of [2.23, 11.28, 0, 4.96, -2.7]) {
    const tau = clock(t)
    pose(whale, tau)
    spray.update(tau)
    water.update(t)
    close(drops.material.uniforms.tau.value, u.breachTime.value)
    close(u.endAge.value, age(tau, 0.605))
    close(u.startAge.value, age(tau, -0.89))
    close(u.animal.value.distanceTo(whale.position), 0)
    assert.ok(Number.isFinite(mist.geometry.boundingSphere.radius))
  }
  spray.visible = false
  water.update(1)
  assert.equal(u.activity.value, 0)
  whale.visible = false
  water.update(2)
  assert.ok(u.animal.value.y < -10)
  for (const mesh of [mist, drops, whale]) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  whale.dispose()
})
