import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Scene } from 'three'
import { planeTrees } from '../src/worlds/londonLandscape.js'
import { reactiveTrees } from '../src/worlds/reactive-trees.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import { patrolRoute } from '../src/worlds/patrol-route.js'
import map from '../public/london/map.json' with { type: 'json' }

function setup(group, scene = new Scene()) {
  const actor = new Group()
  scene.add(group, actor)
  group.scale.setScalar(0.1)
  actor.position.y = 0.398
  const trees = reactiveTrees(scene)
  const mesh = (name) => group.getObjectByName(name)
  const trunks = mesh('London planes · trunks and boughs').instanceMatrix
  const crowns = mesh('London planes · leaf sprays').instanceMatrix
  const leaves = mesh('Plane leaves · wing wash')
  return { trunks, crowns, leaves, actor, step: (dt, signals) => trees.step(dt, actor, signals) }
}

test('Street trees shed tumbling leaves on Squibb’s approach to Jubilee Park and settle after he leaves', () => {
  const group = wharfDetail(map)
  const { trunks, crowns, leaves, actor, step } = setup(group)
  const wood = trunks.array.slice(),
    foliage = crowns.array.slice()
  actor.position.copy(patrolRoute.getPointAt(0.56))
  for (let i = 0; i < 10; i++) step(1 / 30, { gust: 1 })
  assert.ok(leaves.count > 50 && leaves.count <= 192)
  assert.ok(leaves.instanceMatrix.version && leaves.instanceColor.version)
  assert.ok(leaves.instanceMatrix.array.every(Number.isFinite))
  let moved = 0
  for (let i = 0; i < trunks.count * 16; i += 16) {
    // Root and contact patch stay put. The branch forks stay registered
    // with their leaf sprays even during a pronounced bend.
    assert.deepEqual(trunks.array.slice(i + 12, i + 15), wood.slice(i + 12, i + 15))
    assert.deepEqual(trunks.array.slice(i, i + 16), crowns.array.slice(i, i + 16))
    const dx = wood[i + 12] - actor.position.x * 10,
      dz = wood[i + 14] - actor.position.z * 10
    if (Math.hypot(dx, dz) > 18) assert.deepEqual(trunks.array.slice(i, i + 16), wood.slice(i, i + 16))
    if (Math.hypot(trunks.array[i + 4], trunks.array[i + 6]) > 2) {
      moved++
      assert.ok(trunks.array[i + 4] * dx + trunks.array[i + 6] * dz > 0)
    }
  }
  assert.ok(moved >= 2)
  assert.deepEqual(crowns.array.slice(trunks.count * 16), foliage.slice(trunks.count * 16))
  const version = leaves.instanceMatrix.version
  step(0, {})
  assert.equal(leaves.instanceMatrix.version, version)
  step(0.1, {})
  assert.ok(leaves.instanceMatrix.version > version)
  actor.position.y = 20
  for (let i = 0; i < 32; i++) step(0.2, { gust: 1 })
  assert.equal(leaves.count, 0)
  assert.deepEqual(trunks.array, wood)
  assert.deepEqual(crowns.array, foliage)
  const still = trunks.version
  step(0.2, { gust: 1 })
  assert.equal(trunks.version, still)
})

test('Downstrokes affect nearby trees and visibility changes immediately clear the reaction', () => {
  assert.equal(reactiveTrees(new Scene()), null)
  const group = new Group()
  planeTrees(group, [[3, 3.8, 0, 7, 8, 7, 0xeeeeee]])
  const { trunks, leaves, actor, step } = setup(group)
  const initial = trunks.array.slice()
  step(0.15, { beat: 1, foldWings: 0 })
  step(0.15, { beat: -1, foldWings: 0 })
  assert.ok(leaves.count > 18)
  assert.ok(trunks.array[4] > 0)
  for (const node of [group, actor]) {
    node.visible = false
    step(0, {})
    assert.equal(leaves.count, 0)
    assert.deepEqual(trunks.array, initial)
    node.visible = true
    step(0.2, { gust: 1 })
    assert.ok(leaves.count > 0)
  }
})
