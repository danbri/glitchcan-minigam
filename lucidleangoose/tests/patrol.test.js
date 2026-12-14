import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { World } from '../src/engine/world.js'
import { startPatrol, makePatrol } from '../src/worlds/patrol.js'
import { squibb } from '../src/worlds/dragon.js'

test('Shared Squibb graph walks the street, stops to examine a lure and resumes travelling', () => {
  const world = new World()
  try {
    startPatrol(world)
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
