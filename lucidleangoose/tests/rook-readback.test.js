import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stereoReadback } from '../src/engine/rook-readback.js'

function setup(t) {
  const released = [],
    copies = [],
    presented = [],
    waiters = []
  for (const [key, value] of Object.entries({
    GPUTextureUsage: { RENDER_ATTACHMENT: 1, COPY_SRC: 2 },
    GPUBufferUsage: { COPY_DST: 1, MAP_READ: 2 },
    GPUMapMode: { READ: 1 },
  })) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    })
  }
  const device = {
    createTexture() {
      return {
        destroy() {
          released.push(this)
        },
      }
    },
    createBuffer({ size }) {
      return {
        size,
        mapAsync() {
          return new Promise((resolve, reject) => waiters.push({ resolve, reject }))
        },
        unmap() {},
        getMappedRange() {
          return new ArrayBuffer(size)
        },
        destroy() {
          released.push(this)
        },
      }
    },
    createCommandEncoder() {
      return {
        copyTextureToBuffer(source, { buffer, bytesPerRow }, [width, height]) {
          assert.equal(buffer.size, bytesPerRow * height)
          assert.equal(bytesPerRow % 256, 0)
          assert.equal(bytesPerRow, width * 4)
          assert.ok(width <= 704 && height <= 704)
          copies.push([width, height])
        },
        finish() {
          return {}
        },
      }
    },
    queue: { submit() {} },
  }
  const capture = stereoReadback(device, 'rgba8unorm')
  const views = [{ eye: 'left' }, { eye: 'right' }]
  const frame = (width = 2064, height = 2208) =>
    capture.render(
      views,
      views.map(() => ({ width, height })),
      (view, target) => assert.equal(view.eye, target.eye),
      ({ eye }, viewport, bytes) => presented.push({ eye, viewport, bytes: bytes.length }),
    )
  return { capture, frame, waiters, released, presented, copies }
}
const flush = () => new Promise((resolve) => setImmediate(resolve))

test('XR transfers at most one stereo pair in flight and waits for both eyes', async (t) => {
  const { capture, frame, waiters, released, presented, copies } = setup(t)
  frame()
  assert.equal(capture.pending, true)
  assert.equal(copies.length, 2)
  waiters[1].resolve()
  await flush()
  frame()
  assert.equal(copies.length, 2)
  assert.deepEqual(presented, [])
  waiters[0].resolve()
  await flush()
  assert.equal(capture.pending, false)
  frame(1440, 1700)
  assert.deepEqual(
    presented.map((p) => p.eye),
    ['left', 'right'],
  )
  assert.equal(presented[0].viewport.width, 1440)
  assert.equal(copies.length, 4)
  assert.equal(released.length, 4)
  capture.dispose()
  waiters[2].reject(Error('session ended'))
  waiters[3].resolve()
  await flush()
  assert.equal(released.length, 8)
  frame()
  assert.equal(copies.length, 4)
})
test('XR discards a stale pose after a recenter and propagates live map failures', async (t) => {
  const { capture, frame, waiters, released, presented } = setup(t)
  frame()
  capture.reset()
  for (const p of waiters) p.resolve()
  await flush()
  frame()
  assert.equal(released.length, 4)
  assert.deepEqual(presented, [])
  waiters[2].reject(Error('GPU map rejected'))
  waiters[3].resolve()
  await flush()
  assert.throws(frame, /GPU map rejected/)
  capture.dispose()
})
