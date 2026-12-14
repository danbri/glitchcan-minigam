import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { sparDocument, sparPose } from '../src/worlds/spar-body.js'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { createNodeEditor } from '../src/engine/node-editor.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'
import fox from '../public/wildlife/fox.json' with { type: 'json' }

test('Sparring variants are independent, portable and editable Lucid fields', () => {
  const red = sparDocument(0),
    silver = sparDocument(1)
  assert.deepEqual(red.params.coat, fox.params.coat)
  assert.notDeepEqual(silver.params.coat, red.params.coat)
  assert.equal(silver.sparringActor, 'silver')
  assert.equal(red.sparringActor, 'red')
  assert.ok(!('Jaw' in fox.defs))
  for (const doc of [red, silver]) {
    const restored = sexprToScene(sceneToSexpr(doc))
    assert.deepEqual(restored, doc)
    const g = createNodeEditor(restored)
    g.set('/params/fat', 'value', 1.8)
    const modified = g.toDocument()
    assert.equal(modified.params.fat.value, 1.8)
    assert.equal(doc.params.fat.value, doc === red ? 1 : 1.23)
    assert.equal(modified.sparringActor, doc.sparringActor)
    assert.ok(compileField(modified).count > compileField(fox).count)
  }
})

test('The field flexes and hinges jaw and ears while paws stay rooted during a crouch', () => {
  const field = compileField(sparDocument())
  const shapes = field.groups.flatMap((g) => g.shapes)
  const chest = shapes.find((s) => s.layerId === '/Mantle' && s.type === 'ellipsoid')
  const jaw = shapes.find((s) => s.layerId.endsWith('/Jaw') && s.type === 'sweep')
  const rest = chest.size.x
  const pressed = sparPose({ drive: 1, alert: 1, ears: 0.9, jaw: 1, lean: 0.4, crouch: 1 })
  field.update({ ...pressed, jaw: 0 })
  const lips = jaw.c.clone()
  field.update(pressed)
  assert.ok(chest.size.x > rest + 0.008)
  assert.ok(jaw.c.y < lips.y - 0.033)
  assert.ok(pressed.leftEar[0] < -50)
  assert.ok(pressed.hackles > 0.9)
  assert.ok(pressed.neck[1] < fox.channels.neck[1])
  for (const [prefix, sign] of [
    ['left', 1],
    ['right', -1],
  ]) {
    for (const [leg, x, z] of [
      ['Fore', 0.059, 0.21],
      ['Hind', 0.062, -0.215],
    ]) {
      const [dx, dy, dz] = pressed[prefix + leg + 'Paw']
      assert.equal(dy, 0)
      const sole = new Vector3(sign * (x + dx), 0.006, z + dz - 0.004)
      assert.ok(sampleField(field, sole) < 0)
      assert.ok(sampleField(field, sole.setY(-0.003)) > 0)
    }
  }
  const lunge = sparPose({ rear: 0.78, reach: 1, pawL: 1, pawR: 0.3 })
  assert.ok(lunge.leftForePaw[1] > lunge.rightForePaw[1])
  assert.ok(lunge.leftForeFlex > lunge.rightForeFlex)
  assert.ok(lunge.neck[1] < fox.channels.neck[1])
  assert.ok(lunge.neck[2] > fox.channels.neck[2] + 0.05)
})

test('Contact displaces the soft abdomen, rebounds and damps independently per actor', () => {
  const a = { time: 0 }
  sparPose(a)
  a.time = 1 / 60
  a.brace = 1
  const p = sparPose(a)
  assert.ok(p.tissue[2] < 0)
  assert.deepEqual(sparPose(a).tissue, p.tissue)
  assert.deepEqual(sparPose({ ...a }).tissue, [0, 0, 0])
  const field = compileField(sparDocument())
  field.update(p)
  const abdomen = field.groups
    .flatMap((g) => g.shapes)
    .filter((s) => s.layerId === '/Mantle' && s.type === 'ellipsoid')
    .at(-1)
  const displaced = abdomen.center.z
  field.update({ ...p, tissue: [0, 0, 0] })
  assert.ok(displaced < abdomen.center.z)
  const trace = []
  for (let i = 2; i < 120; i++) {
    a.time = i / 60
    trace.push(sparPose(a).tissue[2])
  }
  assert.ok(trace.some((z) => z > 0.0002))
  assert.ok(Math.abs(trace.at(-1)) < 0.0001)
  assert.deepEqual(sparPose(a, { fat: 0 }).tissue, [0, 0, 0])
})

test('Mass changes field girth, preserving skeletal length and rest pad height', () => {
  const [red, silver] = [0, 1].map(sparDocument)
  assert.equal(silver.params.mass.value, 7.8)
  assert.equal(silver.params.strength.value, 1.08)
  assert.equal(silver.params.furLength.value, 1.14)
  const shapes = (doc) => compileField(doc).groups.flatMap((g) => g.shapes)
  const parts = [red, silver].map(shapes)
  for (const layer of ['/Mantle', '/Mantle/Collar', '/Foreleg', '/Hindleg']) {
    const [small, large] = parts.map((list) => list.find((s) => s.layerId === layer))
    assert.ok(large.size.x > 1.1 * small.size.x)
  }
  for (const layer of ['/Foreleg/Pad', '/Hindleg/Pad']) {
    const [small, large] = parts.map((list) => list.find((s) => s.layerId === layer))
    assert.equal(small.center.y, large.center.y)
  }
  silver.params.mass.value = 6
  assert.equal(shapes(silver)[0].size.x, parts[0][0].size.x)
})

