// Reversed-Z depth: the projection, depth resolution from street level to
// 40 km, mesh and SDF depth agreement, and a source scan that every WebGPU
// pass uses the one convention. Design: docs/floating-origin-20261214.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { Matrix4, PerspectiveCamera, Vector3, Vector4, WebGPUCoordinateSystem } from 'three'
import {
  DEPTH_CLEAR,
  DEPTH_FORMAT,
  FAR_Z,
  NEAR_Z,
  depthAt,
  depthCompare,
  reverseDepth,
} from '../src/engine/depth.js'
import { floatingOrigin, rebaseMatrix, relativeViewProjection } from '../src/engine/floating-origin.js'

const f = Math.fround
const f32 = (m) => m.elements.map(f)
function mul(m, v) {
  const out = [0, 0, 0, 0]
  for (let r = 0; r < 4; r++) {
    let s = 0
    for (let k = 0; k < 4; k++) s = f(s + f(m[k * 4 + r] * v[k]))
    out[r] = s
  }
  return out
}

test('convention: depth32float, clear to the far plane, compares flipped', () => {
  assert.equal(DEPTH_FORMAT, 'depth32float')
  assert.equal(DEPTH_CLEAR, 0)
  assert.equal(NEAR_Z, 1)
  assert.equal(FAR_Z, 0)
  assert.equal(depthCompare('less'), 'greater')
  assert.equal(depthCompare('less-equal'), 'greater-equal')
  assert.equal(depthCompare('always'), 'always')
})

test('reverseDepth matches three.js reversed perspective, keeps x, y and w', () => {
  const camera = new PerspectiveCamera(50, 1.5, 0.05, 9000)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.updateProjectionMatrix()
  const ours = reverseDepth(camera.projectionMatrix.clone()).elements
  const top = 0.05 * Math.tan((25 * Math.PI) / 180)
  const theirs = new Matrix4().makePerspective(-top * 1.5, top * 1.5, top, -top, 0.05, 9000, WebGPUCoordinateSystem, true)
  for (let i = 0; i < 16; i++) assert.ok(Math.abs(ours[i] - theirs.elements[i]) < 1e-12, `${i}`)
  for (const i of [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15])
    assert.equal(ours[i], camera.projectionMatrix.elements[i])
  // Near -> 1, far -> 0, and depthAt agrees with the matrix.
  for (const d of [0.05, 1, 1000, 9000]) {
    const c = new Vector4(0, 0, -d, 1).applyMatrix4(new Matrix4().fromArray(ours))
    assert.ok(Math.abs(c.z / c.w - depthAt(d, 0.05, 9000)) < 1e-12)
  }
  assert.ok(Math.abs(depthAt(0.05, 0.05, 9000) - 1) < 1e-12)
  assert.ok(Math.abs(depthAt(9000, 0.05, 9000)) < 1e-12)
  // An asymmetric (XR-style) projection: the reversed depth is 1 - standard depth.
  const xr = new Matrix4().makePerspective(-0.05, 0.03, 0.04, -0.035, 0.045, 1300, WebGPUCoordinateSystem)
  const rx = reverseDepth(xr.clone())
  const p = new Vector4(0.4, -0.2, -37, 1)
  const a = p.clone().applyMatrix4(xr),
    b = p.clone().applyMatrix4(rx)
  assert.ok(Math.abs(b.z / b.w - (1 - a.z / a.w)) < 1e-12)
})

// Distance step that one step of stored depth spans at distance d:
// (depth quantum at that depth) / |d depth / d distance|.
function ulp32(x) {
  const buf = new Float32Array([x])
  const bits = new Uint32Array(buf.buffer)
  bits[0]++
  return buf[0] - Math.fround(x)
}

test('depth resolution from street level to 40 km (near 0.05 m, far 40 km)', () => {
  const near = 0.05,
    far = 40000
  const slope = (d) => (near * far) / ((far - near) * d * d)
  const rows = []
  for (const d of [1, 10, 100, 1000, 10000, 39000]) {
    const reversed = ulp32(depthAt(d, near, far, true)) / slope(d)
    const standard = 1 / (2 ** 24 - 1) / slope(d)
    rows.push(`${d} m: reversed float32 ${reversed.toPrecision(2)} m, standard 24-bit ${standard.toPrecision(2)} m`)
    // Reversed float keeps about 1e-7 relative resolution at every distance.
    assert.ok(reversed < d * 1.5e-7, `reversed at ${d} m: ${reversed}`)
  }
  // The old convention could not separate surfaces 1 m apart at 1 km.
  assert.ok(1 / (2 ** 24 - 1) / slope(1000) > 1)
  console.log('# ' + rows.join('\n# '))
})

