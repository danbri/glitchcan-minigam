// MERIDIAN_WEBGPU=1 node --test tests/atlas-city.test.js
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test(
  'Drift City hit distances, sky, retained points and orbital handover',
  {
    skip: process.env.MERIDIAN_WEBGPU !== '1',
  },
  async () => {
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
    try {
      const page = await browser.newPage()
      const modules = new Map()
      for (const name of ['atlas-city', 'atlas-surface', 'world-samples', 'depth'])
        modules.set('/' + name + '.js', new URL('../src/engine/' + name + '.js', import.meta.url))
      for (const name of ['three.module.js', 'three.core.js'])
        modules.set('/' + name, new URL(name, import.meta.resolve('three')))
      await page.route('https://city.test/**', async (route) => {
        const path = new URL(route.request().url()).pathname
        if (path === '/')
          return route.fulfill({
            contentType: 'text/html',
            body: '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>',
          })
        if (!modules.has(path)) return route.abort()
        return route.fulfill({ contentType: 'text/javascript', body: await readFile(modules.get(path)) })
      })
      await page.goto('https://city.test/')
      const result = await page.evaluate(async () => {
        const { atlasCity } = await import('/atlas-city.js')
        const { atlasSurface } = await import('/atlas-surface.js')
        const { PerspectiveCamera, WebGPUCoordinateSystem } = await import('three')
        const device = await (await navigator.gpu.requestAdapter()).requestDevice()
        device.pushErrorScope('validation')
        const cache = atlasSurface(device, 'rgba8unorm')
        const playerCamera = new PerspectiveCamera()
        playerCamera.coordinateSystem = WebGPUCoordinateSystem
        const city = atlasCity(device, cache, playerCamera)
        const usage = GPUTextureUsage
        const out = device.createTexture({
          size: [9, 9],
          format: 'rgba8unorm',
          usage: usage.RENDER_ATTACHMENT,
        })
        const history = device.createTexture({
          size: [3, 3],
          format: 'rgba16float',
          usage: usage.TEXTURE_BINDING | usage.COPY_DST,
        })
        // Half-float alpha marks the sky at upper left and 10 m everywhere else.
        const rgba = new Uint16Array(3 * 3 * 4)
        for (let i = 3; i < rgba.length; i += 4) rgba[i] = i === 3 ? 0x64b0 : 0x4900
        device.queue.writeTexture({ texture: history }, rgba, { bytesPerRow: 24 }, [3, 3])
        const u = new Float32Array(68)
        u.set([3, 3, 0, 0, 3, 4, 5, 0.72, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0])
        u.set([9, 9], 42)
        u.set([20, 30], 60)
        const ubuf = device.createBuffer({
          size: u.byteLength,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        })
        const draw = () => {
          device.queue.writeBuffer(ubuf, 0, u)
          city.begin(u, 0, 1)
          const enc = device.createCommandEncoder()
          city.resolve(enc, out, history, ubuf)
          device.queue.submit([enc.finish()])
        }
        draw()
        const sky = await cache.probe(0, 0)
        const side = await cache.probe(0.8, 0.5)
        cache.mode = 'points'
        u[4] += 2
        draw()
        const held = await cache.probe()
        cache.mode = 'survey'
        for (const x of [0, 0, 0.001, 1, 2, 3]) {
          u[4] = x
          draw()
        }
        cache.mode = 'trail'
        draw()
        const survey = { ...cache.stats, frozen: city.frozen }
        city.begin(null)
        const cleared = !city.active && !cache.held && !(await cache.probe())
        const error = (await device.popErrorScope())?.message
        city.dispose()
        cache.dispose()
        device.destroy()
        return { error, sky, side, held, cleared, survey, stats: cache.stats }
      })
      assert.equal(result.error, undefined)
      assert.equal(result.sky, null)
      assert.ok(Math.abs(result.side.range - 10) < 1e-4)
      assert.ok(result.side.point[2] > 35)
      assert.deepEqual(result.held.point.map(Math.round), [33, 4, 35])
      assert.equal(result.stats.captures, 7)
      assert.equal(result.stats.reused, 2)
      assert.equal(result.survey.slots, 3)
      assert.equal(result.survey.worldBytes, 3 * (81 * 16 + 128))
      assert.equal(result.survey.samples, 3 * 81)
      assert.ok(result.survey.frozen)
      assert.equal(result.stats.worldBytes, 0)
      assert.ok(result.cleared)
    } finally {
      await browser.close()
    }
  },
)
