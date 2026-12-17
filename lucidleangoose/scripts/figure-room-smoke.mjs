// Run from lucidleangoose. The small raster tests the interface and field
// changes on software WebGPU. It gives no frame-time or device qualification.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'

const compare = process.argv.includes('--capture-posture')
const capture = compare || process.argv.includes('--capture-hold')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'],
})
const page = await browser.newPage({ viewport: { width: 390, height: 830 } })
const errors = []
page.on('pageerror', e => errors.push(String(e)))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.route('**/*', route => {
  const path = new URL(route.request().url()).pathname
  if (!/^\/[a-z-]+\.(html|png|jpg|js|json|mp4)$/.test(path)) return route.abort()
  return route.fulfill({ path: fileURLToPath(new URL('../docs/studies/05-figures' + path, import.meta.url)) })
})
async function open(query) {
  await page.goto('https://lucid.test/studio.html?' + query + '&offscreen')
  await page.evaluate(size => { const canvas = document.querySelector('canvas'); canvas.width = canvas.height = size }, capture ? 800 : 144)
  await page.click('#start')
  await page.waitForSelector('#display:visible', { timeout: 45000 })
  await page.waitForFunction(() => document.querySelector('#status').textContent.includes('·'))
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}
async function plates(width) {
  await page.setViewportSize({ width, height: 900 })
  // A hash change alone preserves the other viewport's slider state.
  await page.goto('about:blank')
  await page.goto('https://lucid.test/index.html#shoulders')
  for (const name of ['skeleton', 'muscle']) {
    await page.click('[data-back="' + name + '"]')
    assert.equal(await page.getAttribute('#backStudio', 'href'), 'studio.html?view=' + name + '&focus=back')
    await page.locator('#backOverlay').evaluate(img => img.decode())
    assert.equal(await page.getAttribute('#backOverlay', 'src'), 'back-' + name + '.png')
    if (name === 'skeleton' && process.argv.includes('--capture-plates')) {
      await page.locator('#shoulders').screenshot({ path: '/tmp/lucid-shoulders-' + width + '.png' })
    }
    await page.locator('#backRange').press('End')
    assert.equal(await page.textContent('#backNumber'), '100%')
    await page.locator('#backRange').press('Home')
    assert.equal(await page.textContent('#backNumber'), '0%')
    assert.equal(await page.inputValue('#range'), '0')
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await page.click('[data-layer="fat"]')
  // hashchange selects the new layer and resets its slider asynchronously.
  await page.waitForSelector('[data-layer="fat"][aria-pressed="true"]')
  await page.locator('#range').press('End')
  assert.equal(await page.textContent('output[for="range"]'), '100%')
  assert.equal(await page.textContent('#backNumber'), '0%')
  await page.click('a[href="#proportions"]')
  for (const layer of ['skeleton', 'muscle', 'fat', 'surface']) {
    const button = page.locator('[data-group="' + layer + '"]')
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    const file = layer === 'surface' ? 'proportions.png' : 'proportions-' + layer + '.png'
    assert.equal(await page.getAttribute('#groupFull', 'href'), file)
    assert.equal(await page.getAttribute('#groupPlate', 'src'), file)
    await page.locator('#groupPlate').evaluate(img => img.decode())
  }
  assert.equal(await page.inputValue('#range'), '100')
  assert.equal(await page.getAttribute('[data-layer="fat"]', 'aria-pressed'), 'true')
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.argv.includes('--capture-plates')) {
    await page.locator('#proportions').screenshot({ path: '/tmp/lucid-proportions-' + width + '.png' })
  }
  await page.click('a[href="#lift"]')
  const video = page.locator('#lift video')
  const duration = await video.evaluate(async v => {
    await v.play()
    v.pause()
    return v.duration
  })
  assert.ok(Math.abs(duration - 112 / 24) < 0.01)
  console.log('Shoulder, full plate, proportions and motion', width)
}
try {
  if (compare) {
    await open('task=hold&posture=high')
    for (const adjusted of [true, false]) {
      if (adjusted) await page.click('#loaded')
      else await page.uncheck('#adjust')
      await page.waitForSelector('#display:not([aria-busy])', { timeout: 90000 })
      const status = await page.textContent('#status')
      assert.match(status, /5\.50 s.*held.*3 supports/)
      assert.equal(Number(status.match(/(\d+) mm to target/)[1]) < 3, adjusted)
      const file = adjusted ? 'high-shift.jpg' : 'high-neutral.jpg'
      const data = await page.locator('#display').evaluate(c => c.toDataURL('image/jpeg', 0.95))
      writeFileSync('docs/studies/05-figures/' + file, Buffer.from(data.split(',')[1], 'base64'))
      console.log(file, status)
    }
  } else if (capture) {
    await open('view=ape')
    await page.selectOption('#task', 'hold')
    await page.click('#loaded')
    await page.waitForSelector('#display:not([aria-busy])', { timeout: 90000 })
    assert.match(await page.textContent('#status'), /5\.50 s.*held/)
    const data = await page.locator('#display').evaluate(c => c.toDataURL('image/jpeg', 0.95))
    writeFileSync('docs/studies/05-figures/hold.jpg', Buffer.from(data.split(',')[1], 'base64'))
    console.log('Captured hold.jpg', await page.textContent('#status'))
  } else {
    await plates(1160)
    await plates(390)
    await open('view=muscle&focus=knee')
    assert.equal(await page.inputValue('#target'), '3')
    await page.waitForSelector('#display:not([aria-busy])')
    await page.locator('#orbit').press('ArrowRight')
    const angle = await page.inputValue('#orbit')
    const pictures = new Set()
    for (const name of ['muscle', 'skeleton', 'fat', 'surface']) {
      await page.selectOption('#layer', name)
      await page.waitForFunction(name => {
        const layer = document.querySelector('#layer')
        return !layer.disabled && document.querySelector('#download').href.endsWith('/' + name + '.json') &&
          document.querySelector('#status').textContent.includes('shapes')
      }, name)
      assert.equal(await page.inputValue('#orbit'), angle)
      assert.equal(await page.inputValue('#target'), '3')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      // A submitted frame can still have the preceding layer on screen.
      await page.waitForFunction(() => {
        if (document.querySelector('canvas').hasAttribute('aria-busy')) return false
        const ctx = document.querySelector('canvas').getContext('2d')
        return ctx && ctx.getImageData(72, 72, 1, 1).data[3] === 255
      })
      const shot = await page.locator('#display').screenshot()
      pictures.add(shot.toString('base64'))
      console.log(name, await page.textContent('#status'))
    }
    assert.equal(pictures.size, 4)
    for (const [id, angle] of [['4', '164'], ['1', '33'], ['2', '73'], ['0', '0']]) {
      await page.selectOption('#target', id)
      assert.equal(await page.inputValue('#orbit'), angle)
      if (id === '4') {
        await page.waitForSelector('#display:not([aria-busy])')
        assert.match(page.url(), /focus=back/)
        assert.equal(await page.inputValue('#tilt'), '5')
      }
    }
    const lift = page.locator('#lift')
    const armReadout = page.locator('#armReadout')
    const frontTilt = await page.inputValue('#tilt')
    async function settledArmPose(previous) {
      await page.waitForFunction(previous => {
        const readout = document.querySelector('#armReadout').textContent
        return readout && readout !== previous && !document.querySelector('#display').hasAttribute('aria-busy')
      }, previous)
      const readout = await armReadout.textContent()
      assert.equal(await lift.getAttribute('aria-valuetext'), readout)
      return readout
    }
    const initial = await armReadout.textContent()
    await lift.press('Home')
    assert.equal(await lift.inputValue(), '0')
    const low = await settledArmPose(initial)
    await lift.press('End')
    assert.equal(await lift.inputValue(), '1000')
    const raised = await settledArmPose(low)
    await lift.fill('500')
    const middle = await settledArmPose(raised)
    const elevation = readout => Number(readout.match(/^Lift ([\d.]+)°/)[1])
    assert.ok(elevation(low) < elevation(middle) && elevation(middle) < elevation(raised))
    await page.selectOption('#layer', 'muscle')
    await page.waitForFunction(() => !document.querySelector('#layer').disabled &&
      document.querySelector('#download').href.endsWith('/muscle.json') &&
      !document.querySelector('#display').hasAttribute('aria-busy'))
    assert.equal(await lift.inputValue(), '500')
    assert.equal(await armReadout.textContent(), middle)
    assert.equal(await page.inputValue('#target'), '0')
    assert.equal(await page.inputValue('#orbit'), '0')
    assert.equal(await page.inputValue('#tilt'), frontTilt)
    await page.selectOption('#target', '1')
    await lift.fill('250')
    const palmPose = await settledArmPose(middle)
    assert.ok(elevation(low) < elevation(palmPose) && elevation(palmPose) < elevation(middle))
    assert.equal(await page.inputValue('#target'), '1')

    await page.setViewportSize({ width: 1100, height: 1000 })
    await open('task=reach')
    assert.equal(await page.inputValue('#task'), 'middle')
    await page.click('#play')
    await page.waitForFunction(() => document.querySelector('#play').textContent === 'Replay', null, { timeout: 120000 })
    const status = await page.textContent('#status')
    assert.match(status, /3\.00 s.*3 loaded limbs/)
    assert.ok(parseInt(status.split('·')[1]) <= 25)
    console.log(status)
    await page.selectOption('#task', 'walk')
    await page.click('#step')
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('0.01 s'))
    await page.setViewportSize({ width: 370, height: 800 })
    await open('task=hold')
    assert.equal(await page.inputValue('#task'), 'hold')
    await page.click('#loaded')
    await page.waitForSelector('#display:not([aria-busy])')
    const hold = await page.textContent('#status')
    console.log(hold)
    assert.match(hold, /5\.50 s.*held.*34\d N grip.*3 supports/)
    await page.click('#play')
    await page.waitForFunction(() => document.querySelector('#play').textContent === 'Replay', null, { timeout: 90000 })
    assert.match(await page.textContent('#status'), /7\.00 s.*landed.*0 N grip/)
    await page.selectOption('#distance', 'high')
    await page.click('#loaded')
    await page.waitForSelector('#display:not([aria-busy])')
    const high = await page.textContent('#status')
    assert.match(high, /held/)
    assert.ok(Number(high.match(/(\d+) mm to target/)[1]) > 25)
    console.log(high)
    await page.check('#adjust')
    await page.waitForSelector('#display:not([aria-busy])')
    const adjusted = await page.textContent('#status')
    console.log('adjusted', adjusted)
    assert.match(adjusted, /5\.50 s.*held.*3 supports/)
    assert.ok(Number(adjusted.match(/(\d+) mm to target/)[1]) < 3)
    await page.uncheck('#adjust')
    await page.waitForSelector('#display:not([aria-busy])')
    assert.equal(await page.textContent('#status'), high)
    await page.selectOption('#distance', '0.74')
    assert(await page.isHidden('#postureControl'))
    await page.selectOption('#side', '-1')
    await page.selectOption('#mass', '17.75')
    await page.click('#loaded')
    await page.waitForSelector('#display:not([aria-busy])')
    assert.match(await page.textContent('#status'), /5\.50 s.*held.*17\d N grip/)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await open('task=hold&posture=high')
    assert.equal(await page.inputValue('#distance'), 'high')
    assert(await page.isChecked('#adjust'))
    await page.click('#loaded')
    await page.waitForSelector('#display:not([aria-busy])')
    assert.equal(await page.textContent('#status'), adjusted)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
