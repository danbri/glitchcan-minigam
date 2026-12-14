import test from 'node:test'
import assert from 'node:assert/strict'
import { createPresentation } from '../src/engine/rook-present.js'

function headset(t) {
  const calls = []
  const only = (name) => calls.filter((c) => c[0] === name).map((c) => c.slice(1))
  const gl = new Proxy(
    {
      getContextAttributes: () => ({ xrCompatible: false }),
      getProgramParameter: () => true,
      createTexture: () => ({}),
      getError: () => gl.NO_ERROR,
      isContextLost: () => false,
    },
    {
      get(target, key) {
        if (key in target) return target[key]
        if (/^[A-Z_0-9]+$/.test(key)) return key
        return (...args) => {
          calls.push([key, ...args])
        }
      },
    },
  )
  const layer = class {
    framebuffer = {}
    getViewport(view) {
      return view.viewport
    }
  }
  const session = {
    updateRenderState({ baseLayer }) {
      this.baseLayer = baseLayer
    },
  }
  const document = {
    createElement(tag) {
      assert.equal(tag, 'canvas')
      return {
        getContext(kind) {
          if (kind === 'webgl') return gl
          assert.equal(kind, 'webgpu')
          return {
            configure: (opts) => calls.push(['configure', opts]),
            unconfigure: () => calls.push(['unconfigure', this]),
            getCurrentTexture: () => ({ canvas: this }),
          }
        },
      }
    },
  }
  const globals = {
    document,
    XRWebGLLayer: layer,
    GPUTextureUsage: { RENDER_ATTACHMENT: 16, COPY_SRC: 1 },
  }
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous)
      else delete globalThis[key]
    })
  }
  return { gl, session, only }
}

const view = (eye, x = 0, width = 1500, height = 2000) => ({ eye, viewport: { x, y: 4, width, height } })
test('XR presents a fresh canvas texture for each eye in its assigned viewport', async (t) => {
  const { session, only, gl } = headset(t)
  const device = {}
  const display = await createPresentation(session, device, 'bgra8unorm')
  const frame = {}
  const left = view('left'),
    right = view('right', 1500)
  const a = display.begin(frame, left)
  assert.deepEqual([a.width, a.height], [825, 1100])
  display.end(frame, left)
  const b = display.begin(frame, right)
  display.end(frame, right)
  assert.notEqual(a.texture.canvas, b.texture.canvas)
  assert.deepEqual(only('viewport'), [
    [0, 4, 1500, 2000],
    [1500, 4, 1500, 2000],
  ])
  for (const [i, eye] of [a, b].entries()) {
    assert.equal(only('texSubImage2D')[i].at(-1), eye.texture.canvas)
    assert.equal(only('bindFramebuffer')[i][1], session.baseLayer.framebuffer)
    assert.deepEqual(only('drawArrays')[i], [gl.TRIANGLES, 0, 3])
    assert.deepEqual(only('configure')[i][0], {
      device,
      format: 'bgra8unorm',
      usage: 17,
      alphaMode: 'opaque',
    })
  }
  assert.deepEqual(
    only('pixelStorei').find(([param]) => param === gl.UNPACK_FLIP_Y_WEBGL),
    [gl.UNPACK_FLIP_Y_WEBGL, false],
  )
  assert.match(only('shaderSource')[0][1], /\.5-\.5\*position\.y/)
  assert.equal(only('readPixels').length, 0)
  const next = {}
  const c = display.begin(next, left)
  display.end(next, left)
  assert.notEqual(c.texture, a.texture)
  assert.equal(c.texture.canvas, a.texture.canvas)
  assert.equal(only('texImage2D').length, 2)
  assert.equal(only('configure').length, 2)
  display.dispose()
  display.dispose()
  assert.equal(only('unconfigure').length, 2)
  assert.equal(only('deleteTexture').length, 2)
  assert.equal(only('deleteProgram').length, 1)
  assert.throws(() => display.begin(next, left), /closed/)
})

test('XR resizes within budget and refuses mismatched views', async (t) => {
  const { session, only } = headset(t)
  const display = await createPresentation(session, {}, 'rgba8unorm')
  const frame = {},
    small = view('left', 0, 1000, 800)
  assert.throws(() => display.begin(frame, view('left', 0, 0)), /viewport/)
  const a = display.begin(frame, small)
  assert.deepEqual([a.width, a.height], [750, 600])
  assert.throws(() => display.begin(frame, small), /Finish/)
  assert.throws(() => display.end({}, small), /Unpaired/)
  assert.throws(() => display.end(frame, view('right')), /Unpaired/)
  display.end(frame, small)
  const large = view('left', 0, 2200, 1600)
  const b = display.begin(frame, large)
  assert.deepEqual([b.width, b.height], [1100, 800])
  assert.equal(b.texture.canvas, a.texture.canvas)
  display.end(frame, large)
  assert.equal(only('configure').length, 2)
  display.dispose()
})

test('Deferred stereo reuses the latest completed eyes and reserves an optical guard band', async (t) => {
  const { session, only } = headset(t)
  const fences = []
  const device = { queue: { onSubmittedWorkDone: () => new Promise((resolve) => fences.push(resolve)) } }
  const display = await createPresentation(session, device, 'bgra8unorm')
  t.after(() => display.dispose())
  const views = [view('left'), view('right', 1500)]
  for (const [index, eye] of views.entries()) {
    eye.transform = { orientation: { x: 0, y: 0, z: 0, w: 1 } }
    eye.projectionMatrix = new Float32Array([
      1.1,
      0,
      0,
      0,
      0,
      1.2,
      0,
      0,
      index ? 0.02 : -0.02,
      0.014,
      -1.002,
      -1,
      0,
      0,
      -0.2,
      0,
    ])
  }
  const draw = (source, target) => {
    const real = views.find((v) => v.eye === source.eye)
    assert.notEqual(source.projectionMatrix, real.projectionMatrix)
    for (const i of [0, 5, 8, 9])
      assert.ok(Math.abs(source.projectionMatrix[i] * 1.08 - real.projectionMatrix[i]) < 1e-6)
    assert.deepEqual([target.width, target.height], [660, 880])
  }
  display.setScale(0.25)
  display.setDeferred(true)
  assert.ok(display.present({}, views, draw))
  assert.equal(display.present({}, views, draw), false)
  assert.equal(fences.length, 1)
  assert.equal(only('texSubImage2D').length, 0)
  fences.shift()()
  await Promise.resolve()
  assert.equal(display.pending, false)
  display.reproject(views)
  assert.equal(only('texSubImage2D').length, 2)
  assert.ok(display.present({}, views, draw))
  display.reproject(views)
  assert.equal(display.stats.reprojects, 2)
  assert.equal(only('texSubImage2D').length, 2)
  assert.equal(only('drawArrays').length, 6)
  display.reset()
  fences.shift()()
  await Promise.resolve()
  display.reproject(views)
  assert.equal(only('texSubImage2D').length, 2)
  assert.equal(only('drawArrays').length, 6)
})
