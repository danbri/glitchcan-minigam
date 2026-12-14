import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LAYER_COLOR_FORMATS,
  createGPUPresentation,
  engineView,
  gpuFailure,
  layerColorFormat,
  openPresentation,
  rememberGPUFailure,
} from '../src/engine/xr-gpu-layer.js'

// Stubs for the WebXR/WebGPU Binding draft and a WebGPU device. Nothing here
// runs a GPU; the tests check the selection logic, the fallbacks and what the
// path asks of the binding and the device.
function fakeDevice() {
  const log = []
  let done = []
  const texture = (desc) => ({
    width: desc.size[0],
    height: desc.size[1],
    label: desc.label,
    destroyed: false,
    destroy() {
      this.destroyed = true
    },
    createView: (d) => ({ of: desc.label, d }),
  })
  const device = {
    log,
    createShaderModule: (d) => ({ code: d.code }),
    createBindGroupLayout: (d) => ({ d }),
    createPipelineLayout: (d) => ({ d }),
    createRenderPipeline: (d) => ({ name: d.vertex.entryPoint, d }),
    createSampler: () => ({}),
    createBuffer: (d) => ({ size: d.size, destroy() {} }),
    createBindGroup: (d) => ({ texture: d.entries[1].resource }),
    createTexture: (d) => {
      log.push(['texture', d.label, d.size[0], d.size[1], d.format])
      return texture(d)
    },
    createCommandEncoder: () => ({
      beginRenderPass: (d) => {
        log.push(['pass', d.colorAttachments[0].view, d.colorAttachments[0].loadOp])
        return {
          setViewport: (...a) => log.push(['viewport', ...a]),
          setPipeline: (p) => log.push(['pipeline', p.name]),
          setBindGroup() {},
          draw: (n) => log.push(['draw', n]),
          end() {},
        }
      },
      finish: () => ({}),
    }),
    queue: {
      writeBuffer: (buffer, offset, data) => log.push(['uniform', Array.from(data)]),
      submit: () => log.push(['submit']),
      copyExternalImageToTexture: () => log.push(['menu upload']),
      onSubmittedWorkDone: () => new Promise((resolve) => done.push(resolve)),
    },
    finishWork() {
      const pending = done
      done = []
      for (const resolve of pending) resolve()
    },
  }
  return device
}

function fakeBinding({ preferred = 'rgba8unorm', refuse = null } = {}) {
  const made = []
  class Binding {
    constructor(session, device) {
      if (refuse) throw Object.assign(Error(refuse), { name: 'InvalidStateError' })
      this.session = session
      this.device = device
      made.push(this)
    }
    getPreferredColorFormat() {
      return preferred
    }
    createProjectionLayer(init) {
      this.init = init
      return (this.layer = { fixedFoveation: 0, destroyed: false, destroy() { this.destroyed = true } })
    }
    getViewSubImage(layer, view) {
      assert.equal(layer, this.layer)
      const i = view.eye === 'left' ? 0 : 1
      return {
        viewport: { x: 0, y: 0, width: 1680, height: 1760 },
        colorTexture: { createView: (d) => ({ layerTexture: true, baseArrayLayer: d.baseArrayLayer }) },
        getViewDescriptor: () => ({ dimension: '2d', baseArrayLayer: i, arrayLayerCount: 1 }),
      }
    }
  }
  Binding.made = made
  return Binding
}

// A [0,1] projection as a WebGPU session gives it: z row = (gl + w) / 2.
const projection = new Float32Array([1, 0, 0, 0, 0, 1.1, 0, 0, 0.05, 0, -0.5, -1, 0, 0, -0.1, 0])
const view = (eye, yaw = 0) => ({
  eye,
  projectionMatrix: projection,
  transform: {
    position: { x: eye === 'left' ? -0.03 : 0.03, y: 1.6, z: 0 },
    orientation: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
  },
})

test('colour format: the preferred one if the draft lists it', () => {
  assert.deepEqual(LAYER_COLOR_FORMATS, ['rgba8unorm', 'bgra8unorm', 'rgba16float'])
  assert.equal(layerColorFormat({ getPreferredColorFormat: () => 'bgra8unorm' }), 'bgra8unorm')
  assert.equal(layerColorFormat({ getPreferredColorFormat: () => 'rgb10a2unorm' }, 'bgra8unorm'), 'bgra8unorm')
  assert.equal(layerColorFormat({}, 'depth24plus'), 'rgba8unorm')
})

