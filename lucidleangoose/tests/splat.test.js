import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { createSplats, loadSplats, decodeSplat, decodeCompressedPly } from '../src/engine/splats.js'

const record = (z) => [1, 0, z, 0, 0, 0, 1, 2, 0.5, 1, 1, 0.2, 0.4, 1]

test('Magpie cloud reuses storage, sorts back to front per camera and retains bounds after invalid input', () => {
  const data = new Float32Array([...record(-5), ...record(-9), ...record(-5)])
  const mesh = createSplats({ data, count: 3 })
  const camera = new PerspectiveCamera()
  const renderer = { getCurrentViewport: (v) => v.set(0, 0, 320, 180) }
  const order = mesh.material.uniforms.sortedIds.value
  const ids = () => {
    camera.updateMatrixWorld()
    mesh.onBeforeRender(renderer, {}, camera)
    return Array.from(order.image.data.slice(0, 3))
  }
  assert.deepEqual(ids(), [1, 0, 2])
  const version = order.version
  camera.position.z = 3
  assert.deepEqual(ids(), [1, 0, 2])
  assert.equal(order.version, version)
  camera.rotation.y = Math.PI
  assert.deepEqual(ids(), [0, 2, 1])
  data[2] = -12
  mesh.setData(data)
  assert.deepEqual(ids(), [2, 1, 0])
  assert.equal(mesh.geometry.boundingBox.min.z, -18)
  data[2] = NaN
  assert.throws(() => mesh.setData(data), /Non-finite/)
  assert.equal(mesh.geometry.boundingBox.min.z, -18)
  assert.throws(() => mesh.setData(record(2)), /count/)
  assert.equal(mesh.material.depthWrite, false)
  assert.equal(mesh.material.depthTest, true)
  let disposed = false
  order.addEventListener('dispose', () => (disposed = true))
  mesh.material.dispose()
  assert.equal(disposed, true)
})

test('.splat converts little-endian centres, σ and byte wxyz quaternions to xyzw', () => {
  const bytes = new ArrayBuffer(32)
  new Float32Array(bytes).set([2, 8, 1, 0.25, 0.5, 1])
  new Uint8Array(bytes, 24).set([255, 0, 0, 255, 192, 64, 128, 224])
  assert.deepEqual(
    Array.from(decodeSplat(bytes)),
    [2, 8, 1, -0.5, 0, 0.75, 0.5, 0.25, 0.5, 1, 1, 0, 0, 1],
  )
  assert.throws(() => decodeSplat(bytes.slice(1)), /Incomplete/)
  assert.throws(() => decodeSplat(bytes, { stride: 0 }), /stride/)
})

function stamp() {
  const lines = ['ply', 'format binary_little_endian 1.0', 'comment Test file', 'element chunk 1']
  for (const key of ['x y z', 'scale_x scale_y scale_z', 'r g b']) {
    for (const side of ['min', 'max']) {
      for (const field of key.split(' ')) lines.push('property float ' + side + '_' + field)
    }
  }
  lines.push('element vertex 1')
  for (const key of ['position', 'rotation', 'scale', 'color']) lines.push('property uint packed_' + key)
  const header = new TextEncoder().encode(lines.join('\r\n') + '\r\nend_header\r\n')
  const bytes = new Uint8Array(header.length + 72 + 16)
  bytes.set(header)
  const v = new DataView(bytes.buffer, header.length)
  const chunk = [0, 1, 2, 3, 4, 5, 0, 0, 0, 0, 0, Math.log(2), 0, 0, 0, 1, 1, 1]
  chunk.forEach((value, i) => v.setFloat32(4 * i, value, true))
  v.setUint32(72, 0xffe007ff, true)
  v.setUint32(76, (3 << 30) | (512 << 20) | (512 << 10) | 512, true)
  v.setUint32(80, 0xffffffff, true)
  v.setUint32(84, 0x00ffffff, true)
  return bytes.buffer
}

test('SuperSplat PLY handles an unaligned header and keeps authored coordinates and colour', () => {
  const data = decodeCompressedPly(stamp())
  assert.deepEqual(Array.from(data.slice(0, 3)), [3, 1, 5])
  assert.ok(data[6] > 0.999)
  assert.deepEqual(Array.from(data.slice(7)), [1, 1, 2, 0, 1, 1, 1])
  assert.equal(decodeCompressedPly(stamp(), { maxAspect: 1.5 })[9], 1.5)
  assert.throws(() => decodeCompressedPly(stamp().slice(0, -1)), /Truncated/)
  assert.throws(() => decodeCompressedPly(new ArrayBuffer(16)), /SuperSplat/)
})

test('JSON loader accepts inline data and an explicit format', async () => {
  const url = 'data:application/json,' + encodeURIComponent(JSON.stringify({ data: record(0) }))
  const mesh = await loadSplats(url, { format: 'json', opacity: 0.4 })
  assert.equal(mesh.splatCount, 1)
  assert.equal(mesh.material.opacity, 0.4)
  assert.throws(() => createSplats([1, 2, 3]), /14/)
  assert.throws(() => createSplats(record(null)), /numeric/)
})
