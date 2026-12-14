import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { World } from '../src/engine/world.js'
import { startCrumble } from '../src/worlds/crumble.js'
import { attachAgentControls } from '../src/engine/agent-control.js'

test('Bramble trots with the giant, reacts to his stomp and resumes the trot', () => {
  const world = new World()
  try {
    startCrumble(world)
    const { bramble: b, crumble: g } = world
    const controls = (world.controls = attachAgentControls(world))
    const before = b.position.clone()
    assert.equal(b.getGraph().meridianWorld, 'brambleStreet')
    assert.ok(b.position.distanceTo(g.position) > 20)
    assert.equal(controls.sense('bramble').signals.nearby[0].agent, 'crumble')
    assert.equal(controls.sense('crumble').signals.nearby[0].agent, 'bramble')
    world.step(1)
    assert.ok(b.position.distanceTo(before) > 3)
    const yaw = b.yaw
    g.cue()
    for (let i = 0; i < 33; i++) world.step(1 / 30)
    assert.ok(b.alert > 0.95 && b.speed === 0 && Math.abs(yaw - b.yaw) > 1)
    const atRest = b.position.clone()
    world.step(0.3)
    assert.equal(b.position.distanceTo(atRest), 0)
    for (let i = 0; i < 95; i++) world.step(1 / 30)
    assert.ok(b.alert < 0.01 && b.position.distanceTo(atRest) > 5)
    world.show('bramble', false)
    assert.deepEqual(controls.sense('crumble').signals.nearby, [])
    assert.equal(
      controls.receive({
        agent: 'bramble',
        seq: 1,
        sentAt: Date.now(),
        ttlMs: 1000,
        gesture: 'nod',
        say: 'Oh hello!',
      }),
      true,
    )
    world.step(0.05)
    assert.equal(controls.sense('bramble').signals.speaking, true)
  } finally {
    world.dispose()
  }
})

test('Changing camera or editing Bramble leaves Crumble and the route intact', () => {
  const world = new World()
  try {
    startCrumble(world)
    const { bramble: b, crumble: g } = world
    const before = b.position.clone(),
      giant = world.character.anatomy
    const camera = { position: new Vector3() },
      controls = { target: new Vector3() }
    g.camera.focusCompanion()
    g.camera.follow(camera, controls)
    assert.ok(controls.target.distanceTo(before.clone().multiplyScalar(0.1)) < 0.2)
    const doc = b.getGraph(),
      old = b.anatomy
    doc.params.coat.value = [0.5, 0.3, 0.1]
    b.setGraph(doc)
    world.step(0)
    assert.equal(old.parent, null)
    assert.equal(world.character.anatomy, giant)
    assert.deepEqual(b.getGraph().params.coat.value, [0.5, 0.3, 0.1])
    assert.equal(b.position.distanceTo(before), 0)
    g.camera.toggle()
    assert.ok(g.camera.wide && !g.camera.companion)
    g.camera.home()
    assert.ok(!g.camera.wide && !g.camera.companion)
  } finally {
    world.dispose()
  }
})
