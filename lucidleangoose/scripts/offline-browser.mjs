// CHROMIUM=/usr/bin/chromium node scripts/offline-browser.mjs app/Lucid-Goose.html [room ...]
// Serve exactly the document in an offline context. This tests that the
// packed JavaScript can load room fields without any neighbouring files.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

const [, , filename, ...rooms] = process.argv
if (!filename) throw Error('Give the path to Lucid-Goose.html')
const file = resolve(filename)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader',
    '--enable-features=Vulkan', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  for (const id of rooms.length ? rooms : ['cold_tap']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 400 }, offline: true })
    const errors = [], missing = new Set()
    page.on('pageerror', e => errors.push(e.message))
    const url = 'https://goose.test/Lucid-Goose.html?offscreen&tier=lite'
    await page.route(/^https?:/, r => {
      const req = r.request()
      if (req.url() === url && req.isNavigationRequest()) return r.fulfill({ path: file, contentType: 'text/html' })
      missing.add(req.url().slice(0, 200))
      return r.abort()
    })
    try {
      await page.goto(url + '#titancity?place=' + encodeURIComponent(id), { waitUntil: 'commit', timeout: 90000 })
      await page.waitForFunction(id => window.ready &&
        window.player?.world?.titanCity?.stats().rooms.loaded.includes(id) &&
        window.player.stage.timing.channel('page').submit.summary()?.n >= 2,
      id, { timeout: 150000, polling: 500 })
      const result = await page.evaluate(id => {
        const room = window.player.world.scene.getObjectByName('Room ' + id)
        const light = room?.userData.fieldLight?.()
        return { id, online: navigator.onLine, shapes: room?.children.find(c => c.program)?.program.count,
          lit: light?.beacon.power > 0 && light?.flame.power > 0,
          frames: window.player.stage.timing.channel('page').submit.summary().n }
      }, id)
      console.log(result)
      assert.ok(!result.online && result.shapes > 10 && result.lit)
    } finally {
      await page.close()
      assert.deepEqual([...missing], [], 'Unexpected network requests ' + [...missing].join(', '))
      assert.deepEqual(errors, [])
    }
  }
} finally {
  await browser.close()
}
