// Verify real WebGPU frames from the local Pages build, without network access.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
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
    viewport: { width: 640, height: 400 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/*', (r) => {
    const { pathname } = new URL(r.request().url())
    if (
      !/^\/(docs\/studies\/titan-atlas\/(wharf\.html|thames\.js)|public\/london\/(map|context|night-use)\.json)$/.test(
        pathname,
      )
    )
      return r.abort()
    return r.fulfill({ path: fileURLToPath(new URL('../../..' + pathname, import.meta.url)) })
  })
  const wait = async (old = 0) => {
    await page.waitForFunction(
      (n) => window.wharf?.scene.stats.frames > n || !document.querySelector('#fallback').hidden,
      old,
    )
    assert.equal(
      await page.locator('#fallback').isVisible(),
      false,
      await page.locator('#status').textContent(),
    )
    await page.evaluate(() => wharf.scene.device.queue.onSubmittedWorkDone())
  }
  const change = async (action) => {
    const old = await page.evaluate(() => wharf.scene.stats.frames)
    await action()
    await wait(old)
  }
  const select = (name) => change(() => page.locator(`[data-value="${name}"]`).tap())
  const stats = () => page.evaluate(() => wharf.scene.stats)
  await page.goto(
    'https://study.test/docs/studies/titan-atlas/wharf.html?view=river&time=1.1&light=night&water=glass&tide=0.25',
  )
  await wait()
  console.log('Wharf', await stats())
  assert.equal((await stats()).level, 2.9)
  assert.equal((await stats()).core, 1576)
  assert.equal((await stats()).outer, 6013)
  assert.deepEqual((await stats()).fields, [36, 32, 32])
  // Sample the composited canvas at fixed time, away from the UI.
  const sample = async (y) => {
    const png = await page.screenshot({ clip: { x: 50, y, width: 540, height: 38 } })
    return page.evaluate(
      async (url) => {
        const img = new Image()
        img.src = url
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        const g = c.getContext('2d')
        g.drawImage(img, 0, 0)
        return Array.from(g.getImageData(0, 0, c.width, c.height).data)
      },
      'data:image/png;base64,' + png.toString('base64'),
    )
  }
  const delta = (a, b) => a.reduce((s, x, i) => s + Number(Math.abs(x - b[i]) > 8), 0) / (a.length * 0.75)
  const still = await sample(264)
  const skyline = await sample(128)
  await page.locator('#settings').tap()
  await select('chop')
  await page.keyboard.press('Escape')
  const water = await sample(264)
  const wind = delta(still, water)
  const buildings = delta(skyline, await sample(128))
  assert.ok(wind > 0.1 && buildings < 0.005, JSON.stringify({ wind, buildings }))
  await change(() =>
    page.locator('#tide').evaluate((el) => {
      el.value = '.75'
      el.dispatchEvent(new Event('input'))
    }),
  )
  assert.equal((await stats()).level, -2.4)
  const tide = delta(water, await sample(264))
  assert.ok(tide > 0.1)
  assert.equal((await stats()).skyUpdates, 1)
  await select('day')
  const sky = delta(skyline, await sample(128))
  assert.ok(sky > 0.5)
  assert.equal((await stats()).skyUpdates, 2)
  console.log('Fraction of RGB channels changing by >8/255', { wind, buildings, tide, sky })
  await change(() => page.setViewportSize({ width: 390, height: 720 }))
  for (const view of ['pier', 'fox', 'gull']) {
    await select(view)
    const hit = await page.evaluate(() => wharf.scene.probe())
    if (view !== 'pier') {
      console.log('Animal', hit)
      assert.equal(hit.actor.toLowerCase(), view)
      assert.ok(hit.range > 1 && hit.range < 1.6)
    }
  }
  assert.ok(
    await page.evaluate(() =>
      Array.from(document.querySelectorAll('footer button,header button')).every(
        (b) => b.getBoundingClientRect().right <= innerWidth && b.getBoundingClientRect().left >= 0,
      ),
    ),
  )
  assert.ok(
    await page.evaluate(() =>
      ['selectstart', 'gesturestart', 'contextmenu'].every(
        (name) =>
          !document
            .querySelector('button')
            .dispatchEvent(new Event(name, { bubbles: true, cancelable: true })),
      ),
    ),
  )
  await select('river')
  await page.locator('#settings').tap()
  const before = await page.evaluate(() => wharf.camera().f)
  assert.ok(
    await page.evaluate(() =>
      [110, 200].every((x) => document.elementFromPoint(x, 485).tagName === 'CANVAS'),
    ),
  )
  const session = await page.context().newCDPSession(page)
  const touch = (type, xs) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: xs.map((x, id) => ({ x, y: 485, id })) })
  await change(async () => {
    await touch('touchStart', [110, 200])
    await touch('touchMove', [76, 252])
    await touch('touchEnd', [])
  })
  assert.ok(await page.evaluate((f) => visualViewport.scale === 1 && wharf.camera().f < f, before))
  await page.locator('#settings').tap()
  await change(() => page.locator('#pause').tap())
  await page.locator('#pause').tap()
  await page.waitForFunction(() => wharf.state.paused)
  assert.ok(await page.evaluate(() => wharf.state.t > 1.1))
  assert.deepEqual(errors, [])
  console.log('Touch, zoom, playback and GPU error checks passed')
} finally {
  await browser.close()
}
