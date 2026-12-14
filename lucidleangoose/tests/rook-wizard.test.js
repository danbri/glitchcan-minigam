import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { createWizard, rivalColors } from '../src/worlds/rook-wizard.js'

function visible(wizard) {
  wizard.root.updateMatrixWorld(true)
  const drawn = wizard.root.children.filter((child) => child.visible && child.isSkinnedMesh)
  assert.equal(drawn.length, 1)
  return drawn[0]
}

test('Casting sockets coincide with the staff crystals under both handednesses and LODs', () => {
  for (const [i, variant] of [[0, 0], ...rivalColors.map((_, v) => [1, v])]) {
    const w = createWizard(i, variant)
    w.root.position.set(3, 20, 5)
    w.root.rotation.y = 1.72
    w.root.scale.setScalar(0.8)
    for (const pose of [
      [0.2, 0, 0, 0],
      [1.8, 1, 0, 0],
      [2.1, 0, 1, 0],
      [3.2, 0, 0, 1],
    ]) {
      let socket
      for (const lite of [false, true]) {
        w.update(...pose, lite)
        const m = visible(w)
        m.skeleton.update()
        const f = m.geometry.attributes.position
        const v = new Vector3()
        const tip = new Vector3()
        let n = 0
        for (let j = 0; j < f.count; j++) {
          v.fromBufferAttribute(f, j)
          // The focus has two equal antipodal vertices on the vertical
          // centreline. Its dimensions are independent of tessellation.
          if (
            Math.abs(v.x + 0.212) < 1e-5 &&
            Math.abs(v.z - 0.355) < 1e-5 &&
            Math.abs(Math.abs(v.y - 0.954) - 0.043) < 1e-5
          ) {
            tip.add(m.getVertexPosition(j, v))
            n++
          }
        }
        assert.ok(n >= 10)
        tip.multiplyScalar(1 / n)
        assert.ok(w.tip.distanceTo(tip) < 1e-5)
        if (socket) assert.ok(tip.distanceTo(socket) < 1e-5)
        socket = tip
      }
      if (!pose[1] && !pose[2] && !pose[3]) assert.equal(Math.sign(w.tip.x), i ? 1 : -1)
      if (pose[2]) assert.ok(w.tip.z > 0.55)
      if (pose[1]) assert.ok(w.tip.y > 1)
    }
  }
})

test('Cloth moves with a rooted hem, bounded work and normalised joint blends', () => {
  const w = createWizard(0)
  const near = visible(w)
  near.computeBoundingBox()
  assert.ok(Math.abs(near.boundingBox.max.y - 1) < 0.01)
  assert.ok(Math.abs(near.boundingBox.min.y) < 0.003)
  assert.ok(near.geometry.index.count / 3 < 10000)
  const hem = near.getVertexPosition(0, new Vector3())
  const v = new Vector3()
  const position = near.geometry.attributes.position
  let far = 0
  for (let j = 1; j < position.count; j++) if (position.getZ(j) < position.getZ(far)) far = j
  const train = near.getVertexPosition(far, new Vector3())
  w.update(1.1, 0.9, 0, 0)
  visible(w)
  assert.ok(near.getVertexPosition(0, v).distanceTo(hem) < 1e-5)
  assert.ok(near.getVertexPosition(far, v).distanceTo(train) > 0.05)
  w.update(1.1, 0.9, 0, 0, true)
  const low = visible(w)
  assert.equal(near.skeleton, low.skeleton)
  assert.ok(low.geometry.index.count < 0.5 * near.geometry.index.count)
  for (const m of [near, low]) {
    const a = m.geometry.attributes
    for (let j = 0; j < a.position.count; j++) {
      const w = a.skinWeight
      assert.ok(Math.abs(w.getX(j) + w.getY(j) + w.getZ(j) + w.getW(j) - 1) < 1e-5)
      assert.ok(Number.isFinite(m.getVertexPosition(j, v).length()))
    }
  }
})

test('Seven rival silhouettes and pigments survive reduced detail within one draw per eye', () => {
  assert.equal(rivalColors.length, 7)
  assert.equal(rivalColors[0], 0xff8542)
  assert.equal(new Set(rivalColors).size, 7)
  const shapes = [new Set(), new Set()],
    pigments = [new Set(), new Set()]
  const first = createWizard(1)
  for (let id = 0; id < rivalColors.length; id++) {
    const w = createWizard(1, id)
    let detailed
    for (const lod of [0, 1]) {
      w.update(1, 0.3, 0.1, 0, !!lod)
      first.update(1, 0.3, 0.1, 0, !!lod)
      const m = visible(w)
      assert.equal(m.material.userData.nightLit, true)
      assert.equal(m.material.fog, false)
      if (!id) {
        const original = visible(first)
        for (const [name, attr] of Object.entries(original.geometry.attributes)) {
          assert.deepEqual(m.geometry.attributes[name].array, attr.array)
        }
      }
      assert.ok(w.tip.equals(first.tip))
      if (!lod) {
        detailed = m.geometry.index.count
        assert.ok(detailed < 30000)
      } else {
        assert.ok(m.geometry.index.count < 12000)
        assert.ok(m.geometry.index.count < 0.5 * detailed)
      }
      const { skinIndex, position, color } = m.geometry.attributes
      const head = m.skeleton.bones.findIndex((b) => b.name === 'Cowl')
      let width = 0,
        height = 0,
        depth = 0
      const pigment = new Vector3()
      for (let k = 0; k < position.count; k++) {
        if (skinIndex.getX(k) !== head) continue
        width = Math.max(width, Math.abs(position.getX(k)))
        height = Math.max(height, position.getY(k))
        depth = Math.max(depth, -position.getZ(k))
        pigment.x += color.getX(k)
        pigment.y += color.getY(k)
        pigment.z += color.getZ(k)
      }
      assert.ok(height >= 0.99 && height < 1.2)
      shapes[lod].add([width, height, depth].map((v) => v.toFixed(2)).join('/'))
      pigments[lod].add(
        pigment
          .normalize()
          .toArray()
          .map((v) => v.toFixed(2))
          .join('/'),
      )
    }
    w.dispose()
  }
  first.dispose()
  for (const set of [...shapes, ...pigments]) assert.equal(set.size, rivalColors.length)
})

test('Retiring a rival releases both detail levels and the shared material and skeleton once', () => {
  const stage = new Group()
  const active = createWizard(1, 4)
  const next = createWizard(1, 6)
  stage.add(active.root, next.root)
  const mesh = visible(active)
  const lods = active.root.children.filter((o) => o.isSkinnedMesh).map((o) => o.geometry)
  const resources = [...lods, mesh.material, mesh.skeleton]
  const released = []
  for (const resource of resources) {
    const dispose = resource.dispose.bind(resource)
    resource.dispose = () => {
      released.push(resource)
      dispose()
    }
  }
  active.dispose()
  active.dispose()
  assert.equal(active.root.parent, null)
  assert.equal(next.root.parent, stage)
  assert.equal(released.length, 4)
  for (const resource of resources) assert.ok(released.includes(resource))
  next.dispose()
})
