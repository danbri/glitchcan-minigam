import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { World } from '../src/engine/world.js'
import { attachAgentControls } from '../src/engine/agent-control.js'
import { sexprToScene } from '../src/engine/lucid-sexpr.js'
import { sparring } from '../src/worlds/sparring.js'
import { sparDocument } from '../src/worlds/spar-body.js'
import { createSparring } from '../src/worlds/spar-physics.js'

test('Standalone red and silver S-expressions match the two authored fields', () => {
  for (const i of [0, 1]) {
    const doc = sparDocument(i)
    const source = readFileSync(
      new URL('../public/wildlife/' + doc.sparringActor + '-fox.sexpr', import.meta.url),
      'utf8',
    )
    assert.deepEqual(sexprToScene(source), doc)
  }
})

test('Live anatomy controls keep the field, force readings and coat in sync without resetting the bout', () => {
  const world = new World()
  try {
    sparring(world, null, 'silver')
    const controls = attachAgentControls(world, { now: () => 1000 })
    const { sim, actors, quality } = world.sparring
    const [red, silver] = actors
    assert.deepEqual(controls.list(), ['redFox', 'silverFox', 'thirdFox'])
    assert.equal(world.character, silver)
    assert.deepEqual(
      sim.actors.map((a) => a.mass),
      [6, 7.8],
    )
    assert.ok(controls.receive({ agent: 'silverFox', seq: 1, sentAt: 1000, ttlMs: 1800, cue: 'spar' }))
    world.step(0.05)
    assert.equal(sim.leader, 1)
    const before = silver.actor.position.clone()
    const program = silver.anatomy.program
    const doc = silver.getGraph()
    doc.params.mass.value = 10
    doc.params.furLength.value = 0
    silver.setGraph(doc, [{ parameter: 'mass' }, { parameter: 'furLength' }])
    assert.equal(silver.anatomy.program, program)
    assert.equal(silver.anatomy.program.signals.mass, 10)
    assert.equal(silver.coat.root.visible, false)
    assert.equal(red.coat.root.visible, true)
    assert.equal(controls.sense('silverFox').signals.weight, 9.81 * 10)
    assert.ok(silver.actor.position.equals(before))
    assert.equal(silver.getGraph().params.mass.value, 10)
    const invalid = silver.getGraph()
    invalid.params.mass.value = 0
    assert.throws(() => silver.setGraph(invalid), /mass/)
    assert.equal(silver.actor.mass, 10)
    quality(true)
    assert.equal(red.coat.root.children[0].splatCount, 1411)
    quality(false)
    assert.equal(red.coat.root.children[0].splatCount, 5644)
    assert.equal(silver.coat.root.visible, false)
  } finally {
    world.dispose()
  }
})

test('Holding the challenge constant, doubling mass reduces takeoff and alters peak force', () => {
  function measure(mass) {
    const sim = createSparring()
    sim.setParams(1, sparDocument(1).params)
    sim.setParams(0, { mass })
    let height = 0,
      peak = 0
    for (let i = 0; i < 360 && sim.round === 0; i++) {
      sim.step(1 / 120)
      height = Math.max(height, sim.actors[0].position.y)
      peak = Math.max(peak, sim.contact)
    }
    return { height, peak }
  }
  const a = measure(6),
    b = measure(12)
  assert.ok(a.height > 0.05 && b.height / a.height < 0.6)
  // A heavier runner also accelerates more slowly. An increase in
  // mass alone need not increase the instantaneous peak of a collision.
  assert.ok(Math.abs(b.peak - a.peak) > 20 && Math.min(a.peak, b.peak) > 50)
})

test('Matchup presets keep graph edits and the offset head poses clear at impact', () => {
  const world = new World()
  try {
    sparring(world, new Map(), null, 'red')
    const { sim, actors, setMatch, quality } = world.sparring
    const doc = actors[0].getGraph()
    doc.params.iris.value = [0.3, 0.2, 0.1]
    actors[0].setGraph(doc)
    quality(true)
    for (const id of ['red', 'silver', 'stock']) {
      setMatch(id)
      assert.equal(world.sparring.matchup(), id)
      assert.equal(sim.impact, null)
      assert.deepEqual(actors[0].getGraph().params.iris.value, [0.3, 0.2, 0.1])
      let count = 0
      for (let i = 0; i < 50; i++) {
        world.step(1 / 30)
        if (!sim.contact) continue
        const centers = actors.map((fox) =>
          fox.parent.localToWorld(fox.actor.position.clone().fromArray(fox.channels.neck)),
        )
        assert.ok(centers[0].distanceTo(centers[1]) > 0.17)
        count++
      }
      assert.ok(count > 0)
    }
  } finally {
    world.dispose()
  }
})

test('An agent can request a grapple and sense the same forces, hold, release and fall', () => {
  const world = new World()
  try {
    sparring(world, null, null, 'wild')
    const controls = attachAgentControls(world, { now: () => 1000 })
    const { sim } = world.sparring
    const message = { agent: 'redFox', seq: 1, sentAt: 1000, ttlMs: 1800 }
    assert.equal(world.sparring.matchup(), 'wild')
    assert.deepEqual(controls.sense('redFox').cues, ['spar', 'grapple'])
    assert.equal(controls.sense('redFox').cue, 'spar')
    assert.equal(controls.receive({ ...message, cue: 'teleport' }), false)
    assert.ok(controls.receive({ ...message, cue: 'grapple' }))
    for (let i = 0; i < 31; i++) world.step(1 / 30)
    const a = controls.sense('redFox').signals,
      b = controls.sense('silverFox').signals
    assert.ok(a.grip > 0.95 && b.caught > 0.95 && a.gripForce > 0)
    assert.equal(a.gripForce, b.gripForce)
    assert.equal(a.gripForce, sim.grapple.tension)
    for (let i = 0; i < 23; i++) world.step(1 / 30)
    const fall = controls.sense('silverFox').signals
    assert.equal(fall.gripForce, 0)
    assert.ok(fall.tumble > 0.8 && fall.releaseSpeed > 2.6 && fall.position[1] > 0)
  } finally {
    world.dispose()
  }
})

test('The encounter roster: three foxes and Crumble on the one model, cues still steer, back to a bout', () => {
  const world = new World()
  try {
    sparring(world, null, null, 'wild')
    const controls = attachAgentControls(world, { now: () => 1000 })
    const arena = world.sparring
    assert.equal(arena.extras[0].parent.visible, false)
    assert.equal(controls.receive({ agent: 'thirdFox', seq: 1, sentAt: 1000, ttlMs: 1800, cue: 'spar' }), true)
    arena.setRoster('crumble')
    assert.equal(arena.sim.actors.length, 4)
    assert.ok(world.objects.get('crumble')?.visible)
    assert.ok(arena.extras[0].parent.visible)
    assert.equal(arena.extras[0].actor, arena.sim.foxes[2])
    for (let i = 0; i < 60; i++) world.step(1 / 30)
    assert.ok(arena.sim.ape.position.length() < 20)
    // Crumble's body follows the encounter's ape
    assert.ok(world.objects.get('crumble').position.distanceTo(arena.sim.ape.position) < 1e-6)
    assert.ok(controls.receive({ agent: 'thirdFox', seq: 2, sentAt: 1000, ttlMs: 1800, cue: 'grapple' }))
    world.step(1 / 30)
    arena.setMatch('wild')
    assert.equal(arena.roster, 'duel')
    assert.equal(world.objects.get('crumble').visible, false)
    assert.equal(arena.extras[0].parent.visible, false)
    assert.equal(arena.sim.actors.length, 2)
  } finally {
    world.dispose()
  }
})
