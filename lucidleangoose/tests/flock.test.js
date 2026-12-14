import test from 'node:test'
import assert from 'node:assert/strict'
import { World } from '../src/engine/world.js'
import { addFlock } from '../src/worlds/flock.js'

test('two swift batches keep local flight and accept short commands only for the leader', () => {
  const world = new World()
  const flock = addFlock(world)
  const [bodies, wings] = world.objects.get('swifts').children
  assert.equal(flock.count, 150)
  assert.equal(bodies.count, 150)
  assert.equal(wings.count, 300)
  const river = (z) => Math.sin(z / 30) * 10
  flock.rebase({ x: 0, z: 0 }, { z: 0 }, river)
  const data = bodies.instanceMatrix.array
  const xyz = Array.from(data.slice(12, 15))
  flock.rebase({ x: 0, z: -256 }, { z: 0 }, river)
  assert.ok(Math.abs(data[14] - xyz[2] - 256) < 1e-4)
  assert.equal(data[12], xyz[0])
  let now = 1000
  world.controls.now = () => now
  const command = { seq: 1, sentAt: now, ttlMs: 400, move: [0.4, 0.5], look: [0, 0.6] }
  assert.equal(world.controls.receive({ ...command, agent: 'swift-0' }), true)
  assert.equal(world.controls.receive({ ...command, agent: 'swift-1' }), false)
  const inner = wings.instanceMatrix.array.slice(0, 12)
  world.step(0.08)
  assert.notDeepEqual(wings.instanceMatrix.array.slice(0, 12), inner)
  now += 400
  world.step(0.08)
  assert.equal(world.controls.status('swift-0').mode, 'local')
  flock.rebase({ x: 0, z: -2e7 }, { z: -2e7 }, river)
  for (let i = 0; i < 150; i++) {
    assert.ok(Math.abs(data[16 * i + 14]) < 250)
    assert.ok(data[16 * i + 13] > 10 && data[16 * i + 13] < 48)
  }
  world.dispose()
  assert.equal(world.controls.status('swift-0'), null)
})
