// MERIDIAN_WEBGPU=1 node --test tests/field-rays.test.js
// Link the actual marching function and the engine's packed shapes. Compare
// with independent intersections, including rejected rays and the scene stop.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { chordHit, chordHitWGSL, extraExtent } from '../src/engine/field-geometry-plan.js'
import { intersectField, sampleField } from '../src/engine/field-sample.js'
import { fieldShaderSource, portableFieldShaderSource } from '../src/engine/field-shader.js'
import { fieldDevice, fieldEye } from './support/field-device.js'

const v = (...p) => new Vector3(...p)
const egg = { type: 'ellipsoid', params: { radii: [2, 0.05, 2] } }
const sheet = (ruffle) => ({
  type: 'membrane',
  params: { a: [0, 0, 0], b: [1, 0, 0], c: [0, 1, 0], thickness: 0.01, ruffle, folds: 2 },
})
const inputs = [
  egg,
  { ...egg, transform: { rotate: [35, 16, 47], translate: [1, 2, -1] } },
  sheet(0.1),
  sheet(-0.1),
]
const model = compileField({ fieldVersion: 1, root: { type: 'union', children: inputs } })
const probes = []
function probe(i, origin, direction, near, far, expected, view) {
  const shape = model.groups[i].shapes[0]
  if (shape.type === 'ellipsoid') {
    origin.applyQuaternion(shape.quat).add(shape.center)
    direction.applyQuaternion(shape.quat)
  }
  probes.push({ i, origin, direction, near, far, expected, view })
}
for (const i of [0, 1]) {
  probe(i, v(1, 0, 0), v(0, 1, 0), 0.001, 0.051, Math.sqrt(0.75) * 0.05, 'inside')
  probe(i, v(1, 0, 0), v(0, 1, 0), 0.001, 0.042, null, 'clipped')
  probe(i, v(0, 1, 0), v(0, -1, 0), 0.951, 1.06, 1.05, 'inside')
  probe(i, v(0, 1, 0), v(0, -1, 0), 0.91, 0.9499, null, 'clipped')
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 64; x++) {
      const u = (x + 0.5) / 32 - 1,
        w = (y + 0.5) / 24 - 1,
        r = 1 - u * u - w * w
      if (i === 0)
        probe(
          i,
          v(2 * u, 1, 2 * w),
          v(0, -1, 0),
          0.949,
          1.051,
          r < 0 ? null : 1 - 0.05 * Math.sqrt(r),
          'face',
        )
      else
        probe(
          i,
          v(2 * u, 0.05 * w, 3),
          v(0, 0, -1),
          0.999,
          5.001,
          r < 0 ? null : 3 - 2 * Math.sqrt(r),
          'edge',
        )
    }
}
for (const i of [2, 3])
  for (const sign of [-1, 1])
    for (let j = 1; j <= 31; j++) {
      const x = j / 40,
        y = 0.2
      const dz = 0.1 * (i === 2 ? y : 1 - y) * Math.sin(2 * Math.PI * x)
      probe(i, v(x, y, sign), v(0, 0, -sign), 0.888, 1.112, 1 - sign * dz - 0.01, 'fold')
    }

function audit(name, values) {
  const summary = {}
  for (const [j, { view, expected }] of probes.entries()) {
    const s = (summary[view] ??= { rays: 0, misses: 0, falseHits: 0, maxErrorMM: 0, steps: 0 })
    s.rays++
    const [t, steps] = values[j]
    s.steps += steps
    if (expected === null) s.falseHits += Number(t >= 0)
    else if (t < 0) s.misses++
    else s.maxErrorMM = Math.max(s.maxErrorMM, Math.abs(t - expected) * 1000)
  }
  console.log(name, JSON.stringify(summary))
  return Object.values(summary).every((s) => !s.misses && !s.falseHits && s.maxErrorMM < 0.45)
}

test('generated first-hit selection includes tangent and interval endpoints in both passes', () => {
  for (const source of [fieldShaderSource, portableFieldShaderSource])
    assert.ok(source().includes(chordHitWGSL))
  for (let m = -8; m <= 8; m++) {
    for (let h = 0; h <= 8; h++) {
      const candidate = chordHit(m, h)
      for (const limit of [-1, 0, 1, 4, 8, 16]) {
        const clipped = candidate >= 0 && candidate <= limit ? candidate : null
        const expected = [m - h, m + h].find((x) => x >= 0 && x <= limit)
        assert.equal(clipped, expected ?? null)
      }
    }
  }
})

test('generated expansion plus the common margin encloses the full estimator band', () => {
  for (const r of [0.01, 0.05, 0.1, 1, 2])
    for (const extent of [r, 2 * r, 40 * r, 150 * r])
      for (const blend of [0, 0.001, 0.025, 0.5]) {
        const extra = extraExtent(2 * extent, r, blend)
        const needed = extent * (1 + blend / r)
        assert.ok(extra >= 0 && Math.abs(extent + blend + extra - needed) <= 1e-12 * needed)
      }
})

