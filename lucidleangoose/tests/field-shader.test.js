// MERIDIAN_WEBGPU=1 node --test tests/field-shader.test.js
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { fieldShader, portableFieldShader } from '../src/engine/field-shader.js'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { fieldDevice, fieldEye } from './support/field-device.js'

const red = [1, 0, 0],
  blue = [0, 0, 1],
  purple = [0.5, 0, 0.5]
const sphere = (x, r, color) => ({
  type: 'sphere',
  params: { r },
  transform: { translate: [x, 0, 0] },
  material: { color },
})
const cut = (type) => ({ type, k: 0.34, children: [sphere(0, 0.8, red), sphere(0.75, 0.45, blue)] })
const diagonal = (z) => ({
  type: 'taper',
  params: { start: [-2, -2, z], end: [2, 2, z], r1: 0.16, r2: 0.22 },
})
const wing = (c) => ({
  type: 'membrane',
  params: { a: [0, 0, 0], b: [1, 0, 0], c, thickness: 0.04 },
})
const probes = [
  [
    { type: 'ellipsoid', params: { radii: [0.6, 0.3, 0.2] }, transform: { rotate: [12, 21, 33] } },
    [0.3, 0.32, 0.21],
  ],
  [{ type: 'box', params: { size: [1, 0.8, 0.4] } }, [1.1, 0.5, -0.6]],
  [{ type: 'torus', params: { major: 1, minor: 0.3 } }, [0.9, 0.15, 0.3]],
  [diagonal(0), [0.06, 0.14, -0.18]],
  [
    { type: 'taper', params: { start: [0, 0, 0], end: [0, 0.02, 0], r1: 0.4, r2: 0.1 } },
    [0.1, -0.33, 0.04],
  ],
  [wing([0, 1, 0]), [0.2, 0.3, 0.04]],
  [wing([0, 1, 0]), [0.5, 0.54, -0.02]],
  [wing([-1, 0, 0]), [-0.5, 0.03, 0.01]],
  ...[0.06, 1.2].map((z) => [
    { type: 'membrane', params: { ...wing([0, 1, 0]).params, ruffle: -0.1, folds: 2 } },
    [0.38, 0.22, z],
  ]),
  [
    {
      type: 'sweep',
      params: { start: [-1, 0, 0], control: [0, 1, 0], end: [1, 0, 0], radii: [0.1, 0.5, 0.1] },
      material: { color: red, endColor: blue },
    },
    [0, 0.5, 0.3],
    purple,
  ],
  [
    { type: 'smoothUnion', k: 0.1, children: [sphere(-0.4, 0.65, red), sphere(0.4, 0.65, blue)] },
    [0, 0.5, 0],
    purple,
  ],
  [cut('subtract'), [0.32, 0.05, 0], red],
  [cut('smoothSubtract'), [0.72, 0.4, 0], red],
  [cut('intersect'), [0.4, 0.05, 0], red],
  [cut('smoothIntersect'), [0.72, 0.4, 0], red],
  [{ type: 'smoothUnion', k: 0.1, children: [diagonal(-0.1), diagonal(0.1)] }, [0.01, 0.12, 0.02]],
  [
    {
      type: 'smoothUnion',
      k: 0.07,
      children: [
        {
          type: 'membrane',
          params: { a: [-2, -2, 0.3], b: [2, 2, 0.3], c: [0, 0.3, 0.3], thickness: 0.04 },
        },
        {
          type: 'sweep',
          params: {
            start: [-2, -2, 0.25],
            control: [0, 0.1, 0.25],
            end: [2, 2, 0.25],
            radii: [0.03, 0.04, 0.06],
          },
        },
      ],
    },
    [0, 0.1, 0.32],
  ],
]
const pose = { fieldVersion: 1, root: { type: 'union', children: probes.map(([root]) => root) } }

