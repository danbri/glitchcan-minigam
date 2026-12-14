import test from 'node:test'
import assert from 'node:assert/strict'
import { assembleTitan } from '../scripts/expedition.mjs'
import { createPyramidPlan } from '../src/expedition/pyramid.js'

test(
  'Titan streamed building rows reproduce all nine levels of a full WebGPU terrain pyramid',
  { skip: process.env.MERIDIAN_WEBGPU !== '1' },
  async () => {
    const { chromium } = await import('playwright')
    const shaders = JSON.parse(assembleTitan().match(/^const shaders = (.*)$/m)[1])
    const code = ['common', 'scene', 'rooms-off', 'compact']
      .map((key) => shaders['wgsl-' + key])
      .join('')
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
    try {
      const page = await browser.newPage()
      await page.route('https://pyramid.test/', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<body>' }),
      )
      await page.goto('https://pyramid.test/')
      // Reuse one production plan with nonzero stream offsets. The first
      // batch straddles the torus seam; the second spans several parents.
      const seam = Array.from({ length: 12 }, (_, i) => [767 - i, i]).flat()
      const across = [
        255, 256, 511, 512, 7, 8, 63, 64, 127, 128, 383, 384, 15, 16, 31, 32, 95, 96, 191, 192, 447, 448,
        703, 704,
      ]
      const plan = createPyramidPlan()
      const order = []
      function batch(rows, peak, spike) {
        const start = order.length
        order.push(...rows)
        if (rows.length) plan.update(order, start, order.length)
        else plan.update()
        return { rows, peak, spike, table: Array.from(plan.rows), counts: Array.from(plan.counts) }
      }
      const batches = [
        batch([], 400),
        batch(seam, 901, 767),
        batch(across, 1401, 512),
        batch(across.toReversed(), 901),
        batch([767], 400),
      ]
      const results = await page.evaluate(checkPyramid, {
        code,
        batches,
        widths: Array.from(plan.widths),
        stride: plan.stride,
      })
      assert.deepEqual(
        results,
        batches.map(({ peak }) => Array(9).fill(peak)),
      )
    } finally {
      await browser.close()
    }
  },
)

