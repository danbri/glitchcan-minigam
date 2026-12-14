// Start Vite or serve the dist directory first. No hosted services are required.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: process.env.HARDWARE
    ? []
    : [
        '--enable-unsafe-webgpu',
        '--use-vulkan=swiftshader',
        '--enable-features=Vulkan',
        '--enable-unsafe-swiftshader',
        '--use-angle=swiftshader',
      ],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 640 } })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(60000)
  await page.goto((process.env.URL || 'http://localhost:3000/') + '#titan')
  const verify = async (name) => {
    await page.waitForFunction(
      (title) =>
        window.ready &&
        document.querySelector('h1').textContent === title &&
        document.querySelector('#loading').hidden,
      name,
    )
    assert.equal(await page.locator('#error').isVisible(), false)
    assert.deepEqual(errors, [])
  }
  const selectScene = async (name) => {
    await page.click('#scene-picker')
    const library = page.locator('#scene-library')
    await library.waitFor({ state: 'visible' })
    await library.locator('#worlds').getByRole('button', { name, exact: true }).click()
    await library.waitFor({ state: 'hidden' })
  }
  for (const [i, name] of ['Kraken Mare', 'Docklands', 'Whale Sound', 'Pip'].entries()) {
    if (i) await selectScene(name)
    await verify(name)
    assert.equal(await page.getAttribute('#worlds > button[aria-current=true]', 'aria-label'), name)
    const stats = await page.evaluate(
      async (seconds) => {
        const p = window.player
        const start = performance.now()
        const original = p.afterFrame
        const result = await new Promise((resolve) => {
          let frames = 0,
            begin
          p.afterFrame = (dt, player) => {
            original(dt, player)
            const now = performance.now()
            if (now - start < seconds * 1000) return
            if (!begin) {
              begin = now
              return
            }
            frames++
            if (now - begin >= seconds * 1000)
              resolve({
                fps: +((1000 * frames) / (now - begin)).toFixed(1),
                scale: +(p.outputCanvas.width / p.canvas.clientWidth).toFixed(2),
                layers: Array.from(p.world.layers.keys()),
              })
          }
        })
        p.afterFrame = original
        return result
      },
      Number(process.env.SECONDS_PER_PHASE || 3),
    )
    console.log(name, JSON.stringify(stats))
    if (process.env.CAPTURES) await page.screenshot({ path: process.env.CAPTURES + '/' + i + '.png' })
    if (!i) {
      await page.click('#play')
      const now = await page.evaluate(() => player.world.time)
      await page.click('#layers')
      const labels = page.locator('#layerPanel #labels')
      await labels.click()
      assert.equal(await labels.getAttribute('aria-pressed'), 'true')
      await page.locator('#layerList [data-layer="terrain"] input[type=checkbox]').uncheck()
      assert.equal(await page.evaluate(() => player.world.objects.get('terrain').visible), false)
      assert.equal(await page.evaluate(() => player.world.time), now)
      await page.keyboard.press('Escape')
      await page.click('#play')
      await page.click('#layers')
      await labels.click()
      assert.equal(await labels.getAttribute('aria-pressed'), 'false')
      await page.keyboard.press('Escape')
      await page.click('#settings')
      assert.equal(
        await page.isVisible('#settingsPanel #fullscreen'),
        await page.evaluate(() => document.fullscreenEnabled),
      )
      await page.keyboard.press('Escape')
      await page.click('#speed')
      await page.click('#speeds button:first-child')
      assert.equal(await page.evaluate(() => player.speed), 0.25)
      await page.click('#speed')
      await page.locator('#speeds button').nth(2).click()
      await page.mouse.move(550, 300)
      await page.mouse.down()
      await page.mouse.move(600, 300, { steps: 3 })
      await page.mouse.up()
      assert.ok(await page.evaluate(() => Math.abs(player.camera.position.x) > 1))
      await page.click('#reset')
      assert.ok(await page.evaluate(() => Math.abs(player.camera.position.x) < 0.001))
    }
  }
  await page.click('#layers')
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#exports button')])
  assert.equal(download.suggestedFilename(), 'probe.sdf.json')
  await page.setInputFiles('#asset', {
    name: 'pose.json',
    mimeType: 'application/json',
    buffer: await (await import('node:fs/promises')).readFile(await download.path()),
  })
  await verify('pose.json')
  await page.click('#layers')
  await page.click('#example')
  await verify('mobile.json')
  assert.equal(await page.evaluate(() => player.world.physics.world.constraints.length), 2)
  for (const name of ['lucid/chunky.json', 'titan/voyager.glb']) {
    await page.setInputFiles('#asset', fileURLToPath(new URL('../public/' + name, import.meta.url)))
    await verify(name.split('/').at(-1))
    console.log('Loaded', name)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await selectScene('Kraken Mare')
  await verify('Kraken Mare')
  assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
  assert.deepEqual(errors, [])
  console.log('Controls, mobile switch and asset imports passed')
} finally {
  await browser.close()
}
