// Verify the mobile creature editors against the built WebGPU viewer.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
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
    viewport: { width: 390, height: 664 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(120000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 600))
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const path = resolve(
      root,
      u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname.slice(1)),
    )
    if (u.origin !== 'https://lg.test' || !path.startsWith(root + sep) || !existsSync(path))
      return r.abort()
    return r.fulfill({ path })
  })
  // Only the editor needs to render during this test.
  await page.addInitScript(() => {
    let current
    Object.defineProperty(window, 'player', {
      get() {
        return current
      },
      set(x) {
        current = x
        x.paused = true
        x.frame = () => {}
      },
    })
  })
  await page.goto('https://lg.test/?offscreen#dragon?nodes=map')
  await page.waitForSelector('#node-map-search')
  assert.ok((await page.locator('.ne-map-row').count()) >= 3)
  if (process.env.CREATURE_SHOTS) {
    await page.waitForFunction(() => document.querySelector('#node-fps').textContent.includes('FPS'))
    await page.screenshot({ path: process.env.CREATURE_SHOTS + '-map.png' })
  }
  await page.fill('#node-map-search', 'Skull')
  await page.tap('.ne-map-row[data-id="/defs/Skull"] .ne-map-open')
  await page.waitForSelector('.ne-node[data-node="/defs/Skull"]')
  if (process.env.CREATURE_SHOTS)
    await page.screenshot({ path: process.env.CREATURE_SHOTS + '-graph.png' })
  await page.tap('#node-map')
  await page.waitForSelector('.ne-map-row[data-id="/defs/Skull"][aria-current]')
  await page.tap('#node-map-collapse')
  await page.tap('#node-graph')
  await page.waitForSelector('.ne-node[data-node="/defs/Skull"]')
  await page.tap('#node-close')
  // Navigate immediately to exercise the asynchronous dialog close.
  console.log('Map, Skull search, Graph and return to selection passed')
  for (const slug of ['dragon', 'crumble', 'fox', 'gull']) {
    const route =
      slug + (slug === 'dragon' ? '?nodes=instinct' : slug === 'crumble' ? '?nodes=map' : '?nodes')
    console.log('Checking', route)
    await page.goto('https://lg.test/?offscreen#' + route)
    await page.waitForSelector('#node-editor[open], #error:not([hidden])', { timeout: 30000 })
    assert.ok(await page.isHidden('#error'), await page.textContent('#error'))
    if (slug === 'dragon') {
      assert.equal(await page.getAttribute('#node-instinct', 'aria-pressed'), 'true')
      assert.equal(await page.locator('.ne-node .ne-signal').count(), 9)
      await page.tap('#node-cast')
      await page.waitForFunction(
        () =>
          Number(document.querySelector('[data-node="/rig/derived/fury"] .ne-signal')?.textContent) >
          0.4,
      )
      console.log('Lure triggered', await page.textContent('.ne-context'))
    } else {
      await page.waitForFunction(() => document.querySelector('#node-fps').textContent.includes('FPS'))
      assert.equal(
        await page.textContent('#node-animal-cue'),
        { fox: 'Rustle', gull: 'Swoop', crumble: 'Stomp' }[slug],
      )
      if (slug === 'crumble') {
        await page.waitForSelector('#node-map-search')
        await page.fill('#node-map-search', 'Furnace')
        await page.tap('.ne-map-row[data-id="/defs/Furnace"] .ne-map-open')
        await page.waitForSelector('.ne-node[data-node="/defs/Furnace"]')
      }
      await page.tap('#node-animal-cue')
      await page.waitForTimeout(450)
    }
    if (process.env.CREATURE_SHOTS)
      await page.screenshot({ path: process.env.CREATURE_SHOTS + '-' + slug + '.png' })
    assert.deepEqual(errors, [])
    assert.ok(!(await page.locator('.ne-report').isVisible()))
    if (slug !== 'dragon') {
      await page.tap('#node-body')
      assert.equal(await page.getAttribute('#node-body', 'aria-pressed'), 'true')
      assert.ok(!(await page.locator('#node-animal-cue').isVisible()))
      await page.tap('#node-motion')
    }
    await page.tap('#node-apply')
    await page.waitForSelector('#node-editor', { state: 'detached' })
    assert.equal(await page.evaluate(() => player.world.character.getGraph().meridianWorld), slug)
    console.log(route, 'applied')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
