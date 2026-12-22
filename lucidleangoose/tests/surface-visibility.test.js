// Opaque visibility experiment, isolated from the existing alpha renderer.
// CHROMIUM=/usr/bin/chromium MERIDIAN_WEBGPU=1 node --test --test-isolation=none tests/surface-visibility.test.js
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { implicit } from '../src/engine/implicit.js'
import { bakeSplats } from '../src/engine/splat-bake.js'
import squibb from '../public/dragon/squibb.json' with { type: 'json' }

// CPU coverage fixture. Intersect pixel centres with oriented tangent discs
// from our own SDF bake. Both dispatches read this same immutable hit list.
// No training, occluder hull, gap filling, curvature or alpha compositing.
const width = 160,
  height = 120
function project(data, eye, target) {
  const camera = new PerspectiveCamera(38.5, width / height, 0.08, 520)
  camera.position.fromArray(eye)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  const focal = 0.5 * height * camera.projectionMatrix.elements[5]
  const center = new Vector3(),
    normal = new Vector3(),
    ray = new Vector3()
  const q = new Quaternion()
  const hits = []
  const bits = new Float32Array(1),
    word = new Uint32Array(bits.buffer)
  for (let j = 0; j < data.length; j += 14) {
    center.fromArray(data, j).applyMatrix4(camera.matrixWorldInverse)
    normal
      .set(0, 0, 1)
      .applyQuaternion(q.fromArray(data, j + 3))
      .transformDirection(camera.matrixWorldInverse)
    const radius = 2 * data[j + 7]
    const z = -center.z
    if (z + radius < camera.near || z - radius > camera.far) continue
    // Project the enclosing ball's box, including discs near the eye.
    const span = (offset, length) => {
      const a = Math.max(camera.near, z - radius),
        b = z + radius
      const low = Math.min((offset - radius) / a, (offset - radius) / b)
      const high = Math.max((offset + radius) / a, (offset + radius) / b)
      return [
        Math.max(0, Math.floor(length / 2 + focal * low)),
        Math.min(length, Math.ceil(length / 2 + focal * high)),
      ]
    }
    const [x0, x1] = span(center.x, width),
      [y0, y1] = span(-center.y, height)
    const plane = center.dot(normal)
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        ray.set((x + 0.5 - width / 2) / focal, (height / 2 - y - 0.5) / focal, -1)
        const t = plane / ray.dot(normal)
        if (!(t >= camera.near && t <= camera.far)) continue
        if (ray.multiplyScalar(t).distanceToSquared(center) > radius * radius) continue
        bits[0] = 1 / t
        hits.push(x + y * width, word[0], j / 14, 0)
      }
  }
  return hits
}

function reference(hits, pixels) {
  const best = new BigUint64Array(pixels)
  const highID = new Uint32Array(pixels)
  for (let j = 0; j < hits.length; j += 4) {
    const p = hits[j],
      key = hits[j + 1],
      id = hits[j + 2]
    const packed = (BigInt(key) << 32n) | BigInt(id)
    if (packed > best[p]) best[p] = packed
    highID[p] = Math.max(highID[p], id)
  }
  let covered = 0,
    independentErrors = 0
  const words = new Uint32Array(pixels * 2)
  best.forEach((v, p) => {
    words[2 * p] = Number(v >> 32n)
    words[2 * p + 1] = Number(v & 0xffffffffn)
    if (v) covered++
    if (words[2 * p + 1] !== highID[p]) independentErrors++
  })
  return { words, covered, independentErrors }
}

