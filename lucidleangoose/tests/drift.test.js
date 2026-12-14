import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { drift } from '../src/worlds/drift.js'
import { World } from '../src/engine/world.js'
import { packDriftCells } from '../src/engine/gpu-drift.js'

test('Drift flight traverses camera-relative windows and restores the edited, packed cell', async () => {
  const world = new World()
  try {
    const view = drift(world)
    const d = world.drift,
      camera = new PerspectiveCamera(),
      controls = { target: new Vector3(...view.target) }
    camera.position.fromArray(view.camera)
    const { id, baseHeight } = d.selected
    assert.equal(id, 'drift/130/-141')
    assert.ok(d.layer.visible)
    world.show('Drift buildings & quays', false)
    assert.equal(d.layer.visible, false)
    world.show('Drift buildings & quays', true)
    d.editing = true
    d.setHeight(57.3)
    assert.ok(d.selected.top > 57.3)
    const resident = new Set(d.cells.cells.keys())
    const packed = packDriftCells(d.cells.cells)
    function verifyPacked() {
      const cells = d.cells.cells
      const data = packDriftCells(cells)
      for (let i = 0; i < data.length; i += 16) {
        const c = cells.get('drift/' + data[i + 12] + '/' + data[i + 13])
        assert.equal(data[i], Math.fround(c.h))
        assert.equal(data[i + 1], Math.fround(c.top))
        assert.equal(data[i + 14], +!c.wild)
      }
    }
    function cross() {
      assert.ok(d.fly())
      assert.ok(!d.fly())
      assert.equal(d.editing, false)
      const step = 0.125
      for (let i = 0; i < 72; i++) {
        const prev = camera.position.clone()
        d.update(camera, controls, step)
        assert.ok(camera.position.distanceTo(prev) < 46)
        assert.equal(d.cells.cells.size, 1024)
        if (i === 36) verifyPacked()
      }
      assert.ok(!d.flying)
      assert.equal(d.progress, 1)
      assert.deepEqual(view.camera, camera.position.toArray())
      verifyPacked()
    }
    cross()
    assert.equal(d.selected.id, 'drift/74/-94')
    assert.equal(
      [...resident].some((id) => d.cells.cells.has(id)),
      false,
    )
    cross()
    assert.equal(d.selected.h, 57.3)
    assert.deepEqual(packDriftCells(d.cells.cells), packed)
    d.resetHeight()
    assert.equal(d.selected.h, baseHeight)
    assert.equal(d.select(0, 0), false)
    assert.ok(d.fly())
    d.update(camera, controls, 4)
    d.reset()
    assert.ok(!d.flying && d.traffic.root.visible)
    assert.equal(d.selected.id, id)
  } finally {
    world.dispose()
  }
})
test('Refinery is a direct entry into the same district', async () => {
  const world = new World()
  try {
    drift(world, null, 'refinery')
    assert.equal(world.drift.stop, 1)
    assert.equal(world.drift.selected.id, 'drift/74/-94')
    assert.equal(world.drift.selected.zone, 4)
  } finally {
    world.dispose()
  }
})
