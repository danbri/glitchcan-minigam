// Verify the avatar inspector against the built WebGPU viewer.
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
  page.setDefaultTimeout(30000)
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
  // Step the world manually to inspect goals independently of GPU throughput.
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
  const cases = {
    crumble: 'crumble',
    patrol: 'squibb',
    fox: 'fox',
    gull: 'gull',
    london: 'fox',
    frontier: 'swift-0',
    donkey: 'bramble',
    dragon: 'squibb',
  }
  await page.goto('https://lg.test/?offscreen#crumble?senses')
  for (const [slug, id] of Object.entries(cases)) {
    if (slug !== 'crumble') {
      await page.evaluate((slug) => {
        window.before = player.world
        location.hash = slug + '?senses'
      }, slug)
    }
    await page.waitForFunction(
      () => window.ready && window.player?.world && player.world !== window.before,
    )
    await page.evaluate(() => {
      document.querySelector('#loading').hidden = true
    })
    await page.waitForSelector('#agent-senses[open]')
    assert.equal(await page.inputValue('#agent-id'), id)
    const subjects = await page.evaluate(() => window.lucidGoose.world.controls.list())
    assert.equal(await page.locator('#agent-id option').count(), subjects.length)
    if (process.env.AGENT_SHOTS)
      await page.screenshot({ path: process.env.AGENT_SHOTS + '-' + slug + '.png' })
    for (const agent of subjects) {
      await page.selectOption('#agent-id', agent)
      const snap = await page.evaluate((id) => window.lucidGoose.world.controls.sense(id), agent)
      assert.equal(snap.agent, agent)
      assert.ok((await page.innerText('#agent-readings')).includes(snap.signals.state))
      if (snap.cue) assert.ok((await page.innerText('#agent-inputs')).includes(snap.cue))
      await page.tap('#agent-demo')
      const directed = await page.evaluate((agent) => {
        const { world } = player
        let data
        const stop = world.controls.observe(agent, (s) => (data = s), { hz: 4 })
        world.step(1 / 60)
        stop()
        return data
      }, agent)
      assert.equal(directed.mode, 'remote')
      assert.ok(directed.remainingMs > 0)
      await page.tap('#agent-demo')
      assert.equal(
        await page.evaluate((agent) => player.world.controls.status(agent).mode, agent),
        'local',
      )
    }
    if (slug === 'london') {
      await page.tap('#settingsPanel [data-close]')
      for (const width of [320, 360, 390, 420, 740, 800, 1000, 1200]) {
        await page.setViewportSize({ width, height: 664 })
        const box = await page.locator('#patrol-view').boundingBox()
        assert.ok(box.x + box.width <= width, 'Camera toggle clipped at ' + width + 'px')
      }
      await page.setViewportSize({ width: 390, height: 664 })
    }
    assert.deepEqual(errors, [])
    console.log(slug, subjects.join(', '), 'passed')
  }
} finally {
  await browser.close()
}
