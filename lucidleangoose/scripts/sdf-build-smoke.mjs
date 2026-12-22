// Check the committed app without contacting the network. The offline file
// must load from its one document request. Save both captures for inspection.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = fileURLToPath(new URL('../app', import.meta.url))
const captures = process.env.CAPTURES
if (captures) await mkdir(captures, { recursive: true })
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

// An empty scene can show the HUD before the first asynchronous readback.
// Check for a substantial warm area in this particular dragon scene.
function warmFraction(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data
  let n = 0
  for (let i = 0; i < d.length; i += 4) if (d[i] > d[i + 2] + 20 && d[i] > 80) n++
  return n / (w * h)
}

try {
  for (const renderer of ['webgpu', 'webgl2']) {
    const offline = renderer === 'webgpu'
    const errors = []
    const page = await browser.newPage({ viewport: { width: 640, height: 440 } })
    page.setDefaultTimeout(120000)
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200))
    })
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url())
      if (u.origin !== 'https://goose.test' || (offline && u.pathname !== '/')) {
        errors.push('Unexpected request ' + u.href.slice(0, 160))
        return route.abort()
      }
      const path = offline ? '/Lucid-Goose.html' : u.pathname === '/' ? '/index.html' : u.pathname
      return route.fulfill({ path: root + path })
    })
    await page.addInitScript({ content: 'window.warmFraction = ' + warmFraction.toString() })
    await page.goto('https://goose.test/?offscreen&renderer=' + renderer + '&fields=standard#dragon')
    await page.waitForFunction(
      () => window.ready && window.player?.view && document.getElementById('loading').hidden,
    )
    const mode = await page.evaluate(() => player.stage.fieldMode)
    assert.equal(mode, offline ? 'standard' : 'webgl2-bake')
    if (offline) {
      await page.waitForFunction(() => {
        const c = player.outputCanvas
        return c.width && c.height && window.warmFraction(c.getContext('2d'), c.width, c.height) > 0.01
      })
    }
    const shot = await page.screenshot(captures ? { path: captures + '/' + renderer + '.png' } : {})
    const fraction = await page.evaluate(async (base64) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + base64
      await img.decode()
      const ctx = new OffscreenCanvas(img.width, img.height).getContext('2d')
      ctx.drawImage(img, 0, 0)
      return window.warmFraction(ctx, img.width, img.height)
    }, shot.toString('base64'))
    assert.deepEqual(errors, [])
    assert.ok(fraction > 0.01, mode + ' screenshot appears empty')
    console.log(mode, (100 * fraction).toFixed(2) + '% warm pixels')
    await page.close()
  }
} finally {
  await browser.close()
}
