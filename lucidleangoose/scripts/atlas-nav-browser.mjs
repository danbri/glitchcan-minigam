// Walk the integrated shell on a portrait viewport. Real draws are also
// checked by atlas-player-browser.mjs and atlas-catalog-browser.mjs.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { multiversePlaces } from '../src/multiverse.js'
import { catalog } from '../src/catalog.js'
const root = resolve(process.env.SITE_ROOT || 'dist')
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
  const page = await browser.newPage({
    viewport: { width: 390, height: 760 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const path = resolve(root, decodeURIComponent(u.pathname.slice(1)))
    if (u.origin !== 'https://atlas.test' || !path.startsWith(root + sep) || !existsSync(path)) {
      errors.push(u.href.slice(0, 180))
      return r.abort()
    }
    return r.fulfill({ path })
  })
  await page.addInitScript(() => {
    let value
    Object.defineProperty(window, 'player', {
      get: () => value,
      set(p) {
        value = p
        p.paused = true
        p.scale = 0.48
      },
    })
  })
  page.setDefaultTimeout(180000)
  await page.goto('https://atlas.test/index.html?offscreen&renderer=webgpu#multiverse')
  await page.waitForSelector('.mv-marker')
  const worlds = await page
    .locator('#worlds img')
    .evaluateAll((imgs) => imgs.map((img) => ({ id: img.src.split('/').pop().split('.')[0] })))
  assert.equal(worlds.length, 16)
  assert.equal(new Set(worlds.map((w) => w.id)).size, worlds.length)
  const list = async (vars) => multiversePlaces(worlds, catalog, undefined, vars).places
  const places = await list({})
  const opened = await list({ ready_for_wizards: true, rooftop_stand: true })
  const old = multiversePlaces(
    worlds.filter((w) => !['thames', 'orchid', 'atlas'].includes(w.id)),
    catalog,
    undefined,
    {},
  ).places
  for (const p of old)
    assert.ok(
      places.some((q) => q.id === p.id && q.link === p.link),
      p.id,
    )
  assert.equal(places.length, old.length + 3)
  console.log({
    worlds: worlds.length,
    preserved: old.length,
    places: places.length,
    gatesOpen: opened.length,
  })
  await page.evaluate(() => window.lucidGoose.map.showSite('canary-wharf'))
  await page.locator('.mv-place[aria-label^="Go to Tidal Thames"]').click()
  for (const [id, title, view] of [
    ['thames', 'Tidal Thames', 'fox'],
    ['orchid', 'Orchid Walk', 'ana'],
    ['atlas', 'Titan Atlas', 'orbit'],
  ]) {
    if (id !== 'thames') {
      await page.tap('#scene-picker')
      await page.tap('#worlds button[aria-label="' + title + '"]')
    }
    const ready = async () =>
      page.waitForFunction(
        (k) =>
          !document.querySelector('#error').hidden ||
          (window.ready &&
            player.world?.atlas?.id === k &&
            player.world.renderedBy === 'webgpu' &&
            !player.stage.pending),
        id,
      )
    await ready()
    assert.equal(await page.isVisible('#error'), false)
    await page.tap('#settings')
    await page.evaluate(() => {
      window.before = player.world
      window.count = lucidGoose.atlas.stats.captures
    })
    await page.selectOption('#atlas-view', view)
    if (id === 'thames') await page.selectOption('#atlas-water', '1')
    await page.waitForFunction(
      () => lucidGoose.atlas.stats.captures > window.count && !player.stage.pending,
    )
    assert.equal(await page.evaluate(() => player.world === window.before), true)
    assert.equal(await page.evaluate(() => player.world.atlas.view), view)
    assert.ok(page.url().includes('view=' + view))
    await page.selectOption('#atlas-mode', 'points')
    await page.waitForFunction(() => player.stage.atlas.held && lucidGoose.atlas.stats.mode === 'points')
    await page.tap('#settingsPanel [data-close]')
    await page.tap('#atlas-return')
    await page.waitForFunction(() => lucidGoose.atlas.stats.mode === 'live')
    if (process.env.CAPTURE)
      await page.screenshot({ path: resolve(process.env.CAPTURE, id + '-mobile.png') })
    console.log('Touch', page.url())
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
