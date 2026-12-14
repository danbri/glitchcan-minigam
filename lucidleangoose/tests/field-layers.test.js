import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { compileField, createFieldLayers } from '../src/engine/field-program.js'
import { intersectField, sampleField } from '../src/engine/field-sample.js'
import { implicit } from '../src/engine/implicit.js'

const point = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const ray = (x) => new Ray(point(x, 0, 4), point(0, 0, -1))
const ball = (r) => ({ type: 'sphere', params: { r } })
const ref = (id, x = 0) => ({ type: 'ref', id, transform: { translate: [x, 0, 0] } })
const union = (...children) => ({ type: 'union', children })
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.0002, a + ' != ' + b)

test('The shared layer controller separates displayed ancestor paths from geometry selected by solo', () => {
  let included
  const layers = createFieldLayers((isShown) => {
    included = isShown
  })
  const spine = layers.ref('', 'Spine')
  const tip = layers.ref(spine, 'Tip~1')
  const spur = layers.ref(tip, 'Spur')
  const other = layers.ref(spine, 'Tip')
  layers.solid(spur)
  layers.solid(other)
  assert.equal(tip, '/Spine/Tip~01')
  assert.equal(layers.ref(spine, 'Tip'), other)
  assert.equal(layers.setLayerSolo(tip), true)
  assert.ok(layers.layerTree[0].effectiveVisible)
  assert.ok(included(tip) && included(spur))
  assert.ok(!included('') && !included(spine) && !included(other))
  layers.setLayerSolo(null)
  assert.ok(included('') && included(spine) && included(other))
})

test('Layers follow reachable call paths, combining repetitions and mirror copies under each parent', () => {
  const doc = {
    fieldVersion: 1,
    defs: {
      Feather: ball(0.2),
      Wing: { type: 'mirror', child: union(ref('Feather', 2), ref('Feather', 3)) },
      Tail: ref('Feather', 5),
      'Wing/Feather': ball(0.3),
      Unused: ball(1),
    },
    root: union(ref('Wing'), ref('Tail'), ref('Wing/Feather', 7)),
  }
  const model = compileField(doc)
  const [wing, tail, separate] = model.layerTree
  assert.deepEqual(
    model.layerTree.map((x) => x.name),
    ['Wing', 'Tail', 'Wing/Feather'],
  )
  assert.equal(wing.children.length, 1)
  assert.equal(wing.children[0].id, '/Wing/Feather')
  assert.equal(tail.children[0].id, '/Tail/Feather')
  assert.equal(separate.id, '/Wing~1Feather')
  const visible = model.visibleGroups
  assert.equal(visible.length, 6)
  for (const x of [-3, -2, 2, 3]) close(intersectField(model, ray(x)).distance, 3.8)
  assert.equal(model.setLayerVisible('/Wing/Feather', false), true)
  assert.equal(visible.length, 2)
  assert.equal(model.groups.length, 6)
  for (const x of [-3, -2, 2, 3]) {
    assert.equal(intersectField(model, ray(x)), null)
    assert.ok(sampleField(model, point(x)) > 0)
  }
  close(intersectField(model, ray(5)).distance, 3.8)
  close(intersectField(model, ray(7)).distance, 3.7)
  model.setLayerVisible(wing.id, false)
  model.setLayerVisible(wing.id, true)
  assert.equal(wing.children[0].visible, false)
  assert.equal(visible.length, 2)
  model.setLayerVisible(wing.children[0].id, true)
  assert.ok(visible.every((g, i) => g === model.groups[i]))
  assert.equal(model.setLayerVisible('/Unused', false), false)
})

