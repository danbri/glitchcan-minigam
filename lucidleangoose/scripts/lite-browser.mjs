// Run after building dist. SITE_ROOT can point at the packaged site instead.
// The first WebGPU frame is real. Hold back the next one so even a slow GPU
// cannot be the timer that drives the Lite suggestion or its controls.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
const origin = 'https://lg.test'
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

function holdGPU() {
  let current
  const probe = (window.probe = { draws: 0 })
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(p) {
      current = p
      let stage
      Object.defineProperty(p, 'stage', {
        get: () => stage,
        set(real) {
          stage = new Proxy(real, {
            get(target, key) {
              if (key === 'busy' && probe.draws) return true
              if (key === 'render')
                return (...args) => {
                  target.render(...args)
                  probe.draws++
                  probe.world = p.world
                  probe.ready = () => !target.busy
                }
              return target[key]
            },
          })
        },
      })
    },
  })
}
async function check(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const path = resolve(
      root,
      u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname.slice(1)),
    )
    if (u.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) return r.abort()
    return r.fulfill({ path })
  })
  await page.addInitScript(holdGPU)
  await page.goto(origin + '/?offscreen#rig')
  await page.waitForFunction(
    () => window.ready && probe.ready?.() && document.querySelector('#loading').hidden,
    null,
    { timeout: 120000 },
  )
  async function selected(lite) {
    assert.equal(await page.inputValue('#resolution'), lite ? 'lite' : 'auto')
    assert.equal(await page.getAttribute('#lite-toggle', 'aria-pressed'), String(lite))
    const url = new URL(page.url())
    assert.equal(url.hash, '#rig')
    assert.ok(url.searchParams.has('offscreen'))
    assert.equal(url.searchParams.get('quality'), lite ? 'lite' : null)
    assert.ok(await page.evaluate(() => probe.draws === 1 && player.world === probe.world))
  }
  async function visible(...buttons) {
    for (const selector of buttons) {
      const ok = await page.locator(selector).evaluate((el) => {
        const { left, right, top, bottom, width, height } = el.getBoundingClientRect()
        return (
          width > 0 &&
          height > 0 &&
          left >= 0 &&
          right <= innerWidth &&
          top >= 0 &&
          bottom <= innerHeight &&
          el.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))
        )
      })
      assert.ok(
        ok,
        selector + ' must be visible and reachable at ' + JSON.stringify(page.viewportSize()),
      )
    }
  }
  const capture = async (name) => {
    if (process.env.LITE_SHOTS)
      await page.screenshot({ path: process.env.LITE_SHOTS + '-' + name + '.png' })
  }
  await selected(false)
  const prompt = page.locator('#lite-prompt')
  await Promise.all([prompt.waitFor({ state: 'visible', timeout: 15000 }), page.waitForTimeout(4100)])
  await visible('#lite-toggle', '#lite-accept', '#lite-dismiss')
  await capture('slow-' + width)
  await page.tap(width === 390 ? '#lite-accept' : '#lite-dismiss')
  await prompt.waitFor({ state: 'hidden' })
  await selected(width === 390)
  if (width === 390) {
    await page.tap('#lite-toggle')
    await selected(false)
    await page.tap('#lite-toggle')
    await selected(true)
    await page.tap('#settings')
    await page.selectOption('#resolution', 'auto')
    await selected(false)
    await page.uncheck('#counter')
    await page.tap('#settingsPanel [data-close]')
    assert.ok(!(await page.isVisible('#meter')))
    await visible('#lite-toggle')
    await page.tap('#lite-toggle')
    await selected(true)
    await page.setViewportSize({ width: 1152, height: 720 })
    await visible('#lite-toggle', '#settings')
    await capture('desktop')
    await page.click('#lite-toggle')
    await selected(false)
  } else {
    await page.waitForTimeout(500)
    assert.ok(!(await prompt.isVisible()), 'Dismissed prompt immediately returned')
  }
  assert.deepEqual(errors, [])
  assert.ok(!(await page.isVisible('#error')))
  await page.close()
}
try {
  await check(390, 664)
  await check(320, 568)
  console.log(
    'Lite suggestion, acceptance, dismissal, toolbar and settings passed during a blocked GPU queue',
  )
} finally {
  await browser.close()
}