test('CPU picking agrees with closed form rays through eccentric ellipsoids and both sides of a fold', () => {
  const values = probes.map(({ i, origin, direction, near, far }) => {
    const hit = intersectField({ groups: [model.groups[i]] }, new Ray(origin, direction), { near, far })
    return [hit?.distance ?? -1, 0]
  })
  assert.ok(audit('CPU', values))
})

test('smooth union bounds include eccentric ellipsoid sublevel sets in every orientation', () => {
  for (const e of inputs.slice(0, 2)) {
    const field = compileField({
      fieldVersion: 1,
      root: { type: 'smoothUnion', k: 0.1, children: [e, e] },
    })
    const g = field.groups[0],
      s = g.shapes[0]
    for (let i = -100; i <= 100; i++) {
      const p = v(i * 0.022, 0.01, 0)
        .applyQuaternion(s.quat)
        .add(s.center)
      if (sampleField(field, p) <= 0) assert.ok(g.bounds.containsPoint(p), p.toArray().join(','))
    }
  }
})

async function run({ shader, shapes, regions, rests, rays }) {
  const device = await (await navigator.gpu.requestAdapter()).requestDevice()
  device.pushErrorScope('validation')
  const module = device.createShaderModule({
    code:
      shader +
      `
    struct Query { origin:vec4f, direction:vec4f, slot:vec4f }
    @group(0) @binding(9) var<storage,read> queries:array<Query>;
    @group(0) @binding(10) var<storage,read_write> results:array<vec2f>;
    @compute @workgroup_size(64)
    fn probe(@builtin(global_invocation_id) gid:vec3u){
      if(gid.x>=arrayLength(&queries)){return;}
      let q=queries[gid.x];
      marchSteps=0u;
      let t=traceInterval(regions[u32(q.slot.x)].info,q.origin.xyz,q.direction.xyz,q.origin.w,q.direction.w);
      results[gid.x]=vec2f(t,f32(marchSteps));
    }`,
  })
  const pipeline = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: { module, entryPoint: 'probe' },
  })
  const count = rays.length / 12,
    size = count * 8
  const gpu = (size, usage) => device.createBuffer({ size, usage })
  const out = gpu(size, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC)
  const read = gpu(size, GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ)
  const entries = [
    [0, new Float32Array(52)],
    [1, shapes],
    [2, regions],
    [8, rests],
    [9, rays],
  ].map(([binding, data]) => {
    const buffer = gpu(
      data.length * 4,
      (binding ? GPUBufferUsage.STORAGE : GPUBufferUsage.UNIFORM) | GPUBufferUsage.COPY_DST,
    )
    device.queue.writeBuffer(buffer, 0, new Float32Array(data))
    return { binding, resource: { buffer } }
  })
  entries.push({ binding: 10, resource: { buffer: out } })
  const encoder = device.createCommandEncoder(),
    pass = encoder.beginComputePass()
  pass.setPipeline(pipeline)
  pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries }))
  pass.dispatchWorkgroups(Math.ceil(count / 64))
  pass.end()
  encoder.copyBufferToBuffer(out, 0, read, 0, size)
  device.queue.submit([encoder.finish()])
  await read.mapAsync(GPUMapMode.READ)
  const data = new Float32Array(read.getMappedRange())
  const result = Array.from({ length: count }, (_, i) => [data[i * 2], data[i * 2 + 1]])
  read.unmap()
  const error = await device.popErrorScope()
  device.destroy()
  if (error) throw Error(error.message)
  return result
}

test(
  'shader hits, exits, silhouettes and stop distances on both GPU paths',
  { skip: !process.env.MERIDIAN_WEBGPU },
  async (t) => {
    if (!globalThis.GPUBufferUsage) {
      globalThis.GPUBufferUsage = { UNIFORM: 1, STORAGE: 2, COPY_DST: 4 }
      t.after(() => delete globalThis.GPUBufferUsage)
    }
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
    const rays = probes.flatMap((q) => [...q.origin, q.near, ...q.direction, q.far, q.i, 0, 0, 0])
    let valid = true
    for (const [mode, shader] of [
      ['standard', fieldShaderSource(true)],
      ['portable', portableFieldShaderSource(true)],
    ]) {
      const batch = fieldDevice(model, mode)
      t.after(batch.dispose)
      assert.equal(batch.render(fieldEye([0, 0, 20])).count, inputs.length)
      const data = await page.evaluate(run, {
        shader,
        shapes: [...batch.buffers.shapes],
        regions: [...batch.buffers.regions],
        rests: [...batch.rest.data],
        rays,
      })
      if (!audit(mode, data)) valid = false
    }
    assert.ok(valid)
  },
)
