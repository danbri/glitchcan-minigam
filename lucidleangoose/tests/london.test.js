import assert from 'node:assert/strict'
import test from 'node:test'
import map from '../public/london/map.json' with { type: 'json' }
import { layout, material, schedule } from '../src/worlds/londonFacade.js'

test('Canary Wharf landmarks retain floor counts and distinctive facade systems', () => {
  for (const [x, z, h, floors, style, kind] of [
    [0, -3, 210, 50, 'facade', material.stainless],
    [27, 1, 194, 46, 'facade', material.stainless],
    [-409, 254, 233.5, 75, 'facade', material.pinnacle],
    [-386, 84, 218.6, 58, 'diamond', material.diagrid],
  ]) {
    const face = schedule(x, z, h, 0, floors, style)
    assert.equal(face.kind, kind)
    assert.equal(face.levels, floors)
  }
  assert.equal(schedule(304, 124, 123.7, 0, 2, 'facade').levels, 31)
  assert.equal(schedule(130, -91, 199.5, 186.3, 0, 'facade').levels, 3)
})

test('The London extract has outward-facing walls and whole window bays', () => {
  for (const [height, base, floors, style, p] of map.buildings) {
    if (style === 'spire') continue
    let area = 0,
      x = 0,
      z = 0
    const lengths = []
    for (let i = 0; i < p.length; i += 2) {
      const a = p[i],
        b = p[i + 1],
        c = p[(i + 2) % p.length],
        d = p[(i + 3) % p.length]
      area += a * d - b * c
      x += a
      z += b
      lengths.push(Math.hypot(c - a, d - b) / 10)
    }
    assert.ok(area < 0, 'single-sided walls need clockwise outlines')
    const face = schedule(x / (5 * p.length), z / (5 * p.length), height, base, floors, style)
    assert.ok(Number.isInteger(face.levels) && face.levels >= 1)
    assert.ok(Number.isInteger(face.seed))
    for (const length of lengths) {
      const { columns, diamonds } = layout(length, face.kind)
      assert.ok(Number.isInteger(columns) && columns >= 1)
      if (style === 'diamond') assert.equal(columns, diamonds * 8)
    }
  }
})

test('Greenland Pier framing matches the main towers and temporary lights in the 4:3 reference', async () => {
  const { PerspectiveCamera, Vector3 } = await import('three')
  const { pierView, pierLights } = await import('../src/worlds/greenland-pier.js')
  const view = pierView(map)
  const camera = new PerspectiveCamera(view.fov, 4 / 3, view.near, 800)
  camera.position.fromArray(view.camera)
  camera.lookAt(...view.target)
  camera.updateMatrixWorld()
  function project(x, y, z) {
    const p = new Vector3(x, y, z).multiplyScalar(0.1).project(camera)
    return [(1 + p.x) * 912, (1 - p.y) * 684]
  }
  for (const [i, u, v] of [
    [1101, 160, 400],
    [732, 391, 204],
    [1457, 1128, 520],
    [1234, 1605, 268],
  ]) {
    const [height, , , , ring] = map.buildings[i]
    let x = 0,
      z = 0
    for (let k = 0; k < ring.length; k += 2) {
      x += ring[k]
      z += ring[k + 1]
    }
    const [a, b] = project(x / (5 * ring.length), height + 3.8, z / (5 * ring.length))
    assert.ok(Math.abs(a - u) < 33 && Math.abs(b - v) < 39, 'tower ' + i + ' at ' + a + ', ' + b)
  }
  const details = pierLights(map)
  const lamps = details.children.find((o) => o.isPoints).geometry.attributes.position
  const spots = Array.from({ length: lamps.count }, (_, i) =>
    project(lamps.getX(i), lamps.getY(i), lamps.getZ(i)),
  )
  for (const [x, y] of [
    [1033, 332],
    [1086, 467],
    [1633, 1255],
  ]) {
    assert.ok(
      spots.some(([u, v]) => Math.hypot(u - x, v - y) < 15),
      'missing light at ' + x + ', ' + y,
    )
  }
  details.traverse((obj) => {
    obj.geometry?.dispose()
    obj.material?.dispose()
    obj.dispose?.()
  })
})
