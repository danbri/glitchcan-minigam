import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const dir = process.env.LION_SHOTS
const remote = process.argv.includes('--remote')
if (dir) mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    '--enable-unsafe-webgpu',
    '--use-vulkan=swiftshader',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-features=Vulkan',
  ],
})
try {
  const p = await browser.newPage({ viewport: { width: 1000, height: 630 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text())
    }
  })
  await p.addInitScript(() => {
    window.submits = 0
    const orig = GPUQueue.prototype.submit
    GPUQueue.prototype.submit = function (c) {
      window.submits++
      return orig.call(this, c)
    }
  })
  if (!remote)
    await p.route('https://lion.test/**', (r) => {
      const file = new URL(r.request().url()).pathname.slice(1)
      if (!['lion.html', 'lion.js', 'lion-gait.js', 'lion.bin', 'lion.wgsl'].includes(file))
        return r.fulfill({ status: 404 })
      return r.fulfill({ path: 'docs/studies/picture-house/' + file })
    })
  const shot = async (name) => {
    await p.waitForTimeout(180)
    assert.equal(await p.locator('#status').isVisible(), false, await p.textContent('#status'))
    if (dir) await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94, type: 'jpeg' })
  }
  const base = remote
    ? 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/'
    : 'https://lion.test/'
  await p.goto(base + 'lion.html?paused=1')
  await p.waitForFunction(
    () => window.submits > 0 || document.getElementById('status').textContent !== 'Loading the lioness…',
  )
  await shot('default')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile-default')
  await p.setViewportSize({ width: 1000, height: 630 })
  await p.click('canvas')
  if (dir) {
    await p.mouse.move(600, 280)
    await p.mouse.down()
    await p.mouse.move(648, 280)
    await p.mouse.up()
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 4; j++) await p.keyboard.press('.')
      await shot('stride-' + i.toString().padStart(2, '0'))
    }
  }
  for (const [id, dx, dy] of [
    ['front', 224, 0],
    ['rear', 451, 0],
    ['oblique', 157, 46],
    ['above', 0, 186],
  ]) {
    await p.mouse.move(643, 240)
    await p.mouse.down()
    await p.mouse.move(643 - dx, 240 + dy)
    await p.mouse.up()
    await shot(id)
  }
  await p.selectOption('#speed', '.25')
  await p.click('#pause')
  assert.equal(await p.textContent('#pause'), 'Pause')
  const past = await p.evaluate(() => window.submits)
  await p.waitForFunction((n) => window.submits >= n + 3, past)
  await p.click('#pause')
  assert.equal(await p.textContent('#pause'), 'Resume')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  await p.click('#info')
  assert.equal(await p.locator('dialog').isVisible(), true)
  await p.keyboard.press('Escape')
  assert.deepEqual(errors, [])
  console.log('Lion WebGPU render, orbit, pause, speed and mobile controls passed.')
} finally {
  await browser.close()
}
