import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, Scene } from 'three'
import { createLucid } from '../src/engine/lucid.js'
import { createLucidGPU } from '../src/engine/gpu-lucid.js'

const ref = (id) => ({ type: 'ref', id })
const pipe = {
  title: 'Perforated pipe',
  params: {
    width: { type: 'scalar', value: 0.8, min: 0.2, max: 2 },
    dimensions: { type: 'position3', value: [0.2, 0.35, 0.8] },
  },
  defs: {
    Sleeve: {
      type: 'smoothSubtract',
      children: [ref('Outer'), { type: 'mirror', child: ref('Bore') }],
    },
    Outer: { type: 'sphere', params: { r: { var: 'width' } } },
    Bore: { type: 'cylinder', params: { r: 0.15, h: 1.5 } },
    Stand: { type: 'box', params: { size: { var: 'dimensions' } } },
    Draft: { type: 'sphere' },
  },
  root: { type: 'smoothUnion', children: [ref('Sleeve'), ref('Stand')] },
}
const body = (mesh) => mesh.lucidField.glsl.split('vec4 lucidMap(vec3 p){')[1]

test('Lucid definition visibility recompiles only reachable geometry and preserves authored data', (t) => {
  const doc = structuredClone(pipe)
  const mesh = createLucid(doc)
  t.after(() => mesh.dispose())
  const layers = mesh.definitionLayers
  const shader = mesh.material.fragmentShader
  const uniforms = mesh.material.uniforms
  assert.deepEqual(
    layers.layerTree.map((n) => n.name),
    ['Sleeve', 'Stand'],
  )
  assert.equal(layers.layerTree[0].children[1].cutterOnly, true)
  assert.match(body(mesh), /lcSmoothSubtract/)
  assert.match(body(mesh), /lcCylinder/)
  assert.equal(uniforms.lcU0.value, 0.8)
  const version = mesh.material.version
  layers.setLayerVisible('/Sleeve/Bore', false)
  assert.equal(mesh.editRevision, 1)
  assert.ok(mesh.material.version > version)
  assert.doesNotMatch(body(mesh), /lcSmoothSubtract|lcCylinder/)
  assert.match(body(mesh), /lcSphere/)
  layers.setLayerVisibility(
    new Map([
      ['/Sleeve/Bore', true],
      ['/Sleeve/Outer', false],
    ]),
  )
  assert.equal(mesh.editRevision, 2)
  assert.doesNotMatch(body(mesh), /lcSmoothSubtract|lcCylinder|lcSphere|lcSmoothUnion/)
  assert.match(body(mesh), /lcBox/)
  assert.equal(uniforms.lcU1, undefined)
  assert.deepEqual(uniforms.lcU0.value, pipe.params.dimensions.value)
  mesh.lucidState.set('width', 1.25)
  layers.setLayerVisible('/Sleeve/Outer', true)
  assert.equal(mesh.material.fragmentShader, shader)
  assert.equal(uniforms.lcU0.value, 1.25)
  assert.deepEqual(doc, pipe)
  assert.deepEqual(mesh.toLucid().defs, pipe.defs)
  assert.deepEqual(mesh.toLucid().root, pipe.root)
})

test('Solo follows nested references through repeated cells and empty modifiers emit valid shader code', (t) => {
  const mesh = createLucid({
    ...pipe,
    defs: {
      ...pipe.defs,
      Crown: {
        type: 'material',
        child: { type: 'round', child: ref('Outer') },
      },
      Belt: {
        type: 'displace',
        child: { type: 'shell', child: ref('Outer') },
      },
    },
    root: {
      type: 'repeat',
      child: {
        type: 'group',
        children: [ref('Crown'), ref('Belt'), ref('Belt')],
      },
    },
  })
  t.after(() => mesh.dispose())
  const layers = mesh.definitionLayers
  assert.equal(layers.layerTree.length, 2)
  layers.setLayerSolo('/Belt/Outer')
  assert.equal(body(mesh).match(/lcSphere/g).length, 2)
  layers.setLayerVisible('/Belt', false)
  assert.doesNotMatch(body(mesh), /lcSphere|undefined|null/)
  assert.match(body(mesh), /return vec4\(1e19/)
  layers.setLayerSolo(null)
  assert.equal(body(mesh).match(/lcSphere/g).length, 1)
})

test('WebGPU reuses the current Lucid field for parameter edits and replaces a filtered pipeline once', (t) => {
  const previous = globalThis.GPUBufferUsage
  globalThis.GPUBufferUsage = { UNIFORM: 1, COPY_DST: 2 }
  t.after(() => {
    if (previous === undefined) delete globalThis.GPUBufferUsage
    else globalThis.GPUBufferUsage = previous
  })
  const shaders = []
  let buffers = 0
  const device = {
    createBuffer() {
      buffers++
      return { destroy: () => buffers-- }
    },
    createShaderModule({ code }) {
      shaders.push(code.split('fn lucidMap(p:vec3f)->vec4f {')[1])
      return {}
    },
    createRenderPipeline: () => ({ getBindGroupLayout: () => ({}) }),
    createBindGroup: () => ({}),
    queue: { writeBuffer() {} },
  }
  const renderer = createLucidGPU(device, 'rgba8unorm')
  // If everything is hidden, the blend width is declared but unused.
  const mesh = createLucid({ ...pipe, root: { ...pipe.root, k: { var: 'width' } } })
  const scene = new Scene().add(mesh)
  const pass = { setPipeline() {}, setBindGroup() {}, draw() {} }
  const draw = () => renderer.draw(pass, { scene }, { vp: new Matrix4() })
  draw()
  mesh.lucidState.set('width', 1.1)
  draw()
  assert.equal(shaders.length, 1)
  assert.match(shaders[0], /lcSmoothSubtract/)
  assert.equal(buffers, 2)
  mesh.definitionLayers.setLayerSolo('/Stand')
  draw()
  draw()
  assert.equal(shaders.length, 2)
  assert.match(shaders[1], /lcBox/)
  assert.doesNotMatch(shaders[1], /lcCylinder|lcSphere/)
  assert.equal(buffers, 2)
  mesh.definitionLayers.setLayerVisible('/Stand', false)
  draw()
  assert.match(shaders[2], /return vec4f\(1e19/)
  assert.equal(buffers, 1)
  mesh.dispose()
  renderer.dispose()
  assert.equal(buffers, 0)
})
