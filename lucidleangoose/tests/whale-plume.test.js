import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createWhalePlume } from '../src/worlds/whale-plume.js'

function measure(plume) {
  const rows = plume.material.uniforms.gaussians.value.image.data
  let top = 0,
    left = Infinity,
    right = -Infinity,
    mass = 0
  for (let j = 0; j < plume.splatCount * 16; j += 16) {
    const alpha = rows[j + 15]
    if (!alpha) continue
    assert.ok(alpha > 0 && alpha <= 1)
    top = Math.max(top, rows[j + 1])
    left = Math.min(left, rows[j])
    right = Math.max(right, rows[j])
    mass += alpha * rows[j + 8] * rows[j + 9]
  }
  return { top, width: right - left, mass }
}

test('A blow rises from the moving nostrils, opens into a fan and disperses', () => {
  const plume = createWhalePlume()
  const origin = new Vector3(-2, 0.22, 0.3),
    velocity = new Vector3(-1.85, 0.23, 0.12)
  assert.ok(plume.splatCount <= 256 && !plume.visible)
  plume.update(0.05, origin, velocity)
  assert.ok(plume.visible)
  assert.deepEqual(plume.position, origin)
  const jet = measure(plume)
  assert.ok(jet.top > 0 && jet.top < 1 && jet.width < 0.5)
  plume.update(0.85, origin, velocity)
  const cloud = measure(plume)
  assert.ok(cloud.top >= 3 && cloud.top <= 4 && cloud.width > 1.75)
  plume.update(3.45, origin, velocity)
  assert.ok(measure(plume).mass < cloud.mass * 0.01)
  plume.update(3.5)
  assert.ok(!plume.visible)
  assert.deepEqual(origin.toArray(), [-2, 0.22, 0.3])
  assert.deepEqual(velocity.toArray(), [-1.85, 0.23, 0.12])
  plume.geometry.dispose()
  plume.material.dispose()
})

test('A backwards seek reuses buffers and reconstructs the same blow even after a different pass', () => {
  const plume = createWhalePlume()
  const origin = new Vector3(1, 0.1, 2),
    velocity = new Vector3(2, 0.12, -0.4)
  const texture = plume.material.uniforms.gaussians.value
  const rows = texture.image.data
  plume.update(0.16, origin, velocity)
  const before = rows.slice()
  const sphere = plume.geometry.boundingSphere.clone()
  plume.update(1.54, velocity, origin)
  assert.notDeepEqual(rows, before)
  plume.update(-1)
  assert.ok(!plume.visible)
  plume.update(0.16, origin, velocity)
  assert.equal(texture.image.data, rows)
  assert.deepEqual(rows, before)
  assert.deepEqual(plume.geometry.boundingSphere, sphere)
  plume.geometry.dispose()
  plume.material.dispose()
})
