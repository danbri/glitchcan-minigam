// Floating origin: recentre logic, rebasing in doubles, and float32 precision
// at 40 km and 500 km from the world origin. The GPU path is emulated with
// Math.fround after every multiply and add (no fused multiply-add).
// Design: docs/floating-origin-20261214.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import {
  floatingOrigin,
  originOf,
  rebaseMatrix,
  relativeViewProjection,
} from '../src/engine/floating-origin.js'
import { reverseDepth } from '../src/engine/depth.js'

const f = Math.fround
const f32 = (m) => (m.elements ?? m).map(f)
// Column-major mat4 * vec4 in float32, as a shader does it.
function mul(m, v) {
  const out = [0, 0, 0, 0]
  for (let r = 0; r < 4; r++) {
    let s = 0
    for (let k = 0; k < 4; k++) s = f(s + f(m[k * 4 + r] * v[k]))
    out[r] = s
  }
  return out
}
const W = 1000,
  H = 625 // viewport in pixels
const pixel = (c) => [((c[0] / c[3]) * 0.5 + 0.5) * W, ((c[1] / c[3]) * 0.5 + 0.5) * H]

// A street-level view of a tile `distance` metres from the world origin (1
// unit = 1 m). The tile matrix carries the large translation in doubles, as
// three.js keeps it; vertices are small and local; the eye is 1.7 m up and
// about 12 m away. 200 eye positions 13.7 mm apart (a slow walk) times 10
// vertices. Returns the largest screen error of each path against doubles.
function measure(distance) {
  const tile = new Matrix4().makeTranslation(distance, 0, -distance * 0.3)
  const origin = floatingOrigin()
  const camera = new PerspectiveCamera(60, W / H, 0.05, 40000)
  camera.coordinateSystem = WebGPUCoordinateSystem
  let absolute = 0,
    floating = 0
  for (let i = 0; i < 200; i++) {
    camera.position.set(distance - 8.5 + i * 0.0137, 1.7, -distance * 0.3 + 9)
    camera.lookAt(distance + 3, 1.5, -distance * 0.3)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    origin.update(camera.position)
    const vp = new Matrix4().multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse)
    const exact = new Matrix4().multiplyMatrices(vp, tile).elements
    const oldVP = f32(vp),
      oldModel = f32(tile)
    const newVP = f32(relativeViewProjection(vp, origin.origin)),
      newModel = f32(rebaseMatrix(tile, origin.origin))
    for (let j = 0; j < 10; j++) {
      const p = [j * 0.7 - 3, (j % 3) * 1.1, -(j % 4) * 0.9, 1]
      const ref = pixel([0, 1, 2, 3].map((r) => exact[r] * p[0] + exact[4 + r] * p[1] + exact[8 + r] * p[2] + exact[12 + r]))
      const a = pixel(mul(oldVP, mul(oldModel, p)))
      const b = pixel(mul(newVP, mul(newModel, p)))
      absolute = Math.max(absolute, Math.hypot(a[0] - ref[0], a[1] - ref[1]))
      floating = Math.max(floating, Math.hypot(b[0] - ref[0], b[1] - ref[1]))
    }
  }
  return { absolute, floating, recentres: origin.recentres }
}

for (const km of [40, 500]) {
  test(`float32 vertices at ${km} km: under 0.01 px with the floating origin`, () => {
    const { absolute, floating, recentres } = measure(km * 1000)
    console.log(`# ${km} km: absolute path ${absolute.toFixed(4)} px, floating origin ${floating.toFixed(5)} px`)
    assert.equal(recentres, 1)
    assert.ok(floating < 0.01, `floating origin error ${floating} px`)
    // What the floating origin removes: the old path jitters by pixels at
    // 500 km (measured 3.8 px; 0.28 px at 40 km) as the eye walks.
    if (km === 500) assert.ok(absolute > 1, `absolute error ${absolute} px`)
  })
}

test('recentre: only past the threshold, snapped to the cell grid, no oscillation', () => {
  const o = floatingOrigin({ threshold: 1000, cell: 500 })
  const eye = new Vector3(999, 50, 0)
  assert.equal(o.update(eye), false)
  assert.deepEqual(o.origin.toArray(), [0, 0, 0])
  eye.set(1001, 50, 10)
  assert.equal(o.update(eye), true)
  assert.deepEqual(o.origin.toArray(), [1000, 0, 0])
  // Vertical stays 0 unless asked; height alone never recentres.
  eye.set(1001, 90000, 10)
  assert.equal(o.update(eye), false)
  // Back and forth across the old threshold: no new recentre.
  for (const x of [999, 1001, 1200, 800, 1700]) assert.equal(o.update(eye.set(x, 2, 0)), false)
  assert.equal(o.recentres, 1)
  // A jump of 40 km lands one cell grid point from the eye.
  assert.equal(o.update(eye.set(40_123, 2, -7_310)), true)
  assert.deepEqual(o.origin.toArray(), [40_000, 0, -7_500])
  assert.ok(o.offset(eye) < o.threshold)
  const v = floatingOrigin({ threshold: 100, cell: 50, vertical: true })
  assert.equal(v.update(new Vector3(0, 130, 0)), true)
  assert.deepEqual(v.origin.toArray(), [0, 150, 0])
  assert.throws(() => floatingOrigin({ threshold: 10, cell: 20 }), RangeError)
})

test('rebasing in doubles: relativeVP * rebase(M) equals vp * M', () => {
  const camera = new PerspectiveCamera(60, 1.6, 0.05, 40000)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.position.set(499_990, 1.7, -150_000)
  camera.lookAt(500_000, 1.5, -150_000)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const s = {
    tile: new Matrix4().makeTranslation(500_000, 0, -150_000),
    vp: new Matrix4().multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse),
  }
  const origin = floatingOrigin()
  origin.update(camera.position)
  const a = new Matrix4().multiplyMatrices(s.vp, s.tile).elements
  const b = new Matrix4()
    .multiplyMatrices(relativeViewProjection(s.vp, origin.origin), rebaseMatrix(s.tile, origin.origin))
    .elements
  for (let i = 0; i < 16; i++) assert.ok(Math.abs(a[i] - b[i]) <= 1e-9 * Math.max(1, Math.abs(a[i])), `${i}`)
  // In place (out === input) gives the same result.
  const m = s.tile.clone()
  rebaseMatrix(m, origin.origin, m)
  assert.deepEqual(m.elements, rebaseMatrix(s.tile, origin.origin).elements)
  // Origin zero changes nothing: scenes near the origin render as before.
  const zero = new Vector3()
  assert.deepEqual(relativeViewProjection(s.vp, zero).elements, s.vp.elements)
  assert.deepEqual(rebaseMatrix(s.tile, zero).elements, s.tile.elements)
})

test('one origin per world, from world.originOptions', () => {
  const world = { originOptions: { threshold: 4000, cell: 1000 } }
  const a = originOf(world)
  assert.equal(a, originOf(world))
  assert.equal(a.threshold, 4000)
  assert.equal(originOf({}).threshold, 1024)
})
