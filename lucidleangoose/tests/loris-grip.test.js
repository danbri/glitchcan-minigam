import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { measureStance, measureStand } from '../scripts/stance-contact.mjs'
import { lorisSim } from '../src/worlds/loris-body.js'
import { branches, loris } from '../src/worlds/loris.js'

test('loris grips carry the body, release once per stride and stay on the bark', () => {
  assert.ok(Math.abs(measureStand(lorisSim()).sag) < 0.02)
  for (const speed of [0.05, 0.15]) {
    const sim = lorisSim()
    let samples = 0, load = 0, supported = 0
    const result = measureStance(sim, {
      speed,
      step(s, dt, v) {
        s.step(dt, { speed: v })
        let bearing = 0
        for (const limb of s.limbs) {
          assert.ok(limb.force[1] >= 0, 'the branch cannot pull a limb down')
          if (limb.force[1] > 0.05) bearing++
          load += limb.force[1]
        }
        if (bearing >= 3) supported++
        samples++
      },
    })
    const what = JSON.stringify({ result, load: load / samples, supported: supported / samples })
    assert.ok(result.stances >= 8 && result.touchdowns === 1, what)
    assert.ok(result.slip < 0.05 && result.slipMax < 0.1 && Math.abs(result.sag) < 0.02, what)
    assert.ok(supported / samples > 0.9 && Math.abs(load / samples - 9.81 * sim.body.trunk.mass) < 0.5, what)
  }
})

test('the two studio climbs rest on the upper tangent of each drawn branch', () => {
  const world = { add: (_, object) => object, animate() {} }
  loris(world, null, 'climb')
  const tree = branches().defs.Tree.children
  for (const [i, id] of ['limbA', 'limbB'].entries()) {
    const { start, end, r1, r2 } = tree.find((node) => node.id === id).params
    const actor = world.lorises[i]
    const origin = actor.object.getWorldPosition(new Vector3())
    const up = new Vector3(0, 1, 0).transformDirection(actor.object.matrixWorld)
    // The support plane touches both end spheres of the round cone from above.
    assert.ok(up.y > 0.9)
    for (const [point, radius] of [[start, r1], [end, r2]]) {
      const height = origin.clone().sub(new Vector3().fromArray(point)).dot(up)
      assert.ok(Math.abs(height - radius) < 1e-6, `${id} bark offset ${height - radius} m`)
    }
    assert.ok(actor.sim.body.contact.grip > 0)
  }
  assert.ok(!world.lorises[2].sim.body.contact.grip)
})

test('studio lorises keep their footing at XR time steps', () => {
  for (const [seed, substrate, hz] of [[3, 'branch', 72], [8, 'branch', 90], [13, 'ground', 90]]) {
    const sim = lorisSim({ seed, substrate })
    const r = measureStance(sim, { speed: 0.05, dt: 1 / hz })
    assert.ok(r.stances >= 8 && r.slip < 0.05 && r.touchdowns === 1, JSON.stringify({ seed, hz, r }))
  }
})