// lean/SurfaceVisibility.lean models the two maxima. Separate dispatches
// provide device-wide ordering. A workgroup barrier alone would be insufficient.
async function resolve({ hits, pixels }) {
  const adapter = await navigator.gpu.requestAdapter()
  const device = await adapter.requestDevice()
  device.pushErrorScope('validation')
  try {
    const module = device.createShaderModule({
      code: `
      @group(0) @binding(0) var<storage,read> hits:array<vec4u>;
      @group(0) @binding(1) var<storage,read_write> pixels:array<atomic<u32>>;
      @compute @workgroup_size(64)
      fn depth(@builtin(global_invocation_id) tid:vec3u) {
        if (tid.x >= arrayLength(&hits)) {return;}
        let h = hits[tid.x];
        atomicMax(&pixels[2u*h.x],h.y);
      }
      @compute @workgroup_size(64)
      fn owner(@builtin(global_invocation_id) tid:vec3u) {
        if (tid.x >= arrayLength(&hits)) {return;}
        let h = hits[arrayLength(&hits)-1u-tid.x];
        if (atomicLoad(&pixels[2u*h.x]) == h.y) {
          atomicMax(&pixels[2u*h.x+1u],h.z);
        }
      }`,
    })
    const size = 8 * pixels
    const input = device.createBuffer({
      size: 4 * hits.length,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
    const output = device.createBuffer({
      size,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
    })
    const copy = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    device.queue.writeBuffer(input, 0, new Uint32Array(hits))
    const encoder = device.createCommandEncoder()
    encoder.clearBuffer(output)
    const pass = encoder.beginComputePass()
    for (const entryPoint of ['depth', 'owner']) {
      const pipeline = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint },
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [input, output].map((buffer, binding) => ({ binding, resource: { buffer } })),
        }),
      )
      pass.dispatchWorkgroups(Math.ceil(hits.length / 256))
    }
    pass.end()
    encoder.copyBufferToBuffer(output, 0, copy, 0, size)
    device.queue.submit([encoder.finish()])
    await copy.mapAsync(GPUMapMode.READ)
    const words = Array.from(new Uint32Array(copy.getMappedRange()))
    copy.unmap()
    const error = await device.popErrorScope()
    if (error) throw new Error(error.message)
    return { words, packedFeature: adapter.features.has('atomic-vec2u-min-max') }
  } finally {
    device.destroy()
  }
}

test(
  'opaque splat visibility matches a packed 64-bit maximum on ties and two Squibb views',
  { skip: !process.env.MERIDIAN_WEBGPU },
  async (t) => {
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
    await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<body></body>' }))
    await page.goto('https://goose.test/')
    async function check(view, hits, pixels) {
      const ref = reference(hits, pixels)
      const { words, packedFeature } = await page.evaluate(resolve, { hits, pixels })
      assert.deepEqual(new Uint32Array(words), ref.words, view)
      console.log({
        view,
        packedFeature,
        hits: hits.length / 4,
        pixels,
        covered: ref.covered,
        independentErrors: ref.independentErrors,
      })
      return ref
    }
    // Empty pixel, ID zero, tie, maximum ID, far large ID, adjacent depth
    // keys, duplicate and >64 contenders reaching different workgroups.
    const edge = [
      1, 0x3f800000, 0, 0, 2, 0x3f800000, 5, 0, 2, 0x3f800000, 0xffffffff, 0, 3, 0x3f800001, 9, 0, 3,
      0x3f800001, 9, 0,
    ]
    for (let j = 0; j < 257; j++) edge.push(3, 0x3f800000, 0xffffffff - j, 0)
    const ref = await check('ties', edge, 4)
    assert.deepEqual([...ref.words], [0, 0, 0x3f800000, 0, 0x3f800000, 0xffffffff, 0x3f800001, 9])
    const actor = implicit(squibb)
    const { data } = await bakeSplats(actor, {
      resolution: 64,
      bounds: actor.boundingBox.clone().expandByScalar(0.01),
    })
    for (const [view, eye, target] of [
      ['wide', [5.6, 4.55, 16.7], [0, 3.22, 1.35]],
      ['near', [0, 4, 8], [0, 4, 2]],
    ]) {
      const result = await check(view, project(data, eye, target), width * height)
      assert.ok(result.covered > 1000 && result.independentErrors > 0)
    }
  },
)
