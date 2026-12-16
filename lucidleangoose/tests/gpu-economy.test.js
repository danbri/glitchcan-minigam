import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BoxGeometry,
  Frustum,
  Sphere,
  InstancedMesh,
  InstancedBufferAttribute,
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
  const writes = []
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
    queue: {
      submit: noop,
      writeTexture: noop,
      writeBuffer(buffer, offset, data, from = 0, count = data.length) {
        writes.push({ size: buffer.size, offset, from, count })
      },
    },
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
    calls.length = writes.length = 0
    camera.updateMatrixWorld()
    view.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    view.economy = economy
    renderer.prepare(encoder, view)
    renderer.draw(pass, view)
    renderer.finish(pass, view)
    return calls
  }
  return { render, water, camera, scene, view, writes }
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

test('A street batch reuses only matching instance slots as the eye moves and tiles change', (t) => {
  const { render, water, camera, scene, writes } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 256)
  mesh.userData.cullInstances = true
  const partial = { base: 1, version: 0, floor: 0, log: [] }
  mesh.userData.partial = partial
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(256 * 4), 4)
  scene.add(mesh)
  const place = (i, z) => mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, z))
  for (let i = 0; i < mesh.count; i++) place(i, i < 128 ? -40 : 40)
  function batch() {
    const drawn = render(false).find(([, vertices]) => vertices === 36)
    assert.equal(drawn[2], 128)
    return writes.filter((w) => w.size === 256 * 80)
  }
  assert.equal(batch().length, 1)
  camera.position.x = 0.01
  assert.deepEqual(batch(), [])
  camera.rotation.y = Math.PI
  assert.deepEqual(batch(), [{ size: 256 * 80, offset: 0, from: 0, count: 128 * 20 }])
  place(135, 41)
  mesh.instanceMatrix.needsUpdate = true
  mesh.instanceColor.setW(135, 0.5)
  mesh.instanceColor.needsUpdate = true
  partial.log.push({ v: ++partial.version, start: 135, count: 1 })
  assert.deepEqual(batch(), [{ size: 256 * 80, offset: 7 * 80, from: 7 * 20, count: 20 }])
  mesh.instanceColor.setW(135, 0.25)
  mesh.instanceColor.needsUpdate = true
  assert.equal(batch()[0].count, 128 * 20)
  camera.rotation.y = 0
  assert.equal(batch()[0].count, 128 * 20)
  place(5, -43)
  mesh.instanceMatrix.needsUpdate = true
  partial.log = []
  partial.floor = ++partial.version
  assert.equal(batch()[0].count, 128 * 20)
})

test('A changed street detail distance takes effect with a fixed camera and a scaled batch', (t) => {
  const { render, water, scene } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 64)
  mesh.scale.setScalar(0.1)
  let distance = Infinity
  mesh.userData.maxDistance = () => distance
  scene.add(mesh)
  for (let i = 0; i < mesh.count; i++)
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, i < 30 ? -40 : -80))
  const visible = () => render(false).find(([, vertices]) => vertices === 36)?.[2]
  assert.equal(visible(), 64)
  distance = 6
  assert.equal(visible(), 30)
  distance = 10
  assert.equal(visible(), 64)
})

test('Packed street bounds agree with Three across camera turns, freed slots and scaled transforms', (t) => {
  const { render, water, camera, scene, view } = recording(t)
  water.visible = false
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 256)
  mesh.userData.cullInstances = true
  scene.add(mesh)
  mesh.geometry.computeBoundingSphere()
  const spheres = []
  for (let i = 0; i < mesh.count; i++) {
    const matrix = new Matrix4()
    if (i % 7 === 0) matrix.elements.fill(0)
    else matrix.makeScale(1, i % 4 + 1, 0.5).setPosition(i % 16 * 5 - 40, 0, Math.floor(i / 16) * 5 - 40)
    mesh.setMatrixAt(i, matrix)
    const sphere = new Sphere().copy(mesh.geometry.boundingSphere).applyMatrix4(matrix)
    sphere.radius = Math.fround(sphere.radius)
    spheres.push(sphere)
  }
  mesh.boundingSphere = new Sphere(undefined, 100)
  for (let i = 0; i < 16; i++) {
    camera.rotation.y = i * Math.PI / 8
    const n = render(false).find(([, vertices]) => vertices === 36)?.[2]
    const frustum = new Frustum().setFromProjectionMatrix(view.vp, WebGPUCoordinateSystem)
    const expected = spheres.filter((s) => s.radius > 0 && frustum.intersectsSphere(s)).length
    assert.equal(n, expected)
  }
})
