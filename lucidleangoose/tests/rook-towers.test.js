import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, ExtrudeGeometry, Matrix4, Mesh, Raycaster, Shape, Vector2, Vector3 } from 'three'
import { towers } from '../src/worlds/rook-towers.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'

const map = JSON.parse(readFileSync(new URL('../public/london/map.json', import.meta.url)))
const pad = 0.54
const plant = wharfDetail(map, true)
plant.scale.setScalar(0.1)
plant.updateMatrixWorld(true)

// Extrude just the buildings tall enough to obstruct an attack. Map coordinates
// are decimetres, with +z south. The extrusion runs down from the roof.
const buildings = new Map()
for (const [lot, [height, , , , path]] of map.buildings.entries()) {
  if (height < 140) continue
  const points = []
  for (let i = 0; i < path.length; i += 2) points.push(new Vector2(path[i] / 100, path[i + 1] / 100))
  const mesh = new Mesh(
    new ExtrudeGeometry(new Shape(points), { depth: height / 10, bevelEnabled: false }),
  )
  mesh.rotation.x = Math.PI / 2
  mesh.position.y = (height + 3.8) / 10
  mesh.updateMatrixWorld()
  buildings.set(lot, mesh)
}

test('Eight distinct mapped roofs support their full summoning circles', () => {
  assert.equal(towers.length, 8)
  assert.equal(new Set(towers.map((t) => t.lot)).size, 8)
  assert.deepEqual(
    towers.slice(0, 2).map((t) => t.position.toArray()),
    [
      [-6.05, 15.78, 25.37],
      [-1.04, 15.78, 26.1],
    ],
  )
  assert.equal(towers.at(-1).height, 233.5)
  for (const { lot, name, height, position } of towers) {
    assert.equal(map.buildings[lot][0], height)
    const down = new Raycaster(position.clone(), new Vector3(0, -1, 0), 0, 0.11)
    for (let i = 0; i <= 48; i++) {
      const angle = (i * Math.PI) / 24
      down.ray.origin.copy(position)
      if (i) down.ray.origin.add(new Vector3(pad * Math.cos(angle), 0, pad * Math.sin(angle)))
      const [hit] = down.intersectObject(buildings.get(lot))
      assert.ok(hit && Math.abs(hit.distance - 0.1) < 1e-5, name)
    }
  }
})

test('No rooftop equipment intersects a wizard pad', () => {
  const mat = new Matrix4(),
    box = new Box3()
  for (const mesh of plant.children) {
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, mat)
      box.copy(mesh.geometry.boundingBox).applyMatrix4(mat.premultiply(mesh.matrixWorld))
      for (const { name, position } of towers) {
        if (box.max.y < position.y) continue
        assert.ok(box.distanceToPoint(position.clone().setY(box.max.y)) >= pad, name)
      }
    }
  }
})

test('Every opponent is in range with a clear line of sight at staff height', () => {
  const scene = [plant, ...buildings.values()]
  const tips = towers.map((t) => t.position.clone().add(new Vector3(0, 0.9, 0)))
  for (let i = 1; i < tips.length; i++) {
    const start = tips[i - 1],
      end = tips[i]
    const range = start.distanceTo(end)
    const ray = new Raycaster(start, end.clone().sub(start).normalize(), 0, range)
    assert.ok(range < 21, towers[i].name)
    assert.equal(ray.intersectObjects(scene).length, 0, towers[i].name)
  }
})
