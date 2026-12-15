import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMelee, createSparring, SPECIES } from '../src/worlds/spar-physics.js'
import { crumbleBody } from '../src/worlds/crumble-c-body.js'

// One model for two foxes and for a giant ape with three foxes. docs/agent-physics-20261215.md, section 2.
function run(rate = 60, seconds = 80) {
  const sim = createMelee(['fox', 'fox', 'fox', 'ape'])
  const log = []
  let seen = 0,
    top = 0
  for (let i = 0; i < rate * seconds && !sim.over; i++) {
    sim.step(1 / rate)
    for (const e of sim.events) if (e.id > seen) ((seen = e.id), log.push(e))
    for (const f of sim.foxes)
      if (f.mode !== 'held') top = Math.max(top, Math.hypot(f.velocity.x, f.velocity.z))
  }
  return { sim, log, top }
}

test('Species come from real sizes: a red fox is 6 kg, the ape takes his mass from his scene body', () => {
  assert.ok(SPECIES.fox.mass >= 5 && SPECIES.fox.mass <= 8)
  assert.equal(SPECIES.ape.mass, crumbleBody.trunk.mass)
  assert.ok(SPECIES.ape.mass > 1e5 * SPECIES.fox.mass)
  const duel = createSparring()
  assert.deepEqual(
    duel.actors.map((a) => a.species),
    ['fox', 'fox'],
  )
})

test('The encounter is one-sided: the foxes bite in turns and leave, the ape stays in his glade', () => {
  const { sim, log, top } = run()
  assert.ok(sim.over, 'it ends')
  assert.ok(sim.foxes.every((f) => f.gone || f.mode === 'leave'))
  assert.ok(log.some((e) => e.kind === 'bite'))
  assert.ok(log.some((e) => e.kind === 'slam' || e.kind === 'stamp'))
  // bites take turns: never two foxes biting in the same tick
  const bites = log.filter((e) => e.kind === 'bite')
  for (let i = 1; i < bites.length; i++) assert.ok(bites[i].t - bites[i - 1].t > 0.3)
  // the hurt fox limps or leaves; nobody is hurt beyond 1 and no fox outruns a real fox (about 14 m/s)
  for (const f of sim.foxes) assert.ok(f.hurt <= 1)
  assert.ok(top < 18, `fox top speed ${top}`)
  // the ape stays in his glade
  assert.ok(Math.hypot(sim.ape.position.x, sim.ape.position.z) < 25)
})

test('A grab is a constraint: the held fox stays on the hand until it is flung or slips', () => {
  const sim = createMelee(['fox', 'fox', 'fox', 'ape'])
  let held = 0,
    worst = 0,
    released = false
  for (let i = 0; i < 60 * 80 && !released; i++) {
    sim.step(1 / 60)
    const f = sim.foxes.find((x) => x.mode === 'held')
    if (f) {
      held++
      const hand = sim.limbs.reduce((a, l) =>
        Math.hypot(l.wx - f.position.x, l.wz - f.position.z) <
        Math.hypot(a.wx - f.position.x, a.wz - f.position.z)
          ? l
          : a,
      )
      worst = Math.max(worst, Math.hypot(hand.wx - f.position.x, hand.wz - f.position.z))
      assert.ok(f.position.y > 1, 'held up off the ground')
    } else if (held) released = sim.events.some((e) => e.kind === 'fling' || e.kind === 'slips')
  }
  assert.ok(held > 0, 'the ape grabs a fox in the encounter')
  assert.ok(worst < 1e-6, `held at the hand (${worst})`)
  assert.ok(released)
})

test('Frame rate does not change the encounter (a fixed 1/120 s step)', () => {
  const a = run(60, 30).sim,
    b = run(30, 30).sim
  for (let k = 0; k < 4; k++) {
    assert.ok(a.actors[k].position.distanceTo(b.actors[k].position) < 1e-9)
  }
})
