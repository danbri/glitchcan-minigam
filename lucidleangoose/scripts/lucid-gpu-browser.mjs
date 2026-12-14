// Offline checks of original Lucid documents through the normal file loader,
// running simulation and native WebGPU renderer. No web server or network.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { catalog } from '../src/catalog.js'

const base = fileURLToPath(new URL('..', import.meta.url))
const filter = process.env.FILTER ? new RegExp(process.env.FILTER) : null
const entries = catalog.filter((e) => !filter || filter.test(e.path))
const width = Number(process.env.WIDTH) || 192
const height = Math.round((width * 5) / 8)
const output = process.env.RESULTS || (!filter && path.join(base, 'WEBGPU-RESULTS.csv'))
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: process.env.HARDWARE
    ? []
    : ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const failures = [],
  rows = []
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text().slice(0, 1024))
  })
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url())
    if (u.origin !== 'https://meridian.test') return route.abort()
    if (u.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<script type="importmap">{"imports":{"cannon-es":"/node_modules/cannon-es/dist/cannon-es.js","three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>`,
      })
    if (
      !/^\/(src\/engine|node_modules\/three|node_modules\/cannon-es)\/[a-zA-Z0-9_\-./]+\.js$/.test(
        u.pathname,
      )
    )
      return route.abort()
    return route.fulfill({ path: path.join(base, u.pathname), contentType: 'text/javascript' })
  })
  await page.goto('https://meridian.test/')
  const adapterName = await page.evaluate(
    async ([width, height]) => {
      const T = await import('three')
      const { World } = await import('/src/engine/world.js')
      const { openFile } = await import('/src/engine/import.js')
      const { createLucidGPU } = await import('/src/engine/gpu-lucid.js')
      const { DEPTH_CLEAR, DEPTH_FORMAT, reverseDepth } = await import('/src/engine/depth.js')
      const adapter = await navigator.gpu?.requestAdapter()
      if (!adapter) throw Error('A WebGPU adapter is required')
      const device = await adapter.requestDevice()
      device.addEventListener('uncapturederror', (e) => console.error(e.error.message))
      const format = 'rgba8unorm',
        depthFormat = DEPTH_FORMAT
      const gpu = createLucidGPU(device, format, depthFormat)
      const size = [width, height]
      const target = device.createTexture({
        size,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      })
      const depth = device.createTexture({
        size,
        format: depthFormat,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      })
      const pitch = Math.ceil(width / 64) * 256
      const copy = device.createBuffer({
        size: pitch * height,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })
      async function draw(world, vp) {
        const enc = device.createCommandEncoder()
        const pass = enc.beginRenderPass({
          colorAttachments: [
            {
              view: target.createView(),
              loadOp: 'clear',
              storeOp: 'store',
              clearValue: [0.04, 0.065, 0.12, 1],
            },
          ],
          depthStencilAttachment: {
            view: depth.createView(),
            depthClearValue: DEPTH_CLEAR,
            depthLoadOp: 'clear',
            depthStoreOp: 'store',
          },
        })
        gpu.draw(pass, world, { vp })
        pass.end()
        enc.copyTextureToBuffer({ texture: target }, { buffer: copy, bytesPerRow: pitch }, size)
        device.queue.submit([enc.finish()])
        await copy.mapAsync(GPUMapMode.READ)
        const bytes = new Uint8Array(copy.getMappedRange())
        const pixels = new Uint8Array(width * height * 4)
        for (let y = 0; y < height; y++)
          pixels.set(bytes.subarray(y * pitch, y * pitch + width * 4), y * width * 4)
        copy.unmap()
        return pixels
      }
      function difference(a, b) {
        let count = 0
        for (let i = 0; i < a.length; i += 4) {
          const delta =
            Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
          if (delta > 6) count++
        }
        return count
      }
      window.check = async (name, json) => {
        const world = new World()
        device.pushErrorScope('validation')
        try {
          const view = await openFile(world, new File([json], name))
          const camera = new T.PerspectiveCamera(view.fov, width / height, view.near, view.far)
          camera.coordinateSystem = T.WebGPUCoordinateSystem
          camera.position.fromArray(view.camera)
          camera.lookAt(...view.target)
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld(true)
          const vp = new T.Matrix4().multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse)
          const mesh = world.objects.get('sdf')
          world.step(0)
          mesh.visible = false
          const bg = await draw(world, vp)
          mesh.visible = true
          const first = await draw(world, vp)
          for (let i = 0; i < 43; i++) world.step(1 / 60)
          const second = await draw(world, vp)
          return {
            visibleFirst: difference(bg, first),
            visibleSecond: difference(bg, second),
            animated: mesh.lucidAnimated,
            changed: difference(first, second),
          }
        } finally {
          world.dispose()
          const error = await device.popErrorScope()
          if (error) throw Error(error.message)
        }
      }
      return adapter.info?.architecture || adapter.info?.vendor || 'unknown'
    },
    [width, height],
  )
  console.log('WebGPU', adapterName, width + '×' + height)
  for (const entry of entries) {
    const json = readFileSync(path.join(base, 'public/lucid/scenes', entry.path), 'utf8')
    try {
      const record = await page.evaluate(([name, json]) => window.check(name, json), [entry.path, json])
      if (!record.visibleFirst || !record.visibleSecond) failures.push(entry.path + ' empty render')
      // A torus about Y is invariant under Y rotation.
      if (record.animated && !record.changed && entry.slug !== 'tut/rotation-methods')
        failures.push(entry.path + ' animation produced identical frames')
      if (!record.animated && record.changed) failures.push(entry.path + ' changed while static')
      const coverage = ((100 * record.visibleFirst) / (width * height)).toFixed(2)
      rows.push({
        path: entry.path,
        title: entry.title,
        adapter: adapterName,
        width,
        height,
        coveragePercent: coverage,
        ...record,
      })
      console.log(rows.length, entry.path, coverage + '%', record.changed, 'pixels changed')
    } catch (e) {
      failures.push(entry.path + ' ' + e.message)
      console.error(entry.path, e.message)
    }
  }
} finally {
  await browser.close()
}
if (!filter && (rows.length !== 72 || rows.filter((r) => r.animated).length !== 30))
  failures.push('Unexpected scene or animation count')
if (!rows.length) failures.push('No scenes tested')
if (failures.length) throw Error(failures.join('\n'))
if (output) {
  const quote = (v) => '"' + String(v).replaceAll('"', '""') + '"'
  const table = [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))]
  writeFileSync(output, table.map((row) => row.map(quote).join(',')).join('\r\n') + '\r\n')
}
console.log(rows.length, 'rendered,', rows.filter((r) => r.changed).length, 'changed after stepping.')
