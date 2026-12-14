import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { random } from '../src/engine/nature.js'
import { terrain } from '../src/worlds/caldera.js'
import { createCalderaGPU } from '../src/worlds/gpu-caldera.js'
import { createFireGPU } from '../src/worlds/gpu-fire.js'

test('Economy caldera shares rock shadows and the lava edge with full detail', () => {
  const shadows = [],
    coarseShadows = []
  const full = terrain(random(229), shadows, false)
  const coarse = terrain(random(229), coarseShadows, true)
  assert.deepEqual(coarseShadows, shadows)
  assert.ok(coarse.index.count < full.index.count * 0.25)
  const lava = (geo) => {
    const vertices = []
    const { position, info } = geo.attributes
    for (let i = 0; i < info.count; i++) {
      if (info.getZ(i) > 0.5) vertices.push(position.getX(i), position.getY(i), position.getZ(i))
    }
    return vertices
  }
  assert.ok(lava(full).length > 0)
  assert.deepEqual(lava(coarse), lava(full))
  coarse.dispose()
  full.dispose()
})

test('WebGPU economy switches reuse terrain buffers and trim fire work while retaining the plume', (t) => {
  for (const [name, value] of Object.entries({
    GPUBufferUsage: { VERTEX: 1, INDEX: 2, UNIFORM: 4, COPY_DST: 8 },
    GPUTextureUsage: { TEXTURE_BINDING: 1, COPY_DST: 2 },
    GPUShaderStage: { VERTEX: 1, FRAGMENT: 2 },
  })) {
    const previous = globalThis[name]
    globalThis[name] = value
    t.after(() => {
      if (previous === undefined) delete globalThis[name]
      else globalThis[name] = previous
    })
  }
  const resources = new Set()
  function resource() {
    const handle = {
      destroy() {
        assert.ok(resources.delete(handle))
      },
    }
    resources.add(handle)
    return handle
  }
  const noop = () => ({})
  let levels = 0,
    uniform
  const device = {
    createBuffer({ size, label }) {
      if (label === 'Caldera indices') levels++
      return Object.assign(resource(), { getMappedRange: () => new ArrayBuffer(size), unmap: noop })
    },
    createTexture: () => Object.assign(resource(), { createView: noop }),
    createBindGroupLayout: noop,
    createBindGroup: noop,
    createSampler: noop,
    createShaderModule: noop,
    createRenderPipeline: noop,
    createPipelineLayout: noop,
    queue: {
      writeTexture: noop,
      writeBuffer(_, offset, data) {
        uniform = data.slice()
      },
    },
  }
  const counts = [],
    draws = []
  const pass = {
    setPipeline: noop,
    setBindGroup: noop,
    setIndexBuffer: noop,
    setVertexBuffer: noop,
    drawIndexed(n) {
      counts.push(n)
    },
    draw(...args) {
      draws.push(args)
    },
  }
  const view = {
    vp: new Matrix4(),
    eye: new Vector3(1, 2, 8),
    time: 1,
    shadow: true,
    pose: { head: new Vector3(0, 1, 1), aim: new Vector3(0, 0, 7), fire: 1, jaw: 1 },
    mouth: new Vector3(0, 1, 2),
    lure: { pos: new Vector3(), impulse: 0 },
  }
  const caldera = createCalderaGPU(device, 'rgba8unorm', 'depth24plus', true)
  const fire = createFireGPU(device, 'rgba8unorm', 'depth24plus')
  for (const economy of [true, false, true]) {
    const state = { ...view, economy }
    caldera.draw(pass, state)
    if (counts.length === 1) assert.equal(levels, 1)
    fire.draw(pass, state)
    assert.equal(uniform[43], Number(economy))
    assert.deepEqual(draws.at(-2), [36])
    assert.deepEqual(draws.at(-1), [6, economy ? 204 : 684])
  }
  assert.equal(levels, 2)
  assert.ok(counts[0] < counts[1] * 0.25)
  assert.equal(counts[0], counts[2])
  fire.dispose()
  caldera.dispose()
  assert.equal(resources.size, 0)
})
