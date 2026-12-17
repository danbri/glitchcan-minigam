import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAnatomy } from '../src/engine/characters/anatomy.js'
import { tetrapodBody } from '../src/engine/characters/tetrapod.js'
import { FOX_SOLVE, RED_FOX } from '../src/worlds/fox-body.js'

function standingFox() {
  const body = tetrapodBody(RED_FOX)
  body.contact.solve = { ...FOX_SOLVE, warmStart: true }
  const sim = createAnatomy(body)
  sim.settle(0.5)
  // A single iteration makes reuse visible in the resulting contact forces.
  sim.solve.iterations = 1
  return sim
}

const next = (sim) => sim.step(sim.body.substeps, { free: true })
const forces = (sim) => sim.limbs.map(limb => limb.force.slice())

test('warm contact changes the solve on continuous supports and resets after a remap', () => {
  const untouched = standingFox()
  const warm = standingFox()
  const cold = standingFox()
  assert.equal(warm.contactStats.contacts, warm.limbs.length)
  assert.equal(warm.contactStats.sliding, 0)
  const remap = (x, z) => [x + 0.0008, z - 0.0006]
  warm.remapContacts(remap)
  cold.remapContacts(remap)
  cold.solve.warmStart = false
  next(warm)
  next(cold)
  assert.deepEqual(forces(warm), forces(cold))

  const coldUntouched = standingFox()
  coldUntouched.solve.warmStart = false
  next(untouched)
  next(coldUntouched)
  assert.notDeepEqual(forces(untouched), forces(coldUntouched))
})

test('separated pads exert no force and replant with a cold contact solve', () => {
  const warm = standingFox()
  const cold = standingFox()
  for (const sim of [warm, cold]) {
    const heights = sim.limbs.map(limb => limb.support)
    for (const limb of sim.limbs) limb.support -= 0.05
    next(sim)
    assert.equal(sim.contactStats.contacts, 0)
    assert.ok(forces(sim).flat().every(force => force === 0))
    sim.limbs.forEach((limb, i) => { limb.support = heights[i] })
  }
  cold.solve.warmStart = false
  next(warm)
  next(cold)
  assert.equal(warm.contactStats.contacts, warm.limbs.length)
  assert.deepEqual(forces(warm), forces(cold))
})

test('warm-start friction stays in the cone when sticking and sliding', () => {
  const sim = standingFox()
  const { contact, trunk } = sim.body
  let sliding = false, sticking = false
  for (const push of [0.2, 2]) {
    for (let i = 0; i < 30; i++) {
      sim.step(1 / 60, { free: true, force: [0, 0, push * trunk.mass * 9.81] })
      sliding ||= sim.contactStats.sliding > 0
      sticking ||= sim.contactStats.contacts > sim.contactStats.sliding
      for (const { force: [x, y, z] } of sim.limbs) {
        assert.ok(y >= 0 && Math.hypot(x, z) <= contact.mu * y + 1e-9)
      }
    }
  }
  assert.ok(sticking && sliding)
})
