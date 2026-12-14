import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createFocus } from '../src/worlds/rook-focus.js'

test('The focus and open ward stay on the tracked ray through charge, roll and release', () => {
  const { root, tip, update, dispose } = createFocus()
  const crystal = root.getObjectByName('Rook · star crystal')
  const ward = root.getObjectByName('Rook · protective circle')
  assert.deepEqual(tip.toArray(), [0, 0, -0.36])
  assert.equal(ward.visible, false)
  root.position.set(4, 13, 6)
  for (const t of [0, 0.5, 1]) {
    root.rotation.set(t, -2 * t, 3 * t)
    update(1 - t, 1, t, 4 * t, t === 1)
    assert.ok(crystal.getWorldPosition(new Vector3()).distanceTo(root.localToWorld(tip.clone())) < 1e-6)
    assert.ok(ward.visible && ward.material.transparent && !ward.material.depthWrite)
    assert.ok(
      ward.getWorldPosition(new Vector3()).distanceTo(root.localToWorld(new Vector3(0, 0, -0.46))) <
        1e-6,
    )
    const points = ward.geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const radius = Math.hypot(points.getX(i), points.getY(i))
      assert.ok(radius > 0.08 && radius < 0.163)
    }
  }
  dispose()
})

test('Full charge fits six draws per hand and Lite reduces the particle count without rebuilding', () => {
  const { root, update, dispose } = createFocus()
  const motes = root.getObjectByName('Rook · gathering motes')
  assert.equal(motes.visible, false)
  update(1, 1, 0, 0)
  const drawn = root.children.filter((m) => m.visible)
  assert.ok(drawn.length <= 6)
  let triangles = 0
  for (const { material, geometry, count } of drawn) {
    assert.equal(material.userData.nightLit, true)
    assert.equal(material.fog, false)
    const { position } = geometry.attributes
    for (let i = 0; i < position.count; i++)
      assert.ok(Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i)))
    if (geometry.index) assert.ok(geometry.index.array.every((i) => i < position.count))
    triangles += ((geometry.index?.count ?? position.count) / 3) * (count ?? 1)
  }
  assert.ok(triangles < 2400)
  const full = motes.count,
    matrix = motes.instanceMatrix,
    initial = matrix.array.slice()
  update(1, 1, 0, 1)
  assert.notDeepEqual(matrix.array, initial)
  update(0, 0, 1, 2, true)
  assert.ok(motes.visible && motes.count > 0 && motes.count < full)
  assert.equal(matrix, motes.instanceMatrix)
  assert.ok(matrix.array.every(Number.isFinite))
  update(0.5)
  assert.equal(motes.count, full)
  dispose()
})

test('Releasing one controller leaves the other focus and its resources intact', () => {
  const left = createFocus(),
    right = createFocus()
  let released = 0
  for (const hand of [left, right]) {
    for (const m of hand.root.children) {
      m.geometry.addEventListener('dispose', () => released++)
      m.material.addEventListener('dispose', () => released++)
      m.material.map?.addEventListener('dispose', () => released++)
    }
  }
  left.update(1, 1, 1, 1)
  assert.equal(right.root.getObjectByName('Rook · protective circle').visible, false)
  left.dispose()
  assert.equal(released, 2 * left.root.children.length + 1)
  right.update(1, 1, 0, 2)
  right.dispose()
  assert.equal(released, 4 * left.root.children.length + 2)
})
