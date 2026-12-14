import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { createNodeEditor, sceneToSexpr, sexprToScene, World } from '../src/engine/index.js'
import { compileField } from '../src/engine/field-program.js'
import { dragon, squibb } from '../src/worlds/dragon.js'
import { dragonMind, beaconGraph } from '../src/worlds/dragonMind.js'

const target = new Vector3(-3.6, 0, 6.55)
function run(mind, seconds, hz = 60) {
  const frames = Math.round(seconds * hz)
  for (let i = 0; i < frames; i++) mind.advance(1 / hz)
  return mind.pose
}

test('A newly loaded paused encounter starts with an attached skull and preserves the authored graph', () => {
  const world = new World()
  try {
    dragon(world)
    const { mind, anatomy, getGraph, setGraph } = world.dragon
    world.step(0)
    assert.ok(mind.pose.head.z > 4)
    assert.ok(Math.abs(mind.pose.head.distanceTo(mind.pose.neck) - 0.47) < 1e-6)
    assert.deepEqual(getGraph(), squibb)
    mind.launch(target)
    world.step(0.3)
    world.step(0.3)
    assert.ok(mind.pose.heat > 0.8)
    const saved = getGraph()
    assert.deepEqual(saved, squibb)
    saved.params.temper.value = 0
    assert.equal(getGraph().params.temper.value, 1)
    setGraph(saved)
    assert.equal(getGraph().params.temper.value, 0)
    world.show('dragon', false)
    world.step(0)
    assert.ok(!world.objects.get('dragon').visible)
  } finally {
    world.dispose()
  }
})

test('A resting dragon watches the pointer without attacking, and responds to viewer proximity', () => {
  const m = dragonMind()
  run(m, 1)
  assert.equal(m.pose.state, 'Guarding')
  m.look(-4, 5, 8)
  const p = run(m, 0.5)
  assert.equal(p.state, 'Watching')
  assert.ok(p.yaw < -0.56)
  assert.equal(p.fire, 0)
  assert.equal(run(m, 3).state, 'Guarding')
  m.viewer.set(1.6, 4.23, 10.35)
  assert.ok(run(m, 2.2).fire > 0.55)
  assert.equal(m.lure.visible, false)
})

test('Gravity, bounce noise, inhale, aimed breath, secondary launch and recovery form one encounter', () => {
  const m = dragonMind()
  m.launch(target)
  run(m, 0.5)
  assert.ok(m.lure.pos.y > 2)
  assert.equal(m.lure.bounces, 0)
  run(m, 0.4)
  assert.equal(m.lure.bounces, 1)
  assert.ok(m.pose.impact > 0.6 && m.lure.velocity.y > 0)
  assert.equal(run(m, 0.25).state, 'Inhaling')
  const p = run(m, 0.75)
  assert.ok(p.fire > 0.8 && p.yaw < -0.55 && p.jaw > 0.9 && p.spread > 0.8)
  assert.equal(p.state, 'Breathing fire')
  const aim = p.aim.clone()
  run(m, 0.4)
  assert.deepEqual(p.aim, aim)
  assert.ok(m.lure.pos.y > 0.5 && m.lure.velocity.y > 0)
  run(m, 1)
  assert.equal(p.state, 'Recovering')
  run(m, 6)
  assert.equal(p.state, 'Guarding')
  assert.equal(m.lure.visible, false)
  assert.ok(p.alert < 0.1)
  assert.throws(() => m.advance(-0.1), /timestep/)
})

test('Fixed steps reproduce the same pose at 6, 30, 60, 90 and 120 Hz', () => {
  let expected
  for (const hz of [6, 30, 60, 90, 120]) {
    const m = dragonMind()
    m.launch(target)
    const p = run(m, 2.5, hz)
    const sample = structuredClone([p, m.lure])
    expected ??= sample
    assert.deepEqual(sample, expected)
  }
})

test('The inertial tail keeps contact and length constraints during consecutive turns', () => {
  const m = dragonMind()
  for (let i = 0; i < 1200; i++) {
    if (i % 175 === 0) m.launch(new Vector3(i % 350 === 0 ? 5 : -5, 0, 7))
    const { tail } = m.advance(1 / 120)
    for (let j = 1; j < tail.length; j++) {
      assert.ok(tail[j].y >= 0.16)
      assert.ok(Math.abs(tail[j].distanceTo(tail[j - 1]) - 0.68) < 0.003)
    }
  }
})

test('Edited parameters and rewired sensor expressions control the running creature after a text round trip', () => {
  const editor = createNodeEditor(beaconGraph)
  function exercise() {
    const saved = sexprToScene(sceneToSexpr(editor.toDocument()))
    assert.equal(saved.meridianWorld, 'dragon')
    const mind = dragonMind(saved)
    mind.launch(target)
    return run(mind, 2)
  }
  assert.ok(exercise().fire > 0.8)
  editor.set('/params/intensity', 'value', 0.24)
  assert.ok(Math.abs(exercise().fire - 0.24) < 0.01)
  editor.set('/params/temper', 'value', 0)
  assert.equal(exercise().alert, 0)
  editor.connect('/params/senseHeat', '/rig/derived/fury', 'args[1]')
  assert.ok(exercise().fire > 0.2)
  editor.undo()
  assert.equal(exercise().fire, 0)
})

test('Squibb is an assembly of signed fields and contains no anatomy mesh', () => {
  const world = new World()
  try {
    dragon(world)
    const { anatomy } = world.character
    const fields = anatomy.program.groups.flatMap((g) => g.shapes)
    assert.ok(fields.length > 1000)
    assert.ok(fields.some((f) => f.type === 'membrane'))
    assert.ok(anatomy.distanceAt(fields[0].center) < 0)
    world.scene.traverse((o) => assert.ok(!o.isMesh))
    assert.deepEqual(sexprToScene(sceneToSexpr(squibb)), squibb)
  } finally {
    world.dispose()
  }
})

test('Both wings share one template, with optional side-dependent motion', () => {
  const program = compileField({ ...squibb, root: { type: 'ref', id: 'Wings' } })
  const shapes = program.groups.flatMap((g) => g.shapes)
  const n = shapes.length / 2
  const error = () =>
    Math.max(
      ...shapes.slice(0, n).map((s, i) =>
        s.center
          .clone()
          .multiply(new Vector3(-1, 1, 1))
          .distanceTo(shapes[n + i].center),
      ),
    )
  assert.ok(error() < 1e-6)
  program.update({ time: 0.25, wind: 1 })
  assert.ok(error() > 0.08)
  program.update({ wingFlutter: 0 })
  assert.ok(error() < 1e-6)
})
