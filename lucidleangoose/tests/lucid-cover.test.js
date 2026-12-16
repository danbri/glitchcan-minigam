// gpu-lucid.js boxCover: a Lucid field's box against the view (cull and scissor of its full-screen draw).
import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera } from 'three'
import { boxCover } from '../src/engine/gpu-lucid.js'

function stateFor(camera, model, lower, upper) {
  camera.updateMatrixWorld()
  const clip = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(model)
  const state = new Float32Array(88)
  clip.toArray(state)
  state.set(lower, 64)
  state.set(upper, 68)
  return state
}

test('a box in front of the eye gets its screen rectangle, one outside is culled', () => {
  const camera = new PerspectiveCamera(60, 2, 0.1, 1000)
  camera.position.set(0, 0, 10)
  const rect = [0, 0, 0, 0]
  // a 1 m box at the centre of the view, 10 m away: a small rectangle round the centre
  const centre = stateFor(camera, new Matrix4(), [-0.5, -0.5, -0.5], [0.5, 0.5, 0.5])
  assert.equal(boxCover(centre, 800, 400, rect), 2)
  assert.ok(rect[0] > 300 && rect[0] + rect[2] < 500, rect.join())
  assert.ok(rect[1] > 150 && rect[1] + rect[3] < 250, rect.join())
  // the projected centre of the box is inside the rectangle
  assert.ok(rect[0] < 400 && rect[0] + rect[2] > 400 && rect[1] < 200 && rect[1] + rect[3] > 200)
  // moved 100 m to the side: outside the view
  const aside = stateFor(camera, new Matrix4().makeTranslation(100, 0, 0), [-0.5, -0.5, -0.5], [0.5, 0.5, 0.5])
  assert.equal(boxCover(aside, 800, 400, rect), 0)
  // behind the eye
  const behind = stateFor(camera, new Matrix4().makeTranslation(0, 0, 20), [-0.5, -0.5, -0.5], [0.5, 0.5, 0.5])
  assert.equal(boxCover(behind, 800, 400, rect), 0)
  // a box round the eye: the whole target
  const round = stateFor(camera, new Matrix4(), [-20, -20, -20], [20, 20, 20])
  assert.equal(boxCover(round, 800, 400, rect), 1)
  // no target size: drawn whole unless outside
  assert.equal(boxCover(centre, undefined, undefined, rect), 1)
  assert.equal(boxCover(aside, undefined, undefined, rect), 0)
})