test('Solo isolates nested geometry while local visibility survives parent toggles and batched edits', () => {
  const doc = {
    fieldVersion: 1,
    defs: {
      Body: union(ball(1), ref('Face', 2)),
      Face: union(ball(0.4), ref('Ear', 1)),
      Ear: ball(0.15),
    },
    root: union(ball(0.5), ref('Body')),
  }
  const actor = implicit(doc)
  const model = actor.program
  const [body] = model.layerTree
  const [face] = body.children
  const [ear] = face.children
  assert.equal(model.setLayerSolo(face.id), true)
  assert.equal(model.soloLayer, face.id)
  assert.equal(model.visibleGroups.length, 2)
  assert.equal(actor.intersectLocal(ray(0)), null)
  assert.ok(actor.distanceAt(point(2)) < 0)
  assert.ok(actor.boundingBox.min.x > 1.5)
  model.setLayerVisible(body.id, false)
  assert.ok(face.visible && !face.effectiveVisible)
  assert.ok(actor.boundingBox.isEmpty())
  assert.equal(actor.distanceAt(point(2)), Infinity)
  assert.equal(actor.intersectLocal(ray(2)), null)
  const before = actor.editRevision
  model.setLayerVisibility(
    new Map([
      [body.id, true],
      [ear.id, false],
    ]),
  )
  assert.equal(actor.editRevision, before + 1)
  assert.equal(model.visibleGroups.length, 1)
  assert.ok(face.effectiveVisible && !ear.visible)
  assert.equal(model.setLayerVisible(ear.id, false), false)
  assert.equal(model.setLayerSolo('/Missing'), false)
  assert.equal(actor.editRevision, before + 1)
  model.setLayerSolo(null)
  assert.equal(model.visibleGroups.length, 3)
  assert.ok(actor.boundingBox.max.x < 2.5)
  assert.deepEqual(actor.toLucid(), doc)
  actor.dispose()
})

test('Filtering a blended region keeps its visible shape references, live softness and tight bounds', () => {
  const model = compileField({
    fieldVersion: 1,
    channels: { shift: 0, softness: 0.4 },
    defs: { A: ball(1), B: ball(1), Far: ball(1) },
    root: {
      type: 'smoothUnion',
      k: { var: 'softness' },
      children: [union(ref('A'), ref('B')), ref('Far', { var: 'shift' })],
    },
  })
  const [full] = model.groups
  model.setLayerVisible('/Far', false)
  const [partial] = model.visibleGroups
  assert.equal(partial.shapes.length, 2)
  assert.equal(partial.shapes[1], full.shapes[1])
  close(sampleField(model, point()), -1.1)
  model.update({ shift: 6, softness: 0.8 })
  assert.equal(model.visibleGroups[0], partial)
  assert.equal(partial.k, 0.8)
  assert.ok(full.bounds.max.x > 7 && partial.bounds.max.x < 1.21)
  close(intersectField(model, ray(0)).distance, 2.8)
  assert.equal(intersectField(model, ray(6)), null)
  model.setLayerVisible('/A', false)
  close(intersectField(model, ray(0)).distance, 3)
  model.setLayerVisible('/Far', true)
  close(intersectField(model, ray(6)).distance, 3)
  model.setLayerVisible('/A', true)
  assert.equal(model.visibleGroups[0], full)
})

test('Hiding cutters closes cavities and hiding the base never turns a cutter into a solid', () => {
  for (const type of ['subtract', 'smoothSubtract']) {
    const model = compileField({
      fieldVersion: 1,
      defs: { Shell: ball(2), Bore: ball(0.5), Pit: ball(0.25) },
      root: { type, k: 0.1, children: [ref('Shell'), ref('Bore'), ref('Pit', 1)] },
    })
    assert.deepEqual(
      model.layerTree.map((x) => x.cutterOnly),
      [false, true, true],
    )
    assert.equal(model.setLayerSolo('/Bore'), false)
    close(sampleField(model, point()), 0.5)
    model.setLayerVisible('/Bore', false)
    assert.ok(sampleField(model, point()) < 0)
    close(sampleField(model, point(1)), 0.25)
    model.setLayerVisible('/Shell', false)
    assert.equal(model.visibleGroups.length, 0)
    assert.equal(intersectField(model, ray(1)), null)
    model.setLayerVisible('/Shell', true)
    assert.equal(model.visibleGroups[0].shapes[0], model.groups[0].shapes[0])
    assert.ok(sampleField(model, point()) < 0)
  }
})

test('An intersection with hidden operands reduces to its remaining visible fields', () => {
  for (const type of ['intersect', 'smoothIntersect']) {
    const model = compileField({
      fieldVersion: 1,
      defs: { Limit: ball(0.25), Body: ball(1) },
      root: { type, k: 0.1, children: [ref('Limit'), ref('Body')] },
    })
    close(sampleField(model, point()), -0.25)
    model.setLayerVisible('/Limit', false)
    close(sampleField(model, point()), -1)
    model.setLayerVisible('/Body', false)
    assert.equal(sampleField(model, point()), Infinity)
  }
})
