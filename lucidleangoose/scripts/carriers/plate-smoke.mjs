// CHROMIUM=/usr/bin/chromium node scripts/carriers/plate-smoke.mjs [output directory]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const out = process.argv[2],
  errors = []
if (out) mkdirSync(out, { recursive: true })
const base = new URL('../../docs/studies/05-figures/', import.meta.url)
const server = process.env.PAGES
  ? null
  : await createServer({
      root: fileURLToPath(base),
      configFile: false,
      optimizeDeps: { noDiscovery: true },
      server: { host: '127.0.0.1', port: 0, watch: null, hmr: false },
    })
let browser
try {
  await server?.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const url =
    (server?.resolvedUrls.local[0] ??
      'https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/') +
    'landing.html'
  const page = await browser.newPage({ viewport: { width: 1280, height: 910 }, hasTouch: true })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(url)
  const plate = page.locator('#plate[data-ready="yes"]')
  await plate.waitFor({ timeout: 12000 })
  const value = async () => +(await page.inputValue('#frame'))
  const tap = async (id) => page.locator('#' + id).tap()
  assert.equal(await value(), 64)
  if (out) {
    await page.screenshot({ path: out + '/desktop.png', fullPage: true })
    await plate.screenshot({ path: out + '/landing.jpg', quality: 92, type: 'jpeg' })
  }
  await tap('back')
  assert.equal(await value(), 63)
  await tap('forward')
  assert.equal(await value(), 64)
  await tap('play')
  await page.waitForFunction(() => document.getElementById('frame').value > 67)
  await tap('play')
  await tap('peak')
  assert.equal(await value(), 64)
  await page.setViewportSize({ width: 390, height: 810 })
  await tap('brake')
  await page.locator('#frame').fill('54')
  assert.equal(new URL(page.url()).searchParams.get('mode'), 'brake')
  assert.equal(new URL(page.url()).searchParams.get('tick'), '54')
  await page.reload()
  await plate.waitFor()
  assert.equal(await value(), 54)
  assert.equal(await page.locator('#brake').getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => document.getElementById('plate').width === 1120)
  if (out) await page.screenshot({ path: out + '/narrow.png', fullPage: true })
  await tap('middle')
  const r = await plate.boundingBox()
  await page.touchscreen.tap(r.x + r.width * 0.5, r.y + 120)
  assert.ok(Math.abs((await value()) - 60) <= 1)
  await tap('peak')
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'overflow at ' + width,
    )
  }
  for (const file of ['landing.json', 'transfer.csv', 'plate']) {
    const source = page.locator(file === 'plate' ? '#save' : 'a[href="' + file + '"]')
    const [dl] = await Promise.all([page.waitForEvent('download'), source.tap()])
    const bytes = readFileSync(await dl.path())
    if (file !== 'plate') assert.ok(bytes.equals(readFileSync(new URL(file, base))))
    else {
      assert.equal(dl.suggestedFilename(), 'Lucid-Goose-landing-middle-64.png')
      assert.equal(bytes.readUInt32BE(0), 0x89504e47)
      if (out) await dl.saveAs(out + '/saved.png')
    }
    console.log(dl.suggestedFilename(), bytes.length)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server?.close()
}
