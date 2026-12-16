import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { createFieldWGSL } from '../src/engine/wgsl.js'
import { fromLucid } from '../src/engine/sdf.js'
import pip from '../public/lucid/chunky.json' with { type: 'json' }

const pair = {
  root: 'blend',
  nodes: {
    blend: { type: 'smoothUnion', inputs: ['left', 'right'], k: 0.4 },
    left: { type: 'sphere', radius: 1, color: [1, 0, 0], position: [-1, 0, 0] },
    right: { type: 'sphere', radius: 1, color: [0, 0, 1], position: [1, 0, 0] },
  },
}

test('WGSL uses a selectable binding and mutable vec4-aligned data', () => {
  const f = createFieldWGSL(pair, { group: 1, binding: 4 })
  assert.match(f.code, /@group\(1\) @binding\(4\)/)
  assert.match(f.code, /array<vec4f, 9>/)
  assert.equal(f.data.byteLength, 9 * 16)
  const initial = f.data.slice()
  f.setNodes({ left: { radius: 2 } })
  assert.notDeepEqual(f.data, initial)
  assert.equal(f.distance(new Vector3(-1, 0, 0)), -2)
  assert.equal(f.code, createFieldWGSL(f.toGraph(), { group: 1, binding: 4 }).code)
})

test('shader source contains only compiler-controlled expressions', () => {
  const root = 'unusual id<>;'
  const f = createFieldWGSL({ root, nodes: { [root]: pair.nodes.left } })
  assert.ok(!f.code.includes(root))
  assert.throws(() => createFieldWGSL(pair, { binding: '1' }), /integer/)
  const robot = createFieldWGSL(fromLucid(pip))
  assert.ok(robot.code.includes(robot.expression))
  assert.ok(robot.data.byteLength < 16 * 1024)
})

