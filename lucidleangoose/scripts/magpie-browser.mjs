// Built-site integration. Uses an isolated local origin and a software
// WebGPU adapter. Set MAGPIE_SHOTS to capture each scene and the inspector.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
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
    viewport: { width: 390, height: 740 },
    isMobile: true,
    hasTouch: true,
  })
  const origin = 'https://lg.test'
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    const path = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) return r.abort()
    return r.fulfill({ path })
  })
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 512))
      errors.push(m.text().slice(0, 512))
    }
  })
  const shot = async (id) => {
    if (!process.env.MAGPIE_SHOTS) return
    await page.evaluate(() => {
      player.paused = true
      player.scale = 1
      player.resize()
      player.stillFrame = null
    })
    await page.waitForFunction(() => !!player.stillFrame && !player.stage.busy, null, { timeout: 45000 })
    await page.screenshot({ path: process.env.MAGPIE_SHOTS + '-' + id + '.png' })
    await page.evaluate(() => {
      player.paused = false
      player.scale = null
      player.resize()
    })
  }
  await page.goto(origin + '/?offscreen&quality=lite#splats?view=critters')
  await page.waitForFunction(() => window.ready || !document.querySelector('#error')?.hidden, null, {
    timeout: 60000,
  })
  for (const view of ['critters', 'ghost', 'garden', 'chorus', 'sunbird']) {
    await page.waitForFunction(
      (view) =>
        window.player?.world?.studio?.scene.view === view &&
        document.querySelector('footer h1')?.textContent === player.world.studio.scene.title,
      view,
      { timeout: 45000 },
    )
    await page.waitForTimeout(650)
    const state = await page.evaluate(() => {
      const s = player.world.studio
      return {
        title: s.scene.title,
        count: s.motion().data.length / 14,
        finite: s.motion().data.every(Number.isFinite),
      }
    })
    console.log(view, state)
    assert.ok(state.count > 4000 && state.finite)
    await shot(view)
    if (view === 'critters') {
      await page.tap('#splat-gust')
      await page.tap('#splat-toggle')
      await shot('studio')
      await page.tap('#splat-talk')
      await page.tap('#splat-close')
    }
    if (view === 'chorus') {
      await page.tap('#splat-turn')
      assert.equal(await page.evaluate(() => player.world.studio.motion().speaker), 1)
    }
    if (view !== 'sunbird') await page.tap('#splat-next')
  }
  await page.tap('#splat-toggle')
  await page.selectOption('#splat-physics', '1')
  await page.tap('#splat-drop')
  await page.tap('#splat-kick')
  await page.tap('#splat-stop')
  await page.selectOption('#splat-mix', '1')
  await page.tap('#splat-append')
  await page.waitForFunction(() => player.world.studio.motion().critters.length === 8)
  await page.tap('#splat-undo')
  assert.equal(await page.evaluate(() => player.world.studio.motion().critters.length), 0)
  assert.ok(await page.isHidden('#error'), await page.textContent('#error'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
