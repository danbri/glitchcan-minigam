// The half-resolution SDF field pass (src/engine/field-upsample.js): tiers, sizes, and the CPU copy of the
// upsample rule. The GPU path and its pixel error: scripts/half-field-browser.mjs, docs/quest-perf-20261215.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import {
  COVER,
  HALF_TIERS,
  NEAR_SHARE,
  createFieldUpsample,
  downShader,
  fieldScale,
  halfSize,
  upShader,
  upsampleRef,
} from '../src/engine/field-upsample.js'
import { TIERS } from '../src/engine/governor.js'

test('half resolution on the Quest and phone tiers only', () => {
  for (const t of HALF_TIERS) assert.ok(TIERS[t], t + ' is a governor tier')
  assert.equal(fieldScale('quest'), 0.5)
  assert.equal(fieldScale('phone'), 0.5)
  assert.equal(fieldScale('ios-phone'), 0.5)
  assert.equal(fieldScale('desktop'), 1)
  assert.equal(fieldScale(undefined), 1)
})

test('half size rounds up, so every full pixel has a block', () => {
  assert.deepEqual(halfSize(960, 600), [480, 300])
  assert.deepEqual(halfSize(961, 601), [481, 301])
  assert.deepEqual(halfSize(1, 1), [1, 1])
})

// A half-resolution image from functions of the half pixel (x, y).
function low(width, height, { colour, field, mesh }) {
  const at = (i) => [i % width, Math.floor(i / width)]
  return { width, height, colour: (i) => colour(...at(i)), field: (i) => field(...at(i)), mesh: (i) => mesh(...at(i)) }
}

test('a flat field: every full pixel gets the field, colour and depth unchanged', () => {
  const img = low(8, 6, { colour: () => [0.2, 0.4, 0.6], field: () => 0.5, mesh: () => 0.1 })
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 16; x++) {
      const r = upsampleRef(img, x, y)
      assert.ok(r)
      assert.equal(r.alpha, 1)
      assert.ok(Math.abs(r.depth - 0.5) < 1e-12)
      r.colour.forEach((c, j) => assert.ok(Math.abs(c - [0.2, 0.4, 0.6][j]) < 1e-12))
    }
})

test('opacity uses the same weights and depth rejection as premultiplied colour', () => {
  const img = low(2, 2, {
    colour: (x) => (x ? [0, 1, 0, 1] : [0.25, 0, 0, 0.25]),
    field: () => 0.5,
    mesh: () => 0,
  })
  // Full pixel (1, 1) weights the two columns by 3/4 and 1/4.
  assert.deepEqual(upsampleRef(img, 1, 1), { colour: [0.1875, 0.25, 0], alpha: 0.4375, depth: 0.5 })
  img.field = (i) => (i % 2 ? 0.2 : 0.5)
  assert.deepEqual(upsampleRef(img, 1, 1), { colour: [0.25, 0, 0], alpha: 0.25, depth: 0.5 })
})

test('the upsample pipeline blends premultiplied fields over the scene', () => {
  const device = { createShaderModule: (m) => m, createRenderPipeline: (p) => p }
  const sampler = createFieldUpsample(device, 'rgba16float')
  let pipeline
  sampler.composite({ setPipeline: (p) => (pipeline = p), setBindGroup() {}, draw() {} }, {})
  const over = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
  assert.deepEqual(pipeline.fragment.targets[0].blend, { color: over, alpha: over })
})

test('no field: nothing is drawn (the mesh stays)', () => {
  const img = low(8, 6, { colour: () => [1, 0, 0], field: () => 0.1, mesh: () => 0.1 })
  for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) assert.equal(upsampleRef(img, x, y), null)
})

