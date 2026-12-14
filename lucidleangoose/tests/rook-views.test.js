import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Player } from '../src/engine/player.js'
import { createDuel, rivals } from '../src/worlds/rook-duel.js'
import { duelShots } from '../src/worlds/rook-views.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'

function skyline() {
  const map = JSON.parse(readFileSync(new URL('../public/london/map.json', import.meta.url)))
  const objects = []
  const solid = new T.MeshBasicMaterial({ side: T.DoubleSide })
  for (const [height, base, , , path] of map.buildings) {
    if (height < 140) continue
    const points = []
    for (let i = 0; i < path.length; i += 2) points.push(new T.Vector2(path[i] / 100, path[i + 1] / 100))
    const shape = new T.Shape(points)
    const mesh = new T.Mesh(
      new T.ExtrudeGeometry(shape, { depth: (height - base) / 10, bevelEnabled: false }),
      solid,
    )
    mesh.rotation.x = Math.PI / 2
    mesh.position.y = (height + 3.8) / 10
    mesh.updateMatrixWorld()
    objects.push(mesh)
  }
  // Flatten the instances once to avoid raycasting thousands of fixtures
  // below the lowest duel floor for every camera and every body sample.
  const plant = wharfDetail(map, true)
  plant.scale.setScalar(0.1)
  plant.updateMatrixWorld()
  const matrix = new T.Matrix4(),
    bounds = new T.Box3()
  for (const mesh of plant.children) {
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld)
      bounds.copy(mesh.geometry.boundingBox).applyMatrix4(matrix)
      if (bounds.max.y < 14.4) continue
      const piece = new T.Mesh(mesh.geometry, solid)
      piece.matrixWorld.copy(matrix)
      objects.push(piece)
    }
  }
  return objects
}

const scene = skyline()
for (const [level, rival] of rivals.entries()) {
  test(`All four ${rival.name} views keep the intended wizards clear of the skyline and in frame`, () => {
    const game = createDuel({ getItem: () => String(rivals.length + 1) })
    assert.ok(game.start(level))
    const shots = duelShots(game)
    assert.deepEqual(
      shots.map((s) => s.label),
      ['Rooftops', 'Frost', rival.name, 'Above'],
    )
    for (const [index, view] of shots.entries()) {
      const camera = new T.PerspectiveCamera()
      camera.position.fromArray(view.camera)
      assert.ok(camera.position.y > view.ground)
      camera.lookAt(new T.Vector3(...view.target))
      camera.updateMatrixWorld()
      const right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
      const samples = []
      const subjects = index === 1 || index === 2 ? [game.roosts[index - 1]] : game.roosts
      for (const base of subjects) {
        for (const y of [0.05, 0.25, 0.55, 0.92, 1.24])
          for (const x of [-0.34, 0, 0.34]) {
            const p = base.clone().addScaledVector(right, x * game.scale)
            p.y += y * game.scale
            samples.push(p)
            const direction = p.clone().sub(camera.position)
            const ray = new T.Raycaster(
              camera.position,
              direction.clone().normalize(),
              0,
              direction.length(),
            )
            assert.equal(ray.intersectObjects(scene).length, 0, view.label)
          }
      }
      for (const aspect of [0.42, 0.45, 0.55, 0.75, 1, 1.13, 16 / 9]) {
        camera.aspect = aspect
        Player.prototype.projection.call({ camera, view })
        camera.updateProjectionMatrix()
        for (const sample of samples) {
          const { x, y, z } = sample.clone().project(camera)
          assert.ok(
            Math.abs(x) < 0.96 && y > -0.65 && y < 0.8 && z < 1 && z > -1,
            `${view.label} at aspect ${aspect}`,
          )
        }
      }
    }
  })
}