test('Independent motion is reproducible without locking the rest poses together', () => {
  for (const time of [0, 0.34, 1.4, 7.5]) {
    const first = sparPose({ time, seed: 1337 })
    const second = sparPose({ time, seed: 7919 })
    assert.deepEqual(first, sparPose({ time, seed: 1337 }))
    for (const key of ['headTurn', 'leftEar', 'rightEar', 'leftShoulder', 'brush6'])
      assert.notDeepEqual(first[key], second[key])
    assert.deepEqual(first.leftHindPaw, second.leftHindPaw)
  }
})

test('Only the challenging forepaw reaches the shoulder, with a low supporting leg on both sides', () => {
  for (const side of [-1, 1]) {
    const contactPoint = new Vector3(side * 0.061, 0.292, 0.535)
    const action = {
      contactPoint,
      contactSide: side,
      contactWeight: 1,
      reach: 1,
      rear: 0.45,
      pawL: 1,
      pawR: 1,
    }
    const a = sparPose({ ...action, challenger: true })
    const [x, y, z] = side === 1 ? a.leftForePaw : a.rightForePaw
    const pad = new Vector3(side * (0.059 + x), 0.017 + y, 0.21 + z)
    assert.ok(pad.distanceTo(contactPoint) < 1e-6)
    const support = side === 1 ? a.rightForePaw : a.leftForePaw
    assert.ok(support[1] < 0.04)
    // A defender never snaps its own paw onto the other animal's target.
    const b = sparPose({ ...action, challenger: false, brace: 1, stagger: 0.75 })
    assert.ok(b.leftForePaw[1] < 0.03 && b.rightForePaw[1] < 0.03)
    assert.ok(b.chest[1] < a.chest[1] - 0.05)
  }
})

test('Braking loads the forelegs, launch loads the haunches, and a skid suppresses gait', () => {
  const brake = sparPose({ transfer: 1 })
  const launch = sparPose({ transfer: -1 })
  assert.ok(brake.chest[1] < launch.chest[1] - 0.06)
  assert.ok(brake.pelvis[1] > launch.pelvis[1] + 0.04)
  const impact = {
    challenger: false,
    stagger: 1,
    skid: 1,
    twist: -0.75,
    speed: -4,
    transfer: 1,
    crouch: 0.6,
    brace: 0.8,
  }
  const fallen = sparPose(impact)
  const shifted = sparPose({ ...impact, distance: 0.55 })
  assert.ok(fallen.neck[1] < 0.24)
  assert.ok(fallen.leftElbow[1] < -0.08)
  assert.ok(fallen.leftForePaw[0] + fallen.rightForePaw[0] > 0.12)
  assert.ok(fallen.chest[0] < 0 && fallen.pelvis[0] > 0)
  const field = compileField(sparDocument())
  field.update(fallen)
  for (const side of ['left', 'right']) {
    assert.ok(0.233 + fallen[side + 'Knee'][1] < 0.34 + fallen[side + 'Hip'][1])
    for (const leg of ['Fore', 'Hind']) {
      const key = side + leg + 'Paw'
      assert.equal(fallen[key][1], 0)
      assert.deepEqual(fallen[key], shifted[key])
    }
  }
  assert.ok(sampleField(field, new Vector3(...fallen.neck)) < 0)
})

test('Contact eases in, the muzzle recoils and overshoots, and repeated reads do not advance the pose', () => {
  const a = { time: 0, challenger: false }
  const rest = sparPose(a)
  const pitch = []
  for (let i = 1; i <= 60; i++) {
    a.time = i / 60
    a.recoil = Math.exp((-6 * (i - 1)) / 60)
    const p = sparPose(a)
    const neutral = sparPose({ time: a.time, challenger: false })
    pitch.push(p.headTurn[0] - neutral.headTurn[0])
    if (i === 1) {
      assert.ok(p.neck[2] < rest.neck[2] - 0.01)
      assert.ok(p.neck[2] > rest.neck[2] - 0.06)
      assert.deepEqual(sparPose(a), p)
    }
  }
  assert.ok(Math.min(...pitch) < -17)
  assert.ok(Math.max(...pitch) > 2)
  assert.ok(Math.abs(pitch.at(-1)) < 0.3)
})

test('A target across the body cannot stretch the arm or snap the forepaw into position', () => {
  const a = { time: 0, challenger: true, contactSide: -1 }
  const idle = sparPose(a)
  Object.assign(a, { contactWeight: 1, pawR: 1, reach: 1, contactPoint: new Vector3(0.49, 0.31, 0.36) })
  let last = new Vector3(...idle.rightForePaw)
  for (let i = 1; i <= 24; i++) {
    a.time = i / 60
    const p = sparPose(a)
    const next = new Vector3(...p.rightForePaw)
    assert.ok(last.distanceTo(next) < 0.065)
    assert.ok(next.x > -0.23)
    last = next
  }
})