test('a silhouette edge moves by at most one full pixel', () => {
  // The field covers half pixels x < 4 (full pixels x < 8).
  const img = low(8, 4, { colour: () => [1, 1, 1], field: (x) => (x < 4 ? 0.5 : 0), mesh: () => 0 })
  let kinds = ''
  for (let x = 0; x < 16; x++) kinds += upsampleRef(img, x, 3) ? '#' : '.'
  assert.equal(kinds, '########........')
})

test('depth-aware: no colour mixing across a depth edge', () => {
  // A near field (depth 0.8, red) beside a far one (depth 0.2, blue): only hits within 5 % of the nearest.
  const img = low(8, 4, {
    colour: (x) => (x < 4 ? [1, 0, 0] : [0, 0, 1]),
    field: (x) => (x < 4 ? 0.8 : 0.2),
    mesh: () => 0,
  })
  for (let x = 0; x < 16; x++) {
    const r = upsampleRef(img, x, 3)
    assert.ok(r)
    const pure = (r.colour[0] === 1 && r.colour[2] === 0) || (r.colour[0] === 0 && r.colour[2] === 1)
    assert.ok(pure, 'mixed colour at ' + x + ': ' + r.colour)
  }
})

test('the WGSL carries the same constants as the CPU rule', () => {
  assert.match(upShader, new RegExp('cover<' + COVER))
  assert.match(upShader, new RegExp('near\\*' + NEAR_SHARE))
  // Reversed Z: the farthest mesh depth of a block is the smallest value.
  assert.equal((downShader.match(/d=min\(d,/g) ?? []).length, 3)
})

test('WebGPU composites a quarter-opaque red field over blue', { skip: !process.env.MERIDIAN_WEBGPU }, async (t) => {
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
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<body>' })
    if (!['/field-upsample.js', '/depth.js'].includes(path)) return route.abort()
    return route.fulfill({ path: fileURLToPath(new URL('../src/engine' + path, import.meta.url)) })
  })
  await page.goto('https://field.test/')
  const pixel = await page.evaluate(async () => {
    const { createFieldUpsample } = await import('/field-upsample.js')
    const device = await (await navigator.gpu.requestAdapter()).requestDevice()
    device.pushErrorScope('validation')
    const size = [2, 2]
    const format = 'rgba8unorm'
    const { RENDER_ATTACHMENT, COPY_SRC, TEXTURE_BINDING } = GPUTextureUsage
    const target = device.createTexture({ size, format, usage: RENDER_ATTACHMENT | COPY_SRC })
    const depth = device.createTexture({ size, format: 'depth32float', usage: RENDER_ATTACHMENT | TEXTURE_BINDING })
    const output = device.createBuffer({ size: 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    const sampler = createFieldUpsample(device, format)
    const encoder = device.createCommandEncoder()
    const scene = {
      colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 1, 1] }],
      depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 0, depthStoreOp: 'store' },
    }
    encoder.beginRenderPass(scene).end()
    const low = sampler.prepare(encoder, depth, ...size)
    // Supply one known field sample and its nearer reversed depth, independent of the ray marcher.
    const field = sampler.fieldPass(low)
    field.colorAttachments[0].clearValue = [0.25, 0, 0, 0.25]
    field.depthStencilAttachment.depthLoadOp = 'clear'
    field.depthStencilAttachment.depthClearValue = 0.5
    encoder.beginRenderPass(field).end()
    scene.colorAttachments[0].loadOp = 'load'
    scene.depthStencilAttachment.depthLoadOp = 'load'
    const pass = encoder.beginRenderPass(scene)
    sampler.composite(pass, low)
    pass.end()
    encoder.copyTextureToBuffer({ texture: target }, { buffer: output }, [1, 1])
    device.queue.submit([encoder.finish()])
    const error = await device.popErrorScope()
    if (error) throw Error(error.message)
    await output.mapAsync(GPUMapMode.READ)
    const rgba = [...new Uint8Array(output.getMappedRange())]
    device.destroy()
    return rgba
  })
  assert.deepEqual(pixel, [64, 0, 191, 255])
})
