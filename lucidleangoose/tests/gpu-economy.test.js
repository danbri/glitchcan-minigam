import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BoxGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Matrix4,
  PerspectiveCamera,
  Scene,
  WebGPUCoordinateSystem,
} from 'three'
import { createWorldGPU } from '../src/engine/gpu-world.js'

// Record encoded WebGPU work without requiring an adapter in the test process.
function recording(t) {
  for (const name of ['GPUBufferUsage', 'GPUShaderStage', 'GPUTextureUsage']) {
    if (name in globalThis) continue
    globalThis[name] = {}
    t.after(() => {
      delete globalThis[name]
    })
  }
  const calls = []
  const noop = () => {}
  const pass = {
    setPipeline(p) {
      this.label = p.label
    },
    setVertexBuffer: noop,
    setIndexBuffer: noop,
    setBindGroup: noop,
    end: noop,
    draw(...args) {
      calls.push([this.label, ...args])
    },
    drawIndexed(...args) {
      this.draw(...args)
    },
    dispatchWorkgroups(...args) {
      calls.push(['bake', ...args])
    },
  }
  const encoder = {
    beginComputePass: () => ({ ...pass }),
    beginRenderPass() {
      calls.push(['mirror'])
      return pass
    },
    finish: noop,
  }
  const pipeline = ({ label }) => ({ label, getBindGroupLayout: noop })
  const device = {
    limits: { maxStorageBufferBindingSize: 1 << 26 },
    queue: { submit: noop, writeBuffer: noop, writeTexture: noop },
    createCommandEncoder: () => encoder,
    createRenderPipeline: pipeline,
    createComputePipeline: pipeline,
    createTexture: ({ size: [width, height] }) => ({
      width,
      height,
      createView: () => ({}),
      destroy: noop,
    }),
    createBuffer: ({ size }) => ({ size, destroy: noop }),
    createSampler: noop,
    createBindGroup: noop,
    createBindGroupLayout: noop,
    createPipelineLayout: noop,
    createShaderModule: noop,
  }
  const renderer = createWorldGPU({ device, format: 'bgra8unorm' }, 'depth24plus')
  t.after(() => renderer.dispose())
  const scene = new Scene(),
    camera = new PerspectiveCamera(60, 1, 0.1, 100)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.updateProjectionMatrix()
  const water = { visible: true }
  const world = { scene, objects: new Map([['water', water]]) }
  const view = {
    world,
    scene,
    camera,
    eye: camera.position,
    width: 720,
    height: 720,
    vp: new Matrix4(),
    preset: { surface: 0, sun: [1, 1, 1], river: true },
  }
  function render(economy) {
    calls.length = 0
    camera.updateMatrixWorld()
    view.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    view.economy = economy
    renderer.prepare(encoder, view)
    renderer.draw(pass, view)
    renderer.finish(pass, view)
    return calls
  }
  return { render, water, camera, scene, view }
}
test('Economy retains sky and water, drops the mirror and restores it on a quality change', (t) => {
  const { render, water, view } = recording(t)
  assert.ok(render(false).some(([label]) => label === 'mirror'))
  assert.deepEqual(render(true), [
    ['bake', 48, 48, 6],
    ['sky', 3],
    ['water', 6],
  ])
  assert.equal(view.reflection, null)
  water.visible = false
  assert.deepEqual(render(true), [['sky', 3]])
  water.visible = true
  assert.ok(render(false).some(([label]) => label === 'mirror'))
})
test('Economy culls individual instances in local space and restores the whole batch', (t) => {
  const { render, water, camera, scene } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 256)
  mesh.scale.setScalar(0.1)
  scene.add(mesh)
  for (let i = 0; i < mesh.count; i++)
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, i < 51 ? -40 : 40))
  const visible = (mode) => render(mode).find(([, vertices]) => vertices === 36)?.[2]
  assert.equal(visible(true), 51)
  camera.rotation.y = Math.PI
  assert.equal(visible(true), 205)
  mesh.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, 40))
  mesh.instanceMatrix.needsUpdate = true
  assert.equal(visible(true), 206)
  assert.equal(visible(false), 256)
  mesh.frustumCulled = false
  assert.equal(visible(true), 256)
})
