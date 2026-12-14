import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, Vector3 } from 'three'
import { wharfFlock } from '../src/worlds/wharf-flock.js'
import { sampleFlight, period } from '../src/worlds/sky-route.js'
import map from '../public/london/map.json' with { type: 'json' }

test('A bounded gull flock shares five meshes and rises locally when startled', () => {
  const exposed = new Group(),
    control = new Group()
  const birds = wharfFlock(exposed),
    baseline = wharfFlock(control)
  assert.equal(exposed.children.length, 5)
  assert.ok(birds.count >= 60)
  for (const batch of exposed.children) {
    assert.ok(batch.isInstancedMesh)
    assert.equal(batch.count, birds.count)
    assert.ok(batch.geometry.getAttribute('color'))
    assert.ok(batch.geometry.attributes.position.array.every(Number.isFinite))
  }
  for (let i = 1; i <= 90; i++) {
    birds.step(i / 30, 1 / 30, { x: 145, y: 7, z: 169, fire: 1 })
    baseline.step(i / 30, 1 / 30, null)
  }
  const a = exposed.children[0].instanceMatrix.array,
    b = control.children[0].instanceMatrix.array
  let rising = 0,
    quiet = 0
  for (let i = 13; i < a.length; i += 16) {
    if (a[i] > b[i] + 2) rising++
    if (a[i] === b[i]) quiet++
  }
  assert.ok(rising >= 3 && quiet >= 45)
  const paused = a.slice()
  birds.step(3, 0, null)
  assert.deepEqual(a, paused)
})

test('Bodies and extended wings remain clear of mapped towers during the patrol', () => {
  const scene = new Group(),
    birds = wharfFlock(scene)
  const roof = map.buildings.map(([height, , , , ring]) => {
    const xs = [],
      zs = []
    for (let i = 0; i < ring.length; i += 2) {
      xs.push(ring[i] / 10)
      zs.push(ring[i + 1] / 10)
    }
    return {
      height: height + 3.8,
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      z0: Math.min(...zs),
      z1: Math.max(...zs),
    }
  })
  const body = scene.children[0],
    position = new Vector3(),
    mat = new Matrix4()
  // At most twice the largest orbit radius plus drift from a starting point.
  const local = Array.from({ length: birds.count }, (_, i) => {
    body.getMatrixAt(i, mat)
    const { x, z } = position.setFromMatrixPosition(mat)
    return roof.filter((r) => x + 240 >= r.x0 && x - 240 <= r.x1 && z + 240 >= r.z0 && z - 240 <= r.z1)
  })
  for (let frame = 1; frame <= period * 10; frame++) {
    const t = frame / 10
    birds.step(t, 0.1, sampleFlight(t))
    for (let i = 0; i < birds.count; i++) {
      body.getMatrixAt(i, mat)
      const { x, y, z } = position.setFromMatrixPosition(mat)
      assert.ok(Number.isFinite(x + y + z) && y > 3)
      for (const r of local[i]) {
        if (y > r.height + 1 || x < r.x0 - 1 || x > r.x1 + 1 || z < r.z0 - 1 || z > r.z1 + 1) continue
        assert.fail('Gull ' + i + ' close to building at ' + t + ' s')
      }
    }
  }
})
