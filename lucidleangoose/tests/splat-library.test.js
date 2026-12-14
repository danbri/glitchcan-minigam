import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  composeSplats,
  splatLibrary,
  splatAsset,
  splatObject,
  fittedSplat,
} from '../src/engine/splat-library.js'
import { decodeSplat } from '../src/engine/splat-formats.js'

function fixture() {
  const dot = (x) => [x, 0, 0, 0, 0, 0, 1, 0.1, 0.2, 0.3, 1, 0.8, 0.6, 1]
  return {
    version: 1,
    meridianWorld: 'splats',
    title: 'Pair',
    assets: [splatAsset('dots', [...dot(1), ...dot(3)])],
    objects: [splatObject(0)],
  }
}
const approx = (value, expected) =>
  assert.ok(Math.abs(value - expected) < 1e-5, value + ' ≠ ' + expected)
test('Splat object rotations affect center and quaternion, size controls Gaussian widths independently', () => {
  const doc = fixture()
  Object.assign(doc.objects[0], {
    position: [2, 0, 0],
    rotation: [0, 0, 90],
    size: 2,
    scale: 3,
    tint: '#ff00ff',
    opacity: 0.5,
  })
  const points = composeSplats(doc)
  approx(points[0], 2)
  approx(points[1], 3)
  approx(points[5], Math.SQRT1_2)
  approx(points[6], Math.SQRT1_2)
  approx(points[7], 0.6)
  approx(points[11], 0)
  approx(points[13], 0.5)
})
test('Splat edits affect a selected range in a single object, leaving the shared prototype intact', () => {
  let points
  const doc = fixture(),
    model = splatLibrary(doc, (data) => (points = data))
  model.duplicate()
  const selection = { start: 1, count: 1 }
  model.edit({ opacity: 0.33, size: 3 }, selection, true)
  approx(points[55], 0.33)
  assert.equal(model.object.edits.length, 0)
  model.edit({ opacity: 0.25, size: 2 }, selection)
  approx(points[13], 1)
  approx(points[27], 1)
  approx(points[41], 1)
  approx(points[55], 0.25)
  approx(points[49], 0.2)
  model.undo()
  approx(points[55], 1)
  model.redo()
  approx(points[55], 0.25)
  model.extract(selection)
  assert.equal(model.scene.assets.length, 2)
  approx(model.scene.assets[1].data[13], 0.25)
  assert.deepEqual(model.scene.assets[0], doc.assets[0])
  const saved = JSON.parse(JSON.stringify(model.toDocument()))
  assert.deepEqual(composeSplats(saved), points)
  model.remove()
  model.undo()
  assert.deepEqual(model.scene, saved)
})
test('Splat scrubbing preserves redo on cancel and commits one undo step per drag', () => {
  let points
  const model = splatLibrary(fixture(), (data) => (points = data))
  const original = points
  model.edit({ copies: 3 })
  model.undo()
  const selection = { start: 1, count: 1 }
  for (const x of [0.2, 0.6, 1]) model.edit({ position: [x, 0, 0] }, selection, true)
  approx(points[14], 4)
  model.cancelPreview()
  assert.deepEqual(points, original)
  assert.equal(model.object.edits.length, 0)
  assert.equal(model.canUndo, false)
  model.redo()
  assert.equal(points.length, 3 * original.length)
  model.undo()
  for (const copies of [2, 4, 5]) model.edit({ copies }, null, true)
  model.edit({ copies: 5 })
  assert.equal(model.canRedo, false)
  assert.equal(points.length, 5 * original.length)
  model.undo()
  assert.deepEqual(points, original)
  assert.equal(model.canUndo, false)
})
test('Import retains raw coordinates, anchors new instances, and rejects invalid data atomically', () => {
  const binary = new ArrayBuffer(32),
    view = new DataView(binary)
  view.setFloat32(0, 110, true)
  view.setFloat32(12, 1, true)
  const asset = splatAsset('import', decodeSplat(binary))
  const model = splatLibrary(fixture())
  model.import(asset)
  assert.deepEqual(model.object, fittedSplat(1, asset))
  assert.equal(composeSplats(model.scene)[28], 0)
  model.edit({ scale: 0.2, rotation: [0, 90, 0] })
  approx(composeSplats(model.scene)[30], 0)
  assert.equal(model.scene.assets[1].data[0], 110)
  const before = model.toDocument()
  assert.throws(() => model.edit({ copies: 1e8 }))
  assert.throws(() => model.edit({ opacity: 3 }))
  assert.throws(() => model.edit({ scale: 4 }, { start: 1, count: 1 }))
  assert.throws(() => model.replace({ ...fixture(), assets: [] }))
  assert.throws(() => model.import(splatAsset('bad', [NaN])))
  assert.deepEqual(model.scene, before)
})
test('Default Sunbird scene and randomized swarms are reproducible after save and reopen', () => {
  const model = splatLibrary()
  assert.ok(model.scene.assets[0].parts.length > 4)
  const original = composeSplats(model.scene)
  assert.ok(original.length > 140000)
  assert.ok(original.every(Number.isFinite))
  model.select(2)
  model.edit({ copies: 28, spread: 3, seed: 779 })
  const points = composeSplats(model.scene)
  assert.ok(points.length > original.length)
  assert.deepEqual(
    points,
    composeSplats(splatLibrary(JSON.parse(JSON.stringify(model.toDocument()))).scene),
  )
  model.edit({ seed: 528 })
  assert.notDeepEqual(points, composeSplats(model.scene))
})
