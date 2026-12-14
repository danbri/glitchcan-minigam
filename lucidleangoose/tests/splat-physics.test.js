import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Quaternion, Vector3 } from 'three'
import { composeSplats, splatAsset, splatObject } from '../src/engine/splat-library.js'
import { createSplatPhysics } from '../src/engine/splat-physics.js'

function cube() {
  const data = []
  for (const x of [-0.1, 0.1])
    for (const y of [-0.1, 0.1])
      for (const z of [-0.1, 0.1]) data.push(x, y, z, 0, 0, 0, 1, 0.02, 0.02, 0.02, 1, 0.5, 0.7, 0.9)
  return splatAsset('Cube', data)
}
const scene = (...options) => ({ assets: [cube()], objects: options.map((o) => splatObject(0, o)) })
const point = (data, i) => new Vector3().fromArray(data, i * 14)
const span = (data) => point(data, 0).distanceTo(point(data, 7))
const approx = (x, y, eps = 0.0001) => assert.ok(Math.abs(x - y) < eps, x + ' vs ' + y)

test('Rigid-body drop, contact with a static cloud, impulse and rewind preserve authored data', () => {
  const doc = scene({ position: [0, 1, 0] }, { physics: 'static' }, { physics: 'none' })
  const rest = composeSplats(doc)
  const original = rest.slice()
  const sim = createSplatPhysics(doc, rest)
  assert.deepEqual(sim(0), rest)
  assert.ok(sim(0.2)[1] < rest[1] - 0.1)
  let data
  for (let i = 3; i <= 20; i++) data = sim(i * 0.1)
  approx(data[1], 0.14, 0.02)
  assert.deepEqual(data.slice(14 * 8), rest.slice(14 * 8))
  sim.impulse([0, 3, 0])
  assert.ok(sim(2.15)[1] > 0.4)
  approx(span(data), span(rest))
  assert.deepEqual(sim(0), rest)
  assert.deepEqual(rest, original)
  sim.dispose()
})

test('Off-axis impulses rotate a rigid cloud and its Gaussian principal axes', () => {
  const doc = scene({ mass: 2 })
  const rest = composeSplats(doc)
  const sim = createSplatPhysics(doc, rest, { gravity: [0, 0, 0] })
  sim.impulse([0, 1, 0], 0, [0.1, 0, 0])
  const data = sim(0.08)
  const q = new Quaternion().fromArray(data, 3)
  assert.ok(Math.abs(q.z) > 0.05)
  approx(q.length(), 1)
  approx(span(data), span(rest))
  approx(point(data, 0).add(point(data, 7)).y / 2, 0.04, 0.005)
})

test('Soft cage deforms under a local impulse, transfers posed colors and contacts a signed field', () => {
  const doc = scene({ physics: 'soft', position: [0, 1, 0] })
  const rest = composeSplats(doc),
    pose = rest.slice()
  pose[10] = 0.15
  let samples = 0
  const sim = createSplatPhysics(doc, rest, {
    colliders: [
      {
        distanceAt: (p) => {
          samples++
          return p.y
        },
      },
    ],
  })
  sim.impulse([0, 0.3, 0], 0, [0.1, 1.1, 0.1])
  const deformed = sim(0.025, pose)
  assert.ok(Math.abs(span(deformed) - span(rest)) > 0.001)
  assert.equal(deformed[10], pose[10])
  assert.notEqual(deformed, pose)
  let out
  for (let i = 1; i < 120; i++) out = sim(0.025 + i / 60)
  assert.ok(samples > 0 && out.every(Number.isFinite))
  assert.ok(out[1] > -0.03 && out[1] < 0.2)
  assert.deepEqual(pose.slice(11), rest.slice(11))
  sim.dispose()
})

test('Fixed steps give the same state across frame cadences and large swarms stay bounded', () => {
  const doc = scene({ copies: 300, spread: 0.2 })
  const rest = composeSplats(doc)
  const a = createSplatPhysics(doc, rest)
  const b = createSplatPhysics(doc, rest)
  a(0.1)
  a(0.2)
  for (let i = 1; i <= 12; i++) b(i / 60)
  assert.deepEqual(a(0.2), b(0.2))
  assert.throws(() => a(NaN), /elapsed/)
  assert.throws(() => b(0.3, rest.subarray(0, 14)), /size/)
  assert.throws(() => createSplatPhysics(scene({ physics: 'bad' }), rest), /mode/)
})
