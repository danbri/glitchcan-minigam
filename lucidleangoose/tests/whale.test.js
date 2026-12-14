import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createWhale } from '../src/worlds/whale.js'

test('the humpback has opaque closed surfaces and valid skinning weights', () => {
  const mesh = createWhale()
  assert.ok(mesh.isSkinnedMesh)
  assert.equal(mesh.material.transparent, false)
  assert.ok(mesh.material.depthWrite && mesh.material.depthTest)
  const { position, normal, skinIndex, skinWeight } = mesh.geometry.attributes
  const n = new Vector3()
  for (let v = 0; v < position.count; v++) {
    assert.ok(Math.abs(n.fromBufferAttribute(normal, v).length() - 1) < 1e-5)
    let weight = 0
    for (let i = 0; i < 4; i++) {
      assert.ok(skinIndex.getComponent(v, i) < mesh.skeleton.bones.length)
      weight += skinWeight.getComponent(v, i)
    }
    assert.ok(Math.abs(weight - 1) < 1e-6)
  }
  // Every directed edge must have exactly one oppositely wound partner.
  const edges = new Set()
  const ids = mesh.geometry.index.array
  for (let i = 0; i < ids.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = ids[i + j],
        b = ids[i + ((j + 1) % 3)]
      assert.notEqual(a, b)
      edges.add(a * position.count + b)
    }
  }
  assert.equal(edges.size, ids.length)
  for (const key of edges) {
    const a = Math.floor(key / position.count)
    const b = key % position.count
    assert.ok(edges.has(b * position.count + a))
  }
})

test('spray anchors follow the deformed trunk precisely, including after a seek', () => {
  const mesh = createWhale()
  const { position, trait } = mesh.geometry.attributes
  const sample = new Vector3(),
    vertex = new Vector3()
  const initial = mesh.localPoint(-5.5, 0)
  const skull = mesh.localPoint(3.5, Math.PI / 2)
  mesh.animate(1.2, 0.72)
  assert.ok(mesh.localPoint(-5.5, 0).distanceTo(initial) > 0.2)
  assert.deepEqual(mesh.localPoint(3.5, Math.PI / 2), skull)
  for (let i = 0; i < position.count; i += 13) {
    if (trait.getX(i) !== 0) continue
    const angle = trait.getY(i) * (position.getZ(i) < 0 ? -1 : 1)
    mesh.localPoint(position.getX(i), angle, sample)
    mesh.getVertexPosition(i, vertex)
    assert.ok(sample.distanceTo(vertex) < 1e-5)
  }
  mesh.animate(0)
  assert.deepEqual(mesh.localPoint(-5.5, 0), initial)
})

test('releasing the humpback disposes the joint and skin textures', () => {
  const mesh = createWhale()
  mesh.skeleton.computeBoneTexture()
  let disposed = 0
  mesh.skeleton.boneTexture.addEventListener('dispose', () => disposed++)
  mesh.material.uniforms.pores.value.addEventListener('dispose', () => disposed++)
  mesh.dispose()
  mesh.material.dispose()
  mesh.geometry.dispose()
  assert.equal(disposed, 2)
})