test('engine views get the WebGL depth convention back', () => {
  const v = engineView(view('left'))
  assert.equal(v.eye, 'left')
  // z row: 2 * z01 - w.
  assert.equal(v.projectionMatrix[10], 2 * -0.5 - -1)
  assert.ok(Math.abs(v.projectionMatrix[14] - 2 * -0.1) < 1e-6)
  assert.equal(v.projectionMatrix[0], 1)
})

test('openPresentation: copy path by plan, by session features, and by a refusing binding', async () => {
  const copy = { copy: true }
  const createCopy = async () => copy
  const session = { enabledFeatures: ['local-floor'], updateRenderState() {} }
  let r = await openPresentation({ session, plan: { path: 'copy', why: 'off' }, createCopy })
  assert.equal(r.display, copy)
  assert.equal(r.path, 'copy')
  r = await openPresentation({ session, plan: { path: 'gpu', why: 'forced' }, createCopy, createGPU: () => assert.fail() })
  assert.equal(r.path, 'copy')
  assert.match(r.note, /did not enable the webgpu/)
  // enabledFeatures unknown: the binding decides; a refusal means a WebGL session.
  r = await openPresentation({
    session: { updateRenderState() {} },
    plan: { path: 'gpu', why: 'forced' },
    createCopy,
    createGPU: () => {
      throw Error('not WebGPU-compatible')
    },
  })
  assert.equal(r.path, 'copy')
  assert.match(r.note, /refused the session/)
})

test('openPresentation: a failure in a WebGPU session is thrown, marked, and remembered', async () => {
  const session = { enabledFeatures: ['webgpu'], updateRenderState() {} }
  await assert.rejects(
    openPresentation({
      session,
      plan: { path: 'gpu', why: 'forced' },
      createCopy: async () => assert.fail('XRWebGLLayer is not allowed in a WebGPU session'),
      createGPU: () => {
        throw Error('createProjectionLayer: NotSupportedError')
      },
    }),
    (e) => e.gpuSession === true && /WebGPU XR layer failed/.test(e.message),
  )
  const store = new Map()
  const storage = { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) ?? null }
  assert.equal(gpuFailure(storage), '')
  rememberGPUFailure('WebGPU XR layer failed: x', storage)
  assert.equal(gpuFailure(storage), 'WebGPU XR layer failed: x')
  assert.equal(gpuFailure(null), '')
  assert.equal(gpuFailure({ getItem: () => { throw Error('denied') } }), '')
})

