import test from 'node:test'
import assert from 'node:assert/strict'
import { RedFormat, Group, Vector3 } from 'three'
import { patrolShadow } from '../src/worlds/patrol-shadow.js'
import data from '../public/london/map.json' with { type: 'json' }

function fixture() {
  const actor = new Group()
  actor.scale.setScalar(0.1)
  const part = new Group()
  const shape = { type: 'ellipsoid', center: new Vector3(0, 0, 0), size: new Vector3(0.8, 0.8, 0.8) }
  part.program = { visibleGroups: [{ op: 'union', shapes: [shape] }] }
  actor.add(part)
  const update = patrolShadow(actor)
  const mesh = actor.children.find((c) => c.isMesh)
  const map = mesh.material.map
  assert.equal(map.format, RedFormat)
  assert.equal(map.userData.coverage, true)
  assert.equal(map.image.data.byteLength, 308 * 182)
  function place(x, y, z, surface = 'street', floor = 3.98) {
    actor.position.set(x, y, z).multiplyScalar(0.1)
    actor.rotation.set(0.23, 0.71, -0.39)
    update({}, { surface, floor })
    mesh.updateWorldMatrix(true, false)
  }
  function pixels(check) {
    const { width, height, data } = map.image
    const point = new Vector3()
    let n = 0
    for (let i = 0; i < width * height; i++) {
      const opacity = data[i]
      if (!opacity) continue
      const u = ((i % width) + 0.5) / width,
        v = (Math.floor(i / width) + 0.5) / height
      point
        .set((u - 0.5) * mesh.geometry.parameters.width, (v - 0.5) * mesh.geometry.parameters.height, 0)
        .applyMatrix4(mesh.matrixWorld)
        .multiplyScalar(10)
      check(point, opacity)
      n++
    }
    return n
  }
  return { mesh, map, place, pixels, shape, part }
}

test('Banked contact shadow remains horizontal, projects with the sun and sleeps at altitude', () => {
  const { mesh, map, place, pixels, shape, part } = fixture()
  shape.center.set(0.4, 1.4, -0.7)
  const floor = 3.98
  place(5, floor + 6, 4)
  assert.ok(mesh.material.opacity < 1 && mesh.material.opacity > 0)
  const center = new Vector3()
  let total = 0
  const n = pixels((p, opacity) => {
    assert.ok(Math.abs(p.y - floor - 0.025) < 1e-6)
    center.addScaledVector(p, opacity)
    total += opacity
  })
  assert.ok(n > 50)
  center.divideScalar(total)
  const expected = shape.center.clone().applyMatrix4(mesh.parent.matrixWorld).multiplyScalar(10)
  expected.addScaledVector(new Vector3(0.77, 0.43, -0.67), -(expected.y - floor) / 0.43)
  assert.ok(center.distanceTo(expected) < 0.03)
  const version = map.version
  place(5, floor + 16, 4)
  assert.equal(mesh.visible, false)
  assert.equal(version, map.version)
  place(5, floor, 4)
  assert.equal(mesh.visible, true)
  assert.equal(mesh.material.opacity, 1)
  part.program.soloLayer = '/Skull'
  place(5, floor, 4)
  assert.equal(mesh.visible, false)
})

function inside(x, z, outline) {
  let yes = false
  for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
    const xi = outline[i] / 10,
      zi = outline[i + 1] / 10,
      xj = outline[j] / 10,
      zj = outline[j + 1] / 10
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) yes = !yes
  }
  return yes
}

test('Shadow mask stays on the two mapped roofs and the rotated crown during contact', () => {
  const { place, pixels, shape } = fixture()
  shape.size.setScalar(12)
  for (const [name, index, x, y, z] of [
    ['crown', null, 1.375, 238.8, -3.275],
    ['tower', 248, 84.8, 203.8, 106.8],
    ['pavilion', 147, 69.8, 8.3, 201.8],
  ]) {
    place(x, y, z, name, y)
    const n = pixels((p) => {
      assert.ok(Math.abs(p.y - y - 0.015) < 1e-6)
      if (index !== null) {
        assert.ok(inside(p.x, p.z, data.buildings[index][4]))
      } else {
        const local = p
          .clone()
          .sub(new Vector3(x, y, z))
          .applyAxisAngle(new Vector3(0, 1, 0), 0.1386)
        assert.ok(Math.abs(local.x) <= 4.5 && Math.abs(local.z) <= 5)
      }
    })
    assert.ok(n > 3500)
    if (name === 'crown') assert.ok(n <= 9 * 10 * 49)
  }
})
