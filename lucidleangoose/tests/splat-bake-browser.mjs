// Run explicitly with node tests/splat-bake-browser.mjs. No server required.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: process.env.HARDWARE
    ? []
    : ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  const failures = []
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text().slice(0, 512))
  })
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.origin !== 'https://goose.test') return r.abort()
    if (u.pathname === '/')
      return r.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","cannon-es":"/node_modules/cannon-es/dist/cannon-es.js"}}</script>',
      })
    if (
      !/^\/(src\/engine|node_modules\/three|node_modules\/cannon-es)\/[a-zA-Z0-9_.\-/]+\.js$/.test(
        u.pathname,
      )
    )
      return r.abort()
    return r.fulfill({ path: resolve('.' + u.pathname), contentType: 'text/javascript' })
  })
  await page.goto('https://goose.test/')
  const output = await page.evaluate(
    async (puppy) => {
      const { createLucid } = await import('/src/engine/lucid.js')
      const { createSDF } = await import('/src/engine/sdf.js')
      const { bakeSplatScene } = await import('/src/engine/splat-bake.js')
      const { composeSplats } = await import('/src/engine/splat-library.js')
      const adapter = await navigator.gpu.requestAdapter()
      const device = await adapter.requestDevice()
      device.addEventListener('uncapturederror', (e) => console.error(e.error.message))
      const cases = [
        createSDF({ root: 'a', nodes: { a: { type: 'sphere', radius: 1, color: '#ff0000' } } }),
        createLucid({ title: 'Sphere', root: { type: 'sphere', params: { r: 1, color: [1, 0, 0] } } }),
        createLucid(puppy),
      ]
      const results = []
      for (const actor of cases) {
        const doc = await bakeSplatScene(actor, { device, resolution: 32 })
        const data = composeSplats(doc)
        results.push({
          name: doc.title,
          count: data.length / 14,
          finite: data.every(Number.isFinite),
          firstPixel: Array.from(data.slice(10, 13)),
        })
        actor.dispose()
      }
      device.destroy()
      return results
    },
    JSON.parse(readFileSync('public/lucid/scenes/creatures/puppy.json')),
  )
  console.log(output)
  assert.deepEqual(failures, [])
  for (const entry of output) assert.ok(entry.finite && entry.count > 200)
  for (const entry of output.slice(0, 2))
    assert.ok(entry.firstPixel[0] > 0.2 && entry.firstPixel[1] < 0.01 && entry.firstPixel[2] < 0.01)
} finally {
  await browser.close()
}
