import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Quaternion, Vector3, WebGPUCoordinateSystem } from 'three'
import { createRig } from '../src/engine/rook-xr.js'
import { createDuel } from '../src/worlds/rook-duel.js'

test('XR recenter fits any roof and initial heading without levelling a real head tilt', () => {
  const head = new PerspectiveCamera(),
    rig = createRig()
  for (let n = 1; n <= 7; n++) {
    const game = createDuel({ getItem: () => String(n) })
    const position = new Vector3(4.68, 1.32, -0.3)
    const orientation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 1.39 * n)
    rig.center({ position, orientation }, game)
    rig.pose(head, { position, orientation })
    const axis = game.next.position.clone().sub(game.home.position).setY(0).normalize()
    const forward = head.getWorldDirection(new Vector3())
    assert.ok(axis.distanceTo(forward) < 1e-8)
    assert.ok(
      head.position.distanceTo(game.home.position.clone().add(new Vector3(0, 0.97 * game.scale, 0))) <
        1e-8,
    )
    const local = new Vector3(0.12, -0.27, -0.38).applyQuaternion(orientation).add(position)
    const grip = rig.place(local, new Vector3())
    assert.ok(
      head
        .worldToLocal(grip)
        .divideScalar(rig.units)
        .distanceTo(new Vector3(0.12, -0.27, -0.38)) < 1e-8,
    )
    orientation.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.3))
    rig.pose(head, { position, orientation })
    assert.ok(head.getWorldDirection(forward).y < -0.28)
  }
})
test('stereo eye separation, off-axis centre and projection depth survive the WebGPU conversion', () => {
  const game = createDuel({ getItem: () => 2 })
  const rig = createRig(),
    pose = { position: new Vector3(0, 1.6, 0), orientation: new Quaternion() }
  rig.center(pose, game)
  const positions = []
  for (const sign of [-1, 1]) {
    const view = new PerspectiveCamera(95, 1.04, 0.045, 1300)
    view.projectionMatrix.elements[8] = sign * 0.04
    const camera = new PerspectiveCamera()
    rig.eye(camera, {
      transform: { ...pose, position: pose.position.clone().setX(sign * 0.032) },
      projectionMatrix: view.projectionMatrix.toArray(),
    })
    assert.equal(camera.coordinateSystem, WebGPUCoordinateSystem)
    const near = new Vector3(0, 0, -0.045 * rig.units).applyMatrix4(camera.projectionMatrix)
    const far = new Vector3(0, 0, -1300 * rig.units).applyMatrix4(camera.projectionMatrix)
    assert.ok(Math.abs(near.z) < 1e-6 && Math.abs(far.z - 1) < 1e-6)
    assert.ok(Math.abs(near.x + 0.04 * sign) < 1e-6)
    positions.push(camera.position)
  }
  assert.ok(Math.abs(positions[0].distanceTo(positions[1]) / rig.units - 0.064) < 1e-6)
})
