import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { World } from '../src/engine/world.js'
import { squibb } from '../src/worlds/dragon.js'
import { makePatrol } from '../src/worlds/patrol.js'
import { patrolContent } from '../src/worlds/moglob-patrol.js'

// Squibb's patrol in a bare world (as #moglob's placed scene builds it, worlds/moglob-patrol.js), at a chapter.
function startPatrol(world, _graph, chapter = 'trees') {
  const hooks = patrolContent(world, { host: world })
  world.patrol.seek(chapter)
  return hooks
}


test('Shared Squibb graph walks the street, stops to examine a lure and resumes travelling', () => {
  const world = new World()
  try {
    startPatrol(world, undefined, 'walk')
    const actor = world.objects.get('dragon'),
      controller = world.patrol
    const p = actor.position.clone()
    const frame = () => world.step(1 / 12)
    assert.equal(world.character.anatomy.program.signals.foldWings, 1)
    assert.equal(world.layers.has('caldera'), false)
    assert.equal(world.character.getGraph().title, 'Squibb')
    for (let i = 0; i < 12; i++) frame()
    assert.ok(actor.position.distanceTo(p) > 0.21)
    const d = controller.distance
    world.step(0)
    assert.equal(controller.distance, d)
    world.dragon.mind.launch(new Vector3(2, 0, 7))
    for (let i = 0; i < 24; i++) frame()
    assert.ok(controller.distance - d < 0.45)
    assert.ok(world.dragon.mind.lure.bounces > 0)
    for (let i = 0; i < 60; i++) frame()
    assert.ok(controller.distance - d > 3)
    const edited = world.character.getGraph()
    edited.params.hornLength.value = 1.2
    const pos = actor.position.clone()
    world.character.setGraph(edited)
    assert.deepEqual(pos, actor.position)
    assert.equal(world.character.getGraph().params.hornLength.value, 1.2)
    assert.equal(squibb.params.hornLength.value, 1)
    const program = world.character.anatomy.program
    program.setLayerSolo('/Skull/Crown/GreatHorn')
    frame()
    assert.equal(program.visibleGroups.length, 2)
    assert.equal(world.character.getGraph().defs.Crown.type, 'union')
  } finally {
    world.dispose()
  }
})

test('Tracking preserves user orbit and distance through wraps and all three camera modes', () => {
  const cam = new PerspectiveCamera(),
    controls = { target: new Vector3() }
  const follow = makePatrol(0.999),
    actor = new World().scene
  const opts = { tail: [] }
  const signals = () => ({ head: [0, 4, 4], neck: [0, 4, 3], headTurn: [0, 0, 0] })
  for (const mode of ['Street', 'Chase', 'Above']) {
    assert.equal(mode, follow.mode)
    follow.follow(cam, controls)
    cam.position.lerp(controls.target, 0.17)
    const range = cam.position.distanceTo(controls.target)
    for (let i = 0; i < 1700; i++) {
      follow.step(actor, signals(), opts, {}, i * 0.2, 0.2)
      const prev = cam.position.clone()
      follow.follow(cam, controls)
      assert.ok(Math.abs(cam.position.distanceTo(controls.target) - range) < 1e-7)
      assert.ok(prev.distanceTo(cam.position) < 0.2)
    }
    follow.nextView()
  }
})

test('#patrol and #london?patrol redirect to the ride on #moglob, with the chapter as an event and the other keys kept', async () => {
  const { retiredRoute } = await import('../src/engine/placed-scenes.js')
  assert.equal(retiredRoute('#patrol'), '#moglob?view=squibb')
  assert.equal(retiredRoute('#patrol?act=dive'), '#moglob?view=squibb&event=squibb-patrol.dive')
  assert.equal(retiredRoute('#london?patrol&act=summit&time=night'), '#moglob?view=squibb&time=night&event=squibb-patrol.summit')
  assert.equal(retiredRoute('#patrol?act=walk&tier=phone'), '#moglob?view=squibb&tier=phone&event=squibb-patrol.walk')
  // an unknown chapter is dropped; #london without the patrol key is #london
  assert.equal(retiredRoute('#patrol?act=nowhere'), '#moglob?view=squibb')
  assert.equal(retiredRoute('#london?time=night'), null)
})

test('A sortie leaves the circuit, circles the point and comes back to where he left, with no jump', () => {
  const world = new World()
  try {
    startPatrol(world, undefined, 'summit')
    const route = world.patrol
    // on the crown (sky-route.js: he lands at 45.5 s): a sortie from a perch, back to the perch
    for (let i = 0; i < 6; i++) world.step(0.5)
    assert.equal(route.flight.surface, 'crown')
    const start = route.position.clone()
    const clock = route.flight.time
    assert.ok(route.sortie(120, -80, { hold: 6 }))
    assert.equal(route.sortie(0, 0), false)
    let last = route.position.clone(),
      reached = false,
      maxStep = 0,
      t = 0
    while (route.away && t < 120) {
      world.step(0.05)
      t += 0.05
      maxStep = Math.max(maxStep, route.position.distanceTo(last))
      last.copy(route.position)
      if (Math.hypot(route.position.x * 10 - 120, route.position.z * 10 + 80) < 60) reached = true
    }
    assert.ok(t < 120, 'the sortie ends')
    assert.ok(reached, 'it reached the circle')
    // world units: under 0.25 a 50 ms step (5 m, 100 m/s)
    assert.ok(maxStep < 0.25, maxStep)
    assert.ok(route.position.distanceTo(start) < 0.05, route.position.distanceTo(start))
    // the circuit's clock waited
    assert.ok(Math.abs(route.flight.time - clock) < 0.11, route.flight.time - clock)
  } finally {
    world.dispose()
  }
})

test('On patrol: Squibb spots and Crumble walks to it; an alarm brings both; Crumble stomps, stands guard and goes back', async () => {
  const { startCrumble } = await import('../src/worlds/crumble.js')
  const { patrolRoute } = await import('../src/worlds/patrol-route.js')
  const world = new World()
  try {
    startCrumble(world, undefined, undefined, { route: patrolRoute, start: 0.1, companion: false })
    const hooks = startPatrol(world)
    const crumble = world.crumble
    for (let i = 0; i < 10; i++) world.step(0.1)
    // an alarm south of One Canada Square
    const out = hooks.trigger('alarm')
    assert.ok(out.crumble_m > 0)
    assert.equal(crumble.goal.label, 'Alarm!')
    assert.equal(world.patrol.away.label, 'Alarm')
    let t = 0,
      stomped = false
    while (crumble.goal && t < 400) {
      world.step(0.1)
      t += 0.1
      if (crumble.label === 'Stomp') stomped = true
    }
    assert.ok(stomped, 'he stomps at the spot')
    assert.equal(crumble.goal, null, 'back on patrol')
    // a spot with no traffic: a point of the street, Squibb circles it, Crumble goes
    const seen = hooks.trigger('spot')
    assert.ok(seen.crumble_m >= 0)
    assert.ok(crumble.goal)
    assert.ok(hooks.sense().log.some((e) => e.what === 'spot'))
    // the rooftop stand (or anything holding patrolYield) hides the patrol and ends Crumble's errand
    world.patrolYield = new Set(['rooftop'])
    world.step(0.1)
    assert.equal(world.objects.get('dragon').visible, false)
    assert.equal(crumble.goal, null)
    assert.equal(hooks.sense().yielded, true)
    world.patrolYield.clear()
    world.step(0.1)
    assert.equal(world.objects.get('dragon').visible, true)
  } finally {
    world.dispose()
  }
})