// Opt in on a machine with Chromium. Intercept the small local module graph
// through Playwright so this test requires neither a server nor a network.
test(
  'WebGPU distances, colors, edits and ray hits agree with the graph',
  {
    skip: !process.env.MERIDIAN_WEBGPU,
  },
  async () => {
    const { chromium } = await import('playwright')
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    })
    try {
      const page = await browser.newPage()
      const errors = []
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      const files = [
        '/src/engine/wgsl.js',
        '/src/engine/depth.js',
        '/src/engine/sdf-graph.js',
        '/node_modules/three/build/three.module.js',
        '/node_modules/three/build/three.core.js',
      ]
      await page.route('**/*', async (route) => {
        const path = new URL(route.request().url()).pathname
        if (path === '/')
          return route.fulfill({
            contentType: 'text/html',
            body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>',
          })
        if (!files.includes(path)) return route.abort()
        const body = await readFile(new URL('..' + path, import.meta.url))
        return route.fulfill({ contentType: 'application/javascript', body })
      })
      await page.goto('http://localhost:5010/')
      const complex = {
        root: 'scene',
        nodes: {
          scene: {
            type: 'union',
            inputs: ['cut', 'ring', 'intersection'],
            scale: 1.3,
            rotation: [0.1, 0.4, 0.6],
          },
          cut: { type: 'subtract', inputs: ['block', 'bore'] },
          block: { type: 'box', size: [2, 3, 4], round: 0.17 },
          bore: { type: 'cylinder', radius: 0.52, height: 5 },
          ring: { type: 'torus', radius: 1, tube: 0.15, position: [-3, 1, 0] },
          intersection: { type: 'intersect', inputs: ['oval', 'leg'], position: [3, 0, 0] },
          oval: { type: 'ellipsoid', radii: [0.7, 1.8, 0.6] },
          leg: { type: 'capsule', radius: 0.6, height: 2 },
        },
      }
      const result = await page.evaluate(
        async ([pair, complex, robot]) => {
          const { Vector3, Matrix4 } = await import('three')
          const { createFieldWGSL, createFieldSampler, createFieldRenderer } =
            await import('/src/engine/wgsl.js')
          const adapter = await navigator.gpu?.requestAdapter()
          if (!adapter) throw new Error('No WebGPU adapter')
          const device = await adapter.requestDevice()
          const failures = []
          device.addEventListener('uncapturederror', (e) => failures.push(e.error.message))
          let maxError = 0
          for (const graph of [pair, complex, robot]) {
            const cpu = createFieldWGSL(graph)
            const gpu = await createFieldSampler(device, graph)
            const points = Array.from({ length: 257 }, (_, i) => [
              4 * Math.sin(i * 0.1),
              2 * Math.cos(i * 0.45),
              Math.sin(i * 0.72),
            ])
            const data = await gpu.sample(new Float32Array(points.flat()))
            if (data.length !== points.length * 4) throw new Error('GPU sample count')
            points.forEach((point, i) => {
              const d = cpu.distance(new Vector3(...point))
              maxError = Math.max(maxError, Math.abs(d - data[i * 4 + 3]))
            })
            gpu.dispose()
          }

          const sampler = await createFieldSampler(device, pair)
          const blend = [...(await sampler.sample([[0, 0, 0]]))]
          sampler.setNodes({ left: { radius: 2 } })
          const edited = [...(await sampler.sample([[-1, 0, 0]]))]
          sampler.dispose()

          // Link an independent GPU kernel against the same fragment/compute library.
          const f = createFieldWGSL({ root: 'left', nodes: pair.nodes })
          const module = device.createShaderModule({
            code:
              f.code +
              `
        @group(0) @binding(1) var<storage,read_write> out: array<vec4f>;
        @compute @workgroup_size(1)
        fn trace() {
          let rd = vec3f(0, 0, -1);
          out[0] = traceField(vec3f(-1,0,4), rd, 0, 10, 0.0001, 64u);
          out[1] = traceField(vec3f(9,0,4), rd, 0, 10, 0.0001, 64u);
          out[2] = vec4f(fieldNormal(vec3f(-1,0,1), 0.001), 0);
        }`,
          })
          const pipeline = await device.createComputePipelineAsync({
            layout: 'auto',
            compute: { module, entryPoint: 'trace' },
          })
          const uniform = device.createBuffer({
            size: f.data.byteLength,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
          })
          const output = device.createBuffer({
            size: 48,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
          })
          const read = device.createBuffer({
            size: 48,
            usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
          })
          device.queue.writeBuffer(uniform, 0, f.data)
          const group = device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [uniform, output].map((buffer, binding) => ({ binding, resource: { buffer } })),
          })
          const encoder = device.createCommandEncoder()
          const pass = encoder.beginComputePass()
          pass.setPipeline(pipeline)
          pass.setBindGroup(0, group)
          pass.dispatchWorkgroups(1)
          pass.end()
          encoder.copyBufferToBuffer(output, 0, read, 0, 48)
          device.queue.submit([encoder.finish()])
          await read.mapAsync(GPUMapMode.READ)
          const rays = [...new Float32Array(read.getMappedRange())]
          read.unmap()

          // The front of this red sphere projects to z=0.25 in WebGPU NDC.
          const renderer = await createFieldRenderer(
            device,
            {
              root: 's',
              nodes: { s: { type: 'sphere', radius: 1, color: [1, 0, 0] } },
            },
            // This check reads conventional depth (clear 0.3 passes, 0.2 fails).
            { format: 'rgba8unorm', depthFormat: 'depth24plus', reversedZ: false },
          )
          const color = device.createTexture({
            size: [9, 9],
            format: 'rgba8unorm',
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
          })
          const depth = device.createTexture({
            size: [9, 9],
            format: 'depth24plus',
            usage: GPUTextureUsage.RENDER_ATTACHMENT,
          })
          const pixels = []
          for (const depthClearValue of [0.3, 0.2]) {
            const cmd = device.createCommandEncoder()
            const draw = cmd.beginRenderPass({
              colorAttachments: [
                {
                  view: color.createView(),
                  loadOp: 'clear',
                  clearValue: [0, 1, 0, 1],
                  storeOp: 'store',
                },
              ],
              depthStencilAttachment: {
                view: depth.createView(),
                depthLoadOp: 'clear',
                depthClearValue,
                depthStoreOp: 'store',
              },
            })
            renderer.draw(draw, new Matrix4().makeScale(0.25, 0.25, 0.25).setPosition(0, 0, 0.5))
            draw.end()
            cmd.copyTextureToBuffer({ texture: color, origin: [4, 4] }, { buffer: read }, [1, 1])
            cmd.copyTextureToBuffer({ texture: color }, { buffer: read, offset: 4 }, [1, 1])
            device.queue.submit([cmd.finish()])
            await read.mapAsync(GPUMapMode.READ)
            pixels.push([...new Uint8Array(read.getMappedRange(), 0, 8)])
            read.unmap()
          }
          renderer.dispose()
          device.destroy()
          return { maxError, blend, edited, rays, pixels, failures, adapter: adapter.info.architecture }
        },
        [pair, complex, fromLucid(pip)],
      )
      assert.deepEqual([...errors, ...result.failures], [])
      assert.ok(result.maxError < 0.00001)
      assert.deepEqual(result.blend.slice(0, 3), [0.5, 0, 0.5])
      assert.ok(Math.abs(result.blend[3] + 0.1) < 0.00001)
      assert.deepEqual(result.edited, [1, 0, 0, -2])
      assert.deepEqual(result.rays, [1, 0, 0, 3, 0, 0, 0, -1, 0, 0, 1, 0])
      assert.ok(result.pixels[0][0] > 80)
      assert.deepEqual(result.pixels[0].slice(1), [0, 0, 255, 0, 255, 0, 255])
      assert.deepEqual(result.pixels[1], [0, 255, 0, 255, 0, 255, 0, 255])
      console.log('WebGPU adapter', result.adapter, 'maximum distance error', result.maxError)
    } finally {
      await browser.close()
    }
  },
)
