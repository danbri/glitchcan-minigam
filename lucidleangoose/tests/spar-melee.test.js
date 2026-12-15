import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMelee, createSparring, SPECIES, PACK, packRoster } from '../src/worlds/spar-physics.js'
import { crumbleBody, CRUMBLE_SIZE as G } from '../src/worlds/crumble-c-body.js'

// One model for two foxes and for a giant ape with a pack. docs/agent-physics-20261215.md, sections 2 and 4.
function run(roster = ['fox', 'fox', 'fox', 'ape'], rate = 60, seconds = 80, each = null) {
  const sim = createMelee(roster)
  const log = []
  let seen = 0,
    top = 0
  for (let i = 0; i < rate * seconds; i++) {
    sim.step(1 / rate)
    for (const e of sim.events) if (e.id > seen) ((seen = e.id), log.push(e))
    for (const f of sim.foxes) if (f.mode !== 'held') top = Math.max(top, Math.hypot(f.velocity.x, f.velocity.z))
    each?.(sim)
  }
  return { sim, log, top }
}

test('Species come from real sizes: a red fox is 6 kg; the pack fox is it at 4 times its length; the ape is his body', () => {
  assert.ok(SPECIES.fox.mass >= 5 && SPECIES.fox.mass <= 8)
  assert.equal(SPECIES.packfox.height, 1.6)
  assert.equal(SPECIES.packfox.mass, 64 * SPECIES.fox.mass)
  // very strong: 1.5 times the force of a similar fox, which is itself 64 times the small fox's
  assert.equal(SPECIES.packfox.force, 96 * SPECIES.fox.force)
  assert.equal(SPECIES.ape.mass, crumbleBody.trunk.mass)
  assert.ok(SPECIES.ape.mass > 1e3 * SPECIES.packfox.mass)
  assert.equal(PACK, 7)
  assert.equal(packRoster().length, 8)
  const duel = createSparring()
  assert.deepEqual(
    duel.actors.map((a) => a.species),
    ['fox', 'fox'],
  )
})

test('Small foxes: one at a time bites, and the ape stays in his glade', () => {
  const { sim, log, top } = run()
  assert.ok(log.some((e) => e.kind === 'bite'))
  assert.ok(log.some((e) => e.kind === 'slam' || e.kind === 'stamp' || e.kind === 'swat'))
  // three foxes: one turn; never two bites in the same tick
  const bites = log.filter((e) => e.kind === 'bite')
  for (let i = 1; i < bites.length; i++) assert.ok(bites[i].t - bites[i - 1].t > 0.3)
  for (const f of sim.foxes) assert.ok(f.hurt <= 1)
  assert.ok(top < 18, `fox top speed ${top}`)
  assert.ok(Math.hypot(sim.ape.position.x, sim.ape.position.z) < 25)
})

test('Seven big foxes: two turns at most, he is hurt and off balance, and the glade is never empty', () => {
  let most = 0,
    farthest = 0,
    hurt = 0
  const { sim, log, top } = run(packRoster(7), 60, 240, (s) => {
    most = Math.max(most, s.foxes.filter((f) => f.mode === 'dart' || f.mode === 'bite').length)
    for (const f of s.foxes) farthest = Math.max(farthest, Math.hypot(f.position.x, f.position.z))
    hurt = Math.max(hurt, s.ape.hurt)
  })
  assert.equal(sim.foxes.length, 7)
  assert.ok(most <= 2, 'at most two foxes go in at once: ' + most)
  assert.ok(log.filter((e) => e.kind === 'bite').length > 10)
  assert.ok(log.some((e) => e.kind === 'stagger'), 'two bites on one side take him off balance')
  assert.ok(hurt > 0.3, 'a big pack hurts him: ' + hurt)
  assert.ok(log.some((e) => e.kind === 'backoff' || e.kind === 'rout'))
  // nobody leaves for good: routed foxes rest in the wood (36 m) and come back
  assert.ok(farthest < 45, 'every fox stays by the glade: ' + farthest)
  assert.ok(sim.foxes.every((f) => !f.gone))
  assert.ok(top < 25, `pack fox top speed ${top}`)
  assert.ok(Math.hypot(sim.ape.position.x, sim.ape.position.z) < 21)
})

test('A routed pack regroups: rally() calls it back at once', () => {
  const sim = createMelee(packRoster(4))
  sim.step(1 / 60)
  for (const f of sim.foxes) f.hurt = 0.6
  for (let i = 0; i < 120; i++) sim.step(1 / 60)
  assert.equal(sim.phase, 'regroup')
  assert.equal(sim.label, 'Pack regroups')
  sim.rally()
  assert.equal(sim.phase, 'fight')
  assert.ok(sim.foxes.every((f) => f.mode === 'circle' && f.hurt <= 0.2))
  assert.equal(sim.round, 2)
})

test('A grab is a constraint: the held fox stays on the hand until it is flung or slips', () => {
  const sim = createMelee(['fox', 'fox', 'fox', 'ape'])
  sim.step(1 / 60)
  // a fox in front of his left hand, standing (an agent's cue: steer_character grapple)
  const f = sim.foxes[0]
  const at = [5.8 * G, 0, 10 * G]
  f.position.set(...at)
  f.velocity.set(0, 0, 0)
  f.mode = 'circle'
  sim.grab(0)
  let held = 0,
    worst = 0,
    released = false
  for (let i = 0; i < 60 * 5 && !released; i++) {
    if (!held) f.position.set(...at)
    sim.step(1 / 60)
    if (f.mode === 'held') {
      held++
      const hand = sim.limbs[0]
      worst = Math.max(worst, Math.hypot(hand.wx - f.position.x, hand.wz - f.position.z))
      if (held > 1) assert.ok(f.position.y > 1, 'held up off the ground')
    } else if (held) released = sim.events.some((e) => e.kind === 'fling' || e.kind === 'slips')
  }
  assert.ok(held > 0, 'the hand reaches ahead and holds the fox')
  assert.ok(worst < 1e-6, `held at the hand (${worst})`)
  assert.ok(released)
})

test('He cannot reach a fox at his heels with a hand: the grab misses', () => {
  const sim = createMelee(['fox', 'fox', 'fox', 'ape'])
  sim.step(1 / 60)
  const f = sim.foxes[0]
  for (let i = 0; i < 60; i++) {
    f.position.set(3.8 * G, 0, -9 * G)
    f.velocity.set(0, 0, 0)
    if (i === 0) sim.grab(0)
    sim.step(1 / 60)
  }
  assert.ok(sim.events.some((e) => e.kind === 'grab-miss'))
  assert.notEqual(f.mode, 'held')
})

test('Frame rate does not change the encounter (a fixed 1/120 s step)', () => {
  for (const roster of [['fox', 'fox', 'fox', 'ape'], packRoster(7)]) {
    const a = run(roster, 60, 30).sim,
      b = run(roster, 30, 30).sim
    for (let k = 0; k < roster.length; k++) assert.ok(a.actors[k].position.distanceTo(b.actors[k].position) < 1e-9)
  }
})