// The standard SDF pass (field-shader.js) projects its hit with
// localVP = vp * actorMatrix formed in doubles; a mesh at the same point goes
// through the floating-origin path in gpu-mesh.js. Both write clip.z/clip.w.
for (const km of [0, 40, 500]) {
  test(`mesh and SDF depth agree at ${km} km`, () => {
    const x = km * 1000
    const camera = new PerspectiveCamera(60, 1.6, 0.022, 9000)
    camera.coordinateSystem = WebGPUCoordinateSystem
    camera.position.set(x - 6, 1.7, 4)
    camera.lookAt(x, 1.2, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const vp = new Matrix4().multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse)
    const actor = new Matrix4().makeRotationY(0.4).setPosition(x, 0.5, 0)
    const origin = floatingOrigin()
    origin.update(camera.position)
    const local = [0.31, 0.72, -0.18, 1]
    const sdf = mul(f32(new Matrix4().multiplyMatrices(vp, actor)), local)
    const mesh = mul(f32(relativeViewProjection(vp, origin.origin)), mul(f32(rebaseMatrix(actor, origin.origin)), local))
    const exact = new Vector4(...local).applyMatrix4(actor).applyMatrix4(vp)
    const z = exact.z / exact.w
    // Resolution of float32 depth at this value, then the two paths within a few steps of it.
    // As a distance error: depth ~ near / distance, so dD = D * |dz| / z.
    const D = exact.w
    const error = (c) => (D * Math.abs(c[2] / c[3] - z)) / z
    assert.ok(error(sdf) < 1e-4, `sdf depth off by ${error(sdf)} m`)
    assert.ok(error(mesh) < 1e-4, `mesh depth off by ${error(mesh)} m`)
    // A surface 1 mm behind is resolved by both paths in the right order.
    const behind = new Vector4(...local).applyMatrix4(actor).add(new Vector4(...new Vector3().subVectors(new Vector3(x, 1.2, 0), camera.position).normalize().multiplyScalar(0.001).toArray(), 0)).applyMatrix4(vp)
    assert.ok(behind.z / behind.w < z)
    assert.ok(f(behind.z / behind.w) < f(sdf[2] / sdf[3]))
  })
}

test('ray setup: NDC z = NEAR_Z unprojects to the near plane (gpu-lucid, wgsl.js, portable fields)', () => {
  const camera = new PerspectiveCamera(70, 1.3, 0.08, 1200)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.position.set(3, 2, 9)
  camera.lookAt(0, 0, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const vp = new Matrix4().multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse)
  const inv = vp.clone().invert()
  const unproject = (z) => {
    const v = new Vector4(0, 0, z, 1).applyMatrix4(inv)
    return new Vector3(v.x / v.w, v.y / v.w, v.z / v.w)
  }
  assert.ok(Math.abs(unproject(NEAR_Z).distanceTo(camera.position) - 0.08) < 1e-9)
  assert.ok(Math.abs(unproject(FAR_Z).distanceTo(camera.position) - 1200) < 1e-6)
})

// Every WebGPU pipeline of the engine, the worlds and the Drift port (src/expedition, since
// docs/drift-convergence-20261214.md) shares one convention.
test('source scan: no pass is left on standard Z', () => {
  const files = ['src/engine', 'src/worlds', 'src/expedition'].flatMap((dir) =>
    readdirSync(new URL('../' + dir, import.meta.url))
      .filter((name) => name.endsWith('.js'))
      .map((name) => dir + '/' + name),
  )
  files.push('src/expedition.js')
  const bad = []
  for (const file of files) {
    const text = readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    if (/depthCompare:\s*["'](less|less-equal|greater|greater-equal)["']/.test(text)) bad.push(file + ': literal depthCompare')
    if (/depthClearValue:\s*1\b/.test(text)) bad.push(file + ': depthClearValue 1')
    if (/["']depth24plus["']/.test(text)) bad.push(file + ': depth24plus')
    // A full-screen sky triangle at a literal z of 1 is the near plane now.
    if (/vec4f\(\s*(xy|uv\*2\.-1\.)\s*,\s*1\.?\s*,/.test(text)) bad.push(file + ': sky at z = 1')
  }
  assert.deepEqual(bad, [])
})