// Link directly against the production field functions. Reuse real shape
// packing and the standard compute prepass, changing only the entry point.
async function sampleGPU({ shader, shapes, regions, rests, points, standard }) {
  const adapter = await navigator.gpu.requestAdapter()
  const device = await adapter.requestDevice()
  device.pushErrorScope('validation')
  const module = device.createShaderModule({
    code:
      shader +
      `
    @group(0) @binding(5) var<storage,read> points:array<vec4f>;
    @group(0) @binding(6) var<storage,read_write> values:array<vec4f>;
    @compute @workgroup_size(1)
    fn inspect(@builtin(global_invocation_id) thread:vec3u){
      let i=thread.x;
      let p=points[i].xyz;
      let info=regions[i].info;
      let hit=surfaceAt(info,p);
      values[3u*i]=vec4f(hit.grad,hit.distance);
      values[3u*i+1u]=hit.paint;
      values[3u*i+2u]=vec4f(regionDistance(info,p),0,0,0);
    }`,
  })
  const storage = GPUBufferUsage.STORAGE
  const make = (size, usage) => device.createBuffer({ size, usage })
  const input = (data) => {
    const buffer = make(data.length * 4, storage | GPUBufferUsage.COPY_DST)
    device.queue.writeBuffer(buffer, 0, new Float32Array(data))
    return buffer
  }
  const count = points.length / 4
  const size = count * 48
  const out = make(size, storage | GPUBufferUsage.COPY_SRC)
  const boxes = make(count * 96, storage | GPUBufferUsage.COPY_SRC)
  const read = make(
    size + (standard ? count * 96 : 0),
    GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
  )
  const records = [
    [1, input(shapes)],
    [2, input(regions)],
  ]
  const encoder = device.createCommandEncoder()
  async function run(entryPoint, bindings, n) {
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module, entryPoint },
    })
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [...records, ...bindings].map(([binding, buffer]) => ({
        binding,
        resource: { buffer },
      })),
    })
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(n)
    pass.end()
  }
  if (standard) {
    await run('prepare', [[4, boxes]], Math.ceil(count / 64))
    encoder.copyBufferToBuffer(boxes, 0, read, size, count * 96)
  }
  await run(
    'inspect',
    [
      [5, input(points)],
      [6, out],
      [8, input(rests)],
    ],
    count,
  )
  encoder.copyBufferToBuffer(out, 0, read, 0, size)
  device.queue.submit([encoder.finish()])
  await read.mapAsync(GPUMapMode.READ)
  const values = [...new Float32Array(read.getMappedRange())]
  read.unmap()
  const error = await device.popErrorScope()
  device.destroy()
  if (error) throw new Error(error.message)
  return values
}

function checkBounds(data, group) {
  const axis = new Vector3()
  for (let j = 0; j < 3; j++) {
    axis.fromArray(data, 4 * j)
    assert.ok(Math.abs(axis.lengthSq() - 1) < 1e-6)
    for (const s of group.shapes) {
      const balls = s.c
        ? [
            [s.a, s.size.x],
            [s.b, s.size.y],
            [s.c, s.size.z],
          ]
        : [
            [s.a, s.size.x],
            [s.b, s.size.z],
          ]
      for (const [point, r] of balls) {
        const d = axis.dot(point)
        assert.ok(d - r - group.margin >= data[16 + j] - 1e-5)
        assert.ok(d + r + group.margin <= data[20 + j] + 1e-5)
      }
    }
  }
  // A narrow diagonal joint should choose the rotated interval.
  assert.ok(Math.abs(data[4]) > 0.5)
}

test(
  'Both WGSL paths preserve distances, derivatives and pigments across smooth joins and folds',
  { skip: !process.env.MERIDIAN_WEBGPU },
  async (t) => {
    if (!globalThis.GPUBufferUsage) {
      globalThis.GPUBufferUsage = { UNIFORM: 1, STORAGE: 2, COPY_DST: 4 }
      t.after(() => delete globalThis.GPUBufferUsage)
    }
    const model = compileField(pose)
    const { chromium } = await import('playwright')
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: [
        '--enable-unsafe-webgpu',
        '--enable-unsafe-swiftshader',
        '--use-angle=swiftshader',
        '--use-vulkan=swiftshader',
        '--enable-features=Vulkan',
      ],
    })
    t.after(() => browser.close())
    const page = await browser.newPage()
    await page.route('**/*', (route) =>
      route.fulfill({ body: '<body></body>', contentType: 'text/html' }),
    )
    await page.goto('https://lucid.test/')
    for (const [mode, shader] of [
      ['standard', fieldShader],
      ['portable', portableFieldShader],
    ]) {
      const batch = fieldDevice(model, mode)
      t.after(batch.dispose)
      assert.equal(batch.render(fieldEye([0, 0, 20])).count, probes.length)
      const standard = mode === 'standard'
      const data = await page.evaluate(sampleGPU, {
        shader,
        standard,
        shapes: [...batch.buffers.shapes],
        rests: [...batch.rest.data],
        regions: [...batch.buffers.regions],
        points: probes.flatMap(([, p]) => [...p, 0]),
      })
      probes.forEach(([node, p, paint], i) => {
        const group = model.groups[i]
        const at = (v) => sampleField({ groups: [group] }, v)
        const check = (j, value, tolerance = 0.00001) => {
          const gpu = data[12 * i + j]
          assert.ok(
            Math.abs(value - gpu) < tolerance,
            mode + ' ' + node.type + ' #' + i + ' component ' + j + ' ' + gpu + ' vs ' + value,
          )
        }
        const point = new Vector3(...p)
        check(3, at(point))
        check(8, at(point))
        paint?.forEach((color, j) => check(4 + j, color))
        for (let j = 0; j < 3; j++) {
          const h = new Vector3().setComponent(j, 0.00001)
          const derivative = (at(point.clone().add(h)) - at(point.clone().sub(h))) / 0.00002
          check(j, derivative, 0.0002)
        }
      })
      if (standard) {
        const boxes = data.slice(probes.length * 12)
        model.groups.forEach((group, i) => {
          if (group.shapes.length > 1 && group.shapes.every((s) => s.a)) {
            checkBounds(boxes.slice(24 * i, 24 * (i + 1)), group)
          }
        })
      }
    }
  },
)