async function checkPyramid({ code, batches, widths, stride }) {
  const device = await (await navigator.gpu.requestAdapter()).requestDevice()
  try {
    device.pushErrorScope('validation')
    const module = device.createShaderModule({ code })
    const N = 768,
      levels = 9,
      format = 'rgba32float'
    const T = GPUTextureUsage
    const texture = (usage, mipLevelCount = 1) =>
      device.createTexture({ format, usage, size: [N, N], mipLevelCount })
    const terrain = texture(T.TEXTURE_BINDING | T.COPY_DST)
    const buildings = texture(T.TEXTURE_BINDING | T.COPY_DST)
    const heights = new Float32Array(N * N * 4)
    let seed = 42
    const sample = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) / 65536 - 128
    for (let i = 0; i < heights.length; i++) heights[i] = sample()
    // The final cell samples both extrema via the wrapped terrain corners.
    heights.set([224, -200], 0)
    heights.set([-233, -222], heights.length - 4)
    const pitch = { bytesPerRow: N * 16 }
    device.queue.writeTexture({ texture: terrain }, heights, pitch, [N, N])
    for (let i = 0; i < heights.length; i += 4) heights[i] = sample() + 180
    heights[(320 * N + 42) * 4] = 400
    device.queue.writeTexture({ texture: buildings }, heights, pitch, [N, N])

    // Use the production entry points unchanged. The independent full build
    // gets an identity row mapping and workgroups derived from the dimensions.
    const [base, down] = await Promise.all(
      ['mipBase', 'mipDown'].map((entryPoint) =>
        device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint } }),
      ),
    )
    let bytes = 0
    const slices = Array.from({ length: levels }, (_, k) => {
      const n = N >> k,
        bytesPerRow = Math.ceil((n * 16) / 256) * 256,
        offset = bytes
      bytes += bytesPerRow * n
      return { n, bytesPerRow, offset }
    })
    const readback = device.createBuffer({
      size: 2 * bytes,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    const uniform = (size) =>
      device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    const identity = uniform(384)
    device.queue.writeBuffer(
      identity,
      0,
      Uint32Array.from({ length: 96 }, (_, i) => 8 * i),
    )
    const table = uniform(stride * levels * 4)
    function pyramid(reference) {
      const result = texture(T.TEXTURE_BINDING | T.STORAGE_BINDING | T.COPY_SRC, levels)
      const views = slices.map((_, baseMipLevel) =>
        result.createView({ baseMipLevel, mipLevelCount: 1 }),
      )
      const groups = views.map((resource, k) =>
        device.createBindGroup({
          layout: (k ? down : base).getBindGroupLayout(0),
          entries: [
            ...(k
              ? [{ binding: 17, resource: views[k - 1] }]
              : [
                  { binding: 13, resource: terrain.createView() },
                  { binding: 14, resource: buildings.createView() },
                ]),
            { binding: 18, resource },
            {
              binding: 19,
              resource: {
                buffer: reference ? identity : table,
                offset: reference ? 0 : k * stride * 4,
                size: 384,
              },
            },
          ],
        }),
      )
      return (encoder, counts) => {
        const pass = encoder.beginComputePass()
        for (const [k, { n }] of slices.entries()) {
          const full = Math.ceil(n / 8)
          pass.setPipeline(k ? down : base)
          pass.setBindGroup(0, groups[k])
          pass.dispatchWorkgroups(reference ? full : widths[k], reference ? full : counts[k])
        }
        pass.end()
        for (const [mipLevel, { n, offset, bytesPerRow }] of slices.entries())
          encoder.copyTextureToBuffer(
            { texture: result, mipLevel },
            { buffer: readback, bytesPerRow, offset: offset + (reference ? bytes : 0) },
            [n, n],
          )
      }
    }
    const incremental = pyramid(false),
      full = pyramid(true)
    const row = new Float32Array(N * 4),
      results = []
    for (const [batch, { rows, peak, spike, table: bands, counts }] of batches.entries()) {
      for (const y of rows) {
        for (let x = 0; x < N; x++) row[x * 4] = sample() + 180
        if (y === spike) row[759 * 4] = peak
        device.queue.writeTexture({ texture: buildings, origin: [0, y] }, row, pitch, [N, 1])
      }
      device.queue.writeBuffer(table, 0, new Uint32Array(bands))
      const enc = device.createCommandEncoder()
      incremental(enc, counts)
      full(enc, counts)
      device.queue.submit([enc.finish()])
      const error = await device.popErrorScope()
      if (error) throw Error(error.message)
      await readback.mapAsync(GPUMapMode.READ)
      const bits = new Uint32Array(readback.getMappedRange()),
        values = new Float32Array(bits.buffer)
      results.push(
        slices.map(({ n, bytesPerRow, offset }, k) => {
          let maximum = -Infinity
          for (let y = 0; y < n; y++) {
            const start = (offset + y * bytesPerRow) / 4
            for (let x = 0; x < n * 4; x++) {
              const i = start + x
              if (bits[i] !== bits[i + bytes / 4])
                throw Error(
                  'batch ' +
                    batch +
                    ', mip ' +
                    k +
                    ', texel ' +
                    (x >> 2) +
                    ',' +
                    y +
                    ', channel ' +
                    (x % 4) +
                    ' differs: ' +
                    values[i] +
                    ' vs ' +
                    values[i + bytes / 4],
                )
              if (x % 4 === 2) maximum = Math.max(maximum, values[i])
            }
          }
          const edge = (offset + (n - 1) * bytesPerRow) / 4 + (n - 1) * 4
          if (values[edge] !== 224 || values[edge + 1] !== -222)
            throw Error('Missing wrapped terrain extrema at mip ' + k)
          return maximum
        }),
      )
      readback.unmap()
      if (batch + 1 < batches.length) device.pushErrorScope('validation')
    }
    return results
  } finally {
    device.destroy()
  }
}
