import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { traffic } from '../src/worlds/londonTraffic.js'
import { movingSupports } from '../src/engine/moving-support.js'

test('foredecks and contact anchors agree over turns, through the old wrap and while hidden', () => {
  const s = movingSupports(),
    updates = []
  const group = traffic((fn) => updates.push(fn), s)
  const boats = group.children.filter((c) => c.name.startsWith('thames-ferry-'))
  assert.equal(boats.length, 4)
  let maxSpeed = 0,
    maxSlip = 0
  const previous = []
  const spot = (b) => new Vector3(2, 3, 17.5).applyEuler(b.rotation).add(b.position)
  for (const b of boats) {
    const hit = s.sample(spot(b))
    assert.equal(hit.id, b.name)
    s.load(b.name, hit)
    assert.ok(!s.evict(b.name))
  }
  group.visible = false
  for (let i = 0; i <= 12000; i++) {
    for (const f of updates) f(i * 0.125)
    for (const [j, b] of boats.entries()) {
      const hit = s.anchor(b.name),
        p = spot(b)
      maxSlip = Math.max(maxSlip, p.distanceTo(hit))
      if (i) maxSpeed = Math.max(maxSpeed, p.distanceTo(previous[j]) * 8)
      previous[j] = p
    }
  }
  console.log({ maxSpeed, maxSlip })
  assert.ok(maxSlip < 1e-8)
  assert.ok(maxSpeed < 17)
})
