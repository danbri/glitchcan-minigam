// Run after npm run build. Inject only controller snapshots, and drive game
// time without the render loop so tests also cover low GPU frame rates.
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
  const page = await browser.newPage({ viewport: { width: 870, height: 540 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const origin = 'https://lg.test'
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    const path = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) return r.abort()
    return r.fulfill({ path })
  })
  await page.addInitScript(() => {
    let current
    Object.defineProperty(window, 'player', {
      get: () => current,
      set(p) {
        current = p
        p.frame = () => {}
      },
    })
    window.pad = {
      id: 'Oculus Touch (Right)',
      index: 1,
      mapping: 'xr-standard',
      connected: true,
      buttons: Array.from({ length: 6 }, () => ({ pressed: false })),
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [null, window.pad] })
    window.step = (frames) => {
      for (let i = 0; i < frames; i++) player.world.step(1 / 30)
      player.afterFrame(0, player)
    }
  })
  await page.goto(origin + '/?offscreen&quality=lite#rookstorm')
  await page.waitForFunction(() => window.ready && window.player?.world?.rooks?.duel, null, {
    timeout: 120000,
  })
  await page.evaluate(() => window.step(60))
  await page.waitForFunction(() => player.world.rooks.padStatus?.includes('4/5'))
  const press = async (...buttons) =>
    page.evaluate(async (pressed) => {
      window.pad.buttons.forEach((b, i) => (b.pressed = pressed.includes(i)))
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())))
      const g = player.world.rooks.duel
      return {
        charging: g.charging,
        ward: g.spells[0].ward,
        serial: g.castSerial,
        active: g.spells[0].active,
        power: g.spells[0].power,
      }
    }, buttons)
  assert.equal((await press(0, 1)).charging, false)
  assert.equal((await press()).ward, 0)
  assert.equal((await press(4)).charging, true)
  await page.click('#scene-picker')
  await press()
  await page.click('#close-scenes')
  const interrupted = await press()
  assert.ok(!interrupted.active && !interrupted.charging)
  assert.ok((await press(4)).charging)
  await page.evaluate(() => window.step(85))
  const blocked = await press(4, 5)
  assert.ok(blocked.charging && blocked.ward > 1)
  const thrown = await press()
  assert.equal(thrown.serial, interrupted.serial + 1)
  assert.ok(thrown.active && !thrown.charging && thrown.power > 0.95)
  assert.equal((await press()).serial, thrown.serial)
  await page.evaluate(() => {
    window.step(90)
    window.pad.mapping = 'standard'
    window.pad.id = 'Standard controller'
  })
  await press()
  assert.ok((await press(0)).charging)
  await page.evaluate(() => (window.pad.connected = false))
  assert.equal((await press()).charging, false)
  await page.keyboard.down('a')
  assert.equal(await page.evaluate(() => player.world.rooks.duel.charging), true)
  await page.keyboard.press('b')
  await page.keyboard.up('a')
  assert.equal((await press()).serial, thrown.serial + 1)
  assert.deepEqual(errors, [])
  console.log(
    '2D Touch A/B, modal cancellation, full-power cast, guard, standard controller, disconnect and keyboard passed',
  )
} finally {
  await browser.close()
}