test('GPU path: layer set up, eyes rendered off the frame, every frame composed with the warp', async () => {
  const device = fakeDevice()
  const Binding = fakeBinding({ preferred: 'bgra8unorm' })
  const states = []
  const session = { updateRenderState: (s) => states.push(s) }
  const display = createGPUPresentation(session, device, 'rgba8unorm', { Binding })
  const binding = Binding.made[0]
  assert.equal(binding.init.colorFormat, 'bgra8unorm')
  assert.equal(binding.init.scaleFactor, 1)
  assert.equal(states[0].layers[0], binding.layer, 'layers, never baseLayer')
  assert.equal(states[0].baseLayer, undefined)
  assert.equal(display.gpu, true)
  assert.equal(display.gl, null)
  display.setDeferred(true)

  const views = [view('left'), view('right')]
  // Nothing rendered yet: the frame is cleared, nothing is drawn.
  display.compose(views)
  assert.deepEqual(
    device.log.filter((e) => e[0] === 'draw'),
    [],
  )
  assert.equal(device.log.filter((e) => e[0] === 'pass').length, 2)
  assert.deepEqual(device.log.find((e) => e[0] === 'viewport'), ['viewport', 0, 0, 1680, 1760, 0, 1])

  const drawn = []
  const render = (scene, surface) => drawn.push({ scene, surface })
  assert.equal(display.present({}, views, render, views[0].transform), true)
  assert.equal(drawn.length, 2)
  // Same pixel cap as the copy path: 1100 px on the long side.
  assert.equal(drawn[0].surface.height, 1100)
  assert.equal(drawn[0].surface.width, 1050)
  // Engine convention and the 8% guard band of deferred stereo.
  assert.ok(Math.abs(drawn[0].scene.projectionMatrix[0] - 1 / 1.08) < 1e-6)
  assert.equal(drawn[0].scene.projectionMatrix[10], 0)
  assert.equal(display.pending, true)
  assert.equal(display.present({}, views, render), false, 'one pair in flight')

  device.log.length = 0
  display.compose(views)
  assert.equal(device.log.filter((e) => e[0] === 'draw').length, 0, 'not shown before the GPU is done')
  device.finishWork()
  await new Promise((r) => setTimeout(r))
  assert.equal(display.pending, false)
  device.log.length = 0
  // The head turned 0.1 rad since the pair was rendered.
  const turned = [view('left', 0.1), view('right', 0.1)]
  display.compose(turned)
  assert.deepEqual(device.log.filter((e) => e[0] === 'pipeline').map((e) => e[1]), ['eye', 'eye'])
  const u = device.log.find((e) => e[0] === 'uniform')[1]
  assert.equal(u[28], 1, 'warp on')
  assert.ok(Math.abs(u[16] - 1 / 1.08) < 1e-6, 'source lens from the widened frustum')
  assert.ok(Math.abs(u[21] - -Math.sin(0.05)) < 1e-6, 'relative rotation: the inverse of the head turn')
  assert.ok(device.log.some((e) => e[0] === 'pass' && e[1].layerTexture && e[1].baseArrayLayer === 1))
  assert.equal(display.stats.uploads, 1)
  display.compose(turned)
  assert.equal(display.stats.reprojects, 1)
  assert.match(display.status, /WebGPU layer \(XRGPUBinding, bgra8unorm\) · 1050×1100/)

  // A reset hides the old pair until a new one is done.
  display.reset(false)
  device.log.length = 0
  display.compose(turned, null, false)
  assert.equal(device.log.filter((e) => e[0] === 'draw').length, 0)

  // A blink: cleared, no image.
  display.present({}, views, render)
  device.finishWork()
  await new Promise((r) => setTimeout(r))
  device.log.length = 0
  display.compose(turned, null, true)
  assert.equal(device.log.filter((e) => e[0] === 'draw').length, 0)

  display.dispose()
  assert.equal(binding.layer.destroyed, true)
  assert.throws(() => display.present({}, views, render), /closed/)
})

test('GPU path: Screen mode renders one panel image and draws the panel in both eyes', async () => {
  const device = fakeDevice()
  const Binding = fakeBinding()
  const display = createGPUPresentation({ updateRenderState() {} }, device, 'rgba8unorm', {
    Binding,
    screenMode: true,
  })
  const views = [view('left'), view('right')]
  const drawn = []
  display.present({}, views, (scene, surface) => drawn.push(surface), views[0].transform)
  assert.equal(drawn.length, 1)
  assert.deepEqual([drawn[0].width, drawn[0].height], [1024, 576])
  device.finishWork()
  await new Promise((r) => setTimeout(r))
  device.log.length = 0
  display.compose(views)
  assert.deepEqual(device.log.filter((e) => e[0] === 'pipeline').map((e) => e[1]), ['panel', 'panel'])
  const u = device.log.find((e) => e[0] === 'uniform')[1]
  // The panel is 2.4 m ahead of the first head pose: centre minus eye.
  assert.ok(Math.abs(u[18] - -2.4) < 1e-6)
  display.setScreenMode(false)
  device.log.length = 0
  display.compose(views)
  assert.equal(device.log.filter((e) => e[0] === 'draw').length, 0, 'mode change drops the images')
})

test('GPU path: the binding refusing the device is an error for the caller', () => {
  const Binding = fakeBinding({ refuse: 'device not xrCompatible' })
  assert.throws(
    () => createGPUPresentation({ updateRenderState() {} }, fakeDevice(), 'rgba8unorm', { Binding }),
    /xrCompatible/,
  )
  assert.throws(
    () => createGPUPresentation({ updateRenderState() {} }, fakeDevice(), 'rgba8unorm', { Binding: undefined }),
    /no XRGPUBinding/,
  )
})
