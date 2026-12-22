import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { grid, rebased, liveMatrix, liveCapacity } from '../src/engine/world-samples.js'
import { fixedLayer, closeView } from '../src/engine/fixed-layer.js'

test('each sample grid fits the byte bound in Planet.retained_ring including the ragged edge', () => {
  for (const w of [1, 511, 512, 513, 1111, 2160, 4096, 16384])
    for (const h of [4, 256, 512, 1024, 1555, 8192]) {
      const { count, stride, bytes } = grid(w, h)
      assert.equal(count, Math.ceil(w / stride) * Math.ceil(h / stride))
      assert.ok(count > 0 && count <= 524288)
      assert.equal(bytes, 16 * count + 128)
      assert.ok(3 * bytes <= 25166208)
    }
})
test('rebase in double before f32 conversion, including a rotated destination camera', () => {
  const origin = new Vector3(2575000, 1111700, -2575000)
  const a = new Matrix4().makeRotationY(0.6).setPosition(origin)
  const b = new Matrix4()
    .makeRotationY(-0.004)
    .setPosition(origin.clone().add(new Vector3(0.001, 0.017, -0.03)))
  const hit = new Vector3(0.154, -1.5, -0.55)
  const expected = hit.clone().applyMatrix4(a).applyMatrix4(b.clone().invert())
  const relative = (m) => new Matrix4().fromArray(new Float32Array(rebased(m, origin).elements))
  const actual = hit.clone().applyMatrix4(relative(a)).applyMatrix4(relative(b).invert())
  assert.ok(actual.distanceTo(expected) < 1e-6)
  assert.deepEqual(a.elements.slice(12, 15), origin.toArray())
})
test('static layer reuses both depth and colour, with camera, lighting and resize invalidation', (t) => {
  const orig = globalThis.GPUTextureUsage
  globalThis.GPUTextureUsage = { COPY_SRC: 1, COPY_DST: 2 }
  t.after(() => {
    if (orig) globalThis.GPUTextureUsage = orig
    else delete globalThis.GPUTextureUsage
  })
  let disposed = 0,
    draws = 0
  const cache = fixedLayer(
    {
      createTexture({ size: [width, height] }) {
        return {
          width,
          height,
          destroy() {
            disposed++
          },
        }
      },
    },
    'rgba16float',
  )
  const frame = { eye: [0, 1, 2], rt: [1, 0, 0], up: [0, 1, 0], fw: [0, 0, -1], f: 0.5 }
  const c = { width: 360, height: 240 },
    z = { ...c }
  const copies = []
  const cmd = {
    copyTextureToTexture(a, b) {
      copies.push([a.texture, b.texture])
    },
  }
  function draw(hour = 12) {
    cache.draw(cmd, frame, c, z, hour, () => draws++)
  }
  draw()
  draw()
  assert.equal(draws, 1)
  assert.equal(copies[2][1], c)
  assert.equal(copies[3][1], z)
  assert.equal(copies[1][1], copies[3][0])
  assert.equal(cache.stats.bytes, 360 * 240 * 12)
  frame.eye[0] = 0.002
  draw()
  draw(14)
  frame.f += 0.01
  draw(14)
  c.width = z.width = 720
  draw(14)
  assert.equal(draws, 5)
  assert.equal(disposed, 2)
  c.width = z.width = 4096
  c.height = z.height = 4096
  draw()
  draw()
  assert.equal(cache.stats.bytes, 0)
  assert.equal(draws, 7)
  cache.release()
  assert.equal(disposed, 4)
})

test('live hits restore a reflected or ordinary camera, with translation only for surfaces', () => {
  assert.equal(liveCapacity, 2 ** 21)
  for (const sign of [1, -1]) {
    const src = { eye: [2575000, sign * 18, 3], rt: [1, 0, 0], up: [0, sign, 0], fw: [0, 0, -1] }
    const a = 0.013,
      x = Math.cos(a),
      z = Math.sin(a)
    const to = { ...src, eye: [2575000.002, sign * 18.003, 3], rt: [x, 0, z], fw: [z, 0, -x] }
    assert.ok(closeView(src, to, 0.004))
    assert.ok(!closeView(src, to, 0.003))
    assert.ok(!closeView(src, { ...to, up: [0, -sign, 0] }, 0.01))
    const old = new Matrix4().fromArray(new Float32Array(liveMatrix(src)))
    const now = new Matrix4().fromArray(new Float32Array(liveMatrix(to, src.eye)))
    const hit = new Vector3(0.221, 0.3, -4).applyMatrix4(old)
    const axes = [to.rt, to.up, to.fw]
    const rel = hit.clone().sub(new Vector3(0.002, 0.003 * sign, 0))
    const expected = new Vector3(...axes.map((v) => rel.dot(new Vector3(...v))))
    assert.ok(hit.clone().applyMatrix4(now).distanceTo(expected) < 1e-6)
    const sky = new Vector3(...axes.map((v) => hit.dot(new Vector3(...v)))).normalize()
    assert.ok(hit.transformDirection(now).distanceTo(sky) < 1e-6)
  }
})
