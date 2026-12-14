import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { World } from '../src/engine/world.js'
import { foxRun, gullRun } from '../src/worlds/wharf-life.js'
import { addWildlife } from '../src/worlds/wildlife.js'
import { startPatrol } from '../src/worlds/patrol.js'
import { gullPerchHeight } from '../src/worlds/gull-pose.js'

function advance(actor, seconds, threat) {
  const frames = Math.ceil(seconds * 30)
  for (let i = 0; i < frames; i++) actor.step(seconds / frames, threat)
}

test('Rustling the grass triggers a listen, a bound and a return to the fox trail', () => {
  const fox = foxRun(),
    start = fox.position.clone()
  fox.cue()
  advance(fox, 0.38)
  assert.equal(fox.label, 'Alert')
  assert.ok(fox.alert > 0.9)
  assert.equal(fox.position.distanceTo(start), 0)
  advance(fox, 1)
  assert.equal(fox.label, 'Bounding')
  assert.ok(fox.speed > 4)
  assert.ok(fox.position.distanceTo(start) > 1.5)
  advance(fox, 4.8)
  assert.ok(fox.alert < 0.01)
  assert.equal(fox.label, 'Trotting')
})
test('A gull banks and loses height on cue, settles on the pavilion, then opens its wings again', () => {
  const gull = gullRun(),
    peer = gullRun()
  gull.cue()
  advance(gull, 1.4)
  advance(peer, 1.4)
  assert.equal(gull.label, 'Swooping')
  assert.ok(gull.bank > peer.bank + 0.5)
  assert.ok(gull.position.y < peer.position.y - 5)
  advance(gull, 16.5)
  assert.equal(gull.label, 'Perched')
  assert.equal(gull.channels.fold, 1)
  assert.equal(gull.position.y, 8.3 + gullPerchHeight)
  gull.cue()
  advance(gull, 0.8)
  assert.equal(gull.label, 'Taking off')
  assert.equal(gull.channels.fold, 0)
})
test('Only a visible Squibb flushes the kerbside gull and alerts the street fox', () => {
  for (const visible of [false, true]) {
    const w = new World()
    startPatrol(w, undefined, 'trees')
    addWildlife(w)
    w.show('dragon', visible)
    advance(w, 2.2)
    const { gullStreet, foxStreet, fox } = w.wildlife.actors
    assert.equal(fox.motion.alert, 0)
    assert.equal(gullStreet.motion.fold < 0.5, visible)
    assert.equal(foxStreet.motion.alert > 0.4, visible)
    assert.equal(w.character, w.dragon)
    w.dispose()
  }
})
test('Wildlife uses independent field instances with shared edits and preserves the orbit range', () => {
  const world = new World()
  addWildlife(world, 'fox')
  const { actors, camera, flock } = world.wildlife
  assert.equal(flock.count, 70)
  const doc = world.character.getGraph()
  doc.params.coat.value = [0.12, 0.34, 0.56]
  world.character.setGraph(doc)
  const { fox, foxStreet, gull } = actors
  assert.deepEqual(foxStreet.getGraph().params.coat.value, doc.params.coat.value)
  assert.notEqual(fox.anatomy.program, foxStreet.anatomy.program)
  assert.equal(gull.getGraph().meridianWorld, 'gull')
  const cam = new PerspectiveCamera(),
    controls = { target: new Vector3() }
  camera.follow(cam, controls)
  const target = controls.target.clone()
  cam.position.lerp(target, 0.28)
  const zoom = cam.position.distanceTo(target)
  world.step(0.2)
  fox.motion.cue()
  advance(world, 1.6)
  camera.follow(cam, controls)
  assert.ok(Math.abs(cam.position.distanceTo(controls.target) - zoom) < 1e-6)
  assert.ok(target.distanceTo(controls.target) > 0.1)
  camera.toggle()
  camera.follow(cam, controls)
  assert.ok(cam.position.distanceTo(controls.target) > 2 * zoom)
  world.dispose()
})
