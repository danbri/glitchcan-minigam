// Run after npm run build with node scripts/rook-browser.mjs.
// Optional SITE_ROOT points at a packaged site and CHROMIUM overrides the executable.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before testing Rookstorm')
const origin = 'https://lg.test'
// Step the real world at a fixed interval independently of SwiftShader readback.
// Each call to draw still goes through the normal player, camera and GPU queue.
function instrument() {
  // Read draw counts only in this test. The scene itself never waits on the GPU.
  let bins, device
  const create = GPUDevice.prototype.createBuffer
  GPUDevice.prototype.createBuffer = function (desc) {
    const b = create.call(this, desc)
    if (desc.label === 'Rookstorm · bins') {
      bins = b
      device = this
    }
    return b
  }
  window.lod = async () => {
    const copy = device.createBuffer({
      size: 80,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
    })
    const encoder = device.createCommandEncoder()
    encoder.copyBufferToBuffer(bins, 0, copy, 0, 80)
    device.queue.submit([encoder.finish()])
    await copy.mapAsync(GPUMapMode.READ)
    const output = new Uint32Array(copy.getMappedRange())
    const result = [output[1], output[6], output[11]]
    window.glowCount = output[16]
    copy.unmap()
    copy.destroy()
    return result
  }
  const decoded = new WeakSet()
  window.loopCount = window.calls = window.files = 0
  const decode = AudioContext.prototype.decodeAudioData
  AudioContext.prototype.decodeAudioData = async function (data) {
    const clip = await decode.call(this, data)
    decoded.add(clip)
    window.files++
    return clip
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (decoded.has(this.buffer)) window.calls++
    if (this.loop) window.loopCount++
    return start.apply(this, args)
  }
  window.submissions = 0
  const submit = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function (commands) {
    submit.call(this, commands)
    window.submissions++
  }
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(player) {
      current = player
      const frame = player.frame.bind(player)
      player.frame = () => {}
      window.draw = () => {
        player.stillFrame = player.last = null
        frame(performance.now())
      }
    },
  })
}

function readFrame() {
  const canvas = player.outputCanvas
  const box = canvas.getBoundingClientRect()
  if (!box.width || !box.height || !canvas.checkVisibility({ opacityProperty: true }))
    throw Error('Hidden presentation canvas')
  const sample = document.createElement('canvas')
  sample.width = 96
  sample.height = 128
  const ctx = sample.getContext('2d')
  ctx.drawImage(canvas, 0, 0, 96, 128)
  const pixels = new Uint32Array(ctx.getImageData(0, 0, 96, 128).data.buffer)
  return {
    colors: new Set(pixels).size,
    hash: pixels.reduce((h, p) => Math.imul(h ^ p, 16777619), 2166136261),
  }
}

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
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
  })
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    const file = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !file.startsWith(root + sep) || !existsSync(file)) return r.abort()
    return r.fulfill({ path: file })
  })
  await page.addInitScript(instrument)

  async function verify() {
    assert.deepEqual(errors, [])
    assert.ok(await page.isHidden('#error'), await page.textContent('#error'))
  }
  async function draw() {
    await verify()
    const before = await page.evaluate(() => {
      const count = window.submissions
      window.draw()
      return count
    })
    await page.waitForFunction(() => !player.stage.busy, null, { timeout: 90000 })
    await verify()
    assert.ok(await page.evaluate((n) => window.submissions > n, before), 'No WebGPU submission')
    const frame = await page.evaluate(readFrame)
    assert.ok(frame.colors > 64, 'Empty rooftop frame')
    return frame.hash
  }
  const bins = () => page.evaluate(() => window.lod())
  const sum = (a) => a.reduce((s, n) => s + n, 0)
  const step = (n) =>
    page.evaluate((n) => {
      for (let i = 0; i < n; i++) player.world.step(1 / 30)
    }, n)
  await page.goto(origin + '/?offscreen#rookstorm?watch')
  await page.waitForFunction(() => window.ready, null, { timeout: 90000 })
  const h = await draw()
  const start = await bins()
  console.log('Rooftops', start)
  assert.ok(sum(start) > 2350 && sum(start) <= 3072)
  assert.equal(await page.textContent('h1'), 'Rookstorm')
  await page.tap('#scene-picker')
  await page.waitForSelector('#scene-library[open]')
  assert.ok(await page.evaluate(() => player.suspended))
  assert.equal(await page.getAttribute('#scene-picker', 'aria-expanded'), 'true')
  assert.ok(
    await page.evaluate(
      () => document.querySelector('#worlds [aria-current=true] img').naturalWidth > 0,
    ),
  )
  await page.keyboard.press('Escape')
  await page.waitForSelector('#scene-library', { state: 'hidden' })
  assert.equal(await page.getAttribute('#scene-picker', 'aria-expanded'), 'false')
  assert.ok(await page.evaluate(() => !player.suspended))
  assert.equal(await page.evaluate(() => window.files), 0)
  assert.ok(await page.isHidden('#rook-sound'))
  const sound = page.locator('#scene-sound')
  await sound.tap()
  await page.waitForSelector('#scene-sound[aria-pressed=true]')
  await page.waitForFunction(() => window.files === 8)
  await page.tap('#rook-clash')
  assert.ok(await page.isDisabled('#rook-clash'))
  await step(2)
  assert.notEqual(await draw(), h)
  await step(42)
  await draw()
  assert.ok(await page.evaluate(() => window.calls > 0))
  await sound.tap()
  await page.waitForSelector('#scene-sound[aria-pressed=false]')
  await page.tap('#rook-camera')
  assert.equal(await page.textContent('#rook-camera span'), 'Frost')
  await page.evaluate(() => {
    player.camera.position.lerp(player.controls.target, 0.48)
    player.controls.update()
  })
  await draw()
  const near = await bins()
  console.log('Frost', near)
  assert.ok(near[2] > 0, 'No detailed birds on close approach')
  await page.tap('#rook-camera')
  assert.equal(await page.textContent('#rook-camera span'), 'Ember')
  await page.tap('#rook-camera')
  assert.equal(await page.textContent('#rook-camera span'), 'Above')
  await page.tap('#rook-camera')
  assert.equal(await page.textContent('#rook-camera span'), 'Rooftops')
  await page.tap('#lite-toggle')
  await step(31)
  await draw()
  const low = await bins()
  console.log('Clash, Lite', low)
  assert.ok(sum(low) > 810 && sum(low) <= 1024 && low[2] === 0)
  await page.evaluate(() => {
    for (const id of ['frostFlock', 'emberFlock']) player.world.show(id, false)
  })
  await step(70)
  await draw()
  assert.deepEqual(await bins(), [0, 0, 0])
  assert.ok(await page.isEnabled('#rook-clash'))
  async function checkLayout() {
    for (const [width, height] of [
      [320, 620],
      [390, 700],
      [690, 344],
      [895, 590],
      [1150, 736],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => {
        const box = document.querySelector('#rook-actions').getBoundingClientRect()
        if (box.right > innerWidth + 1 || box.left < 0 || box.top < 0 || box.bottom > innerHeight)
          throw Error('Controls overflow')
        if (document.documentElement.scrollWidth > innerWidth) throw Error('Page overflow')
        for (const el of document.querySelectorAll(
          '#rook-actions button:not([hidden]), #scene-sound, #scene-picker',
        )) {
          const b = el.getBoundingClientRect()
          if (
            !b.width ||
            !b.height ||
            !el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
          )
            throw Error('Control occluded ' + el.id)
        }
      })
    }
  }
  await checkLayout()
  await verify()
  console.log('3 LODs, mobile controls, field recordings, action, views and hidden layers passed')
  await page.setViewportSize({ width: 390, height: 712 })
  await page.evaluate(() => {
    location.hash = 'rookstorm'
  })
  await page.waitForFunction(() => window.ready && player.world?.rooks?.duel, null, { timeout: 90000 })
  await step(60)
  await draw()
  assert.ok(await page.isHidden('#rook-clash'))
  assert.ok(await page.isEnabled('#rook-cast'))
  await page.tap('#rook-towers')
  assert.equal(await page.locator('#rook-guide li').count(), 8)
  assert.equal(await page.locator('#rook-guide .owned').count(), 1)
  await page.tap('#rook-guide button')
  await checkLayout()
  await page.setViewportSize({ width: 390, height: 712 })
  const refresh = () => page.evaluate(() => player.afterFrame(0, player))
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'xr', { configurable: true, value: undefined }),
  )
  await page.tap('#rook-xr')
  assert.match(await page.textContent('#rook-cue'), /WebXR headset/)
  // Advance the real game in simulation time. Use the same touch controls as the player.
  for (let round = 0; round < 4; round++) {
    await page.tap('#rook-cast')
    assert.equal(await page.evaluate(() => player.world.rooks.duel.spells[0].active), true)
    if (round === 2) {
      await step(35)
      await refresh()
      await page.tap('#rook-guard')
      assert.ok(await page.evaluate(() => player.world.rooks.duel.spells[0].ward > 1))
      await step(37)
    } else await step(72)
    await refresh()
    assert.equal(await sound.getAttribute('aria-pressed'), 'false', 'Casting overrode explicit mute')
  }
  assert.equal(await page.textContent('#rook-result h2'), 'Bank East')
  assert.equal(await page.textContent('#rook-towers span'), '2/8')
  assert.equal(await page.evaluate(() => localStorage.getItem('lucid-goose.rookstorm.towers.v1')), '2')
  await page.tap('#rook-next')
  assert.equal(await page.evaluate(() => player.world.rooks.duel.phase), 'rising')
  await step(60)
  await draw()
  assert.equal(await page.evaluate(() => player.world.rooks.duel.rival.name), 'Amethyst')
  assert.ok(await page.isEnabled('#rook-cast'))
  await page.tap('#rook-towers')
  await page.tap('#rook-guide .owned button')
  assert.equal(await page.evaluate(() => player.world.rooks.duel.level), 0)
  assert.equal(await page.textContent('#rook-towers span'), '2/8')
  await page.reload()
  await page.waitForFunction(() => window.ready && player.world?.rooks?.duel, null, { timeout: 90000 })
  assert.equal(await page.evaluate(() => player.world.rooks.duel.home.name), 'Bank East')
  await step(60)
  await draw()
  const castButton = page.locator('#rook-cast')
  const rect = await castButton.boundingBox()
  await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5)
  await page.mouse.down()
  await page.waitForSelector('#scene-sound[aria-pressed=true]')
  await page.waitForFunction(() => window.files === 8)
  await step(34)
  await refresh()
  const partial = await page.evaluate(() => player.world.rooks.duel.power)
  assert.ok(partial > 0.48 && partial < 0.93)
  await step(48)
  await draw()
  await bins()
  const glow = await page.evaluate(() => window.glowCount)
  assert.ok(glow > 20 && glow <= 512, 'Expected the visible Lite swarm to emit sparks')
  assert.equal(await page.textContent('#rook-cast span'), '100%')
  assert.equal(await page.evaluate(() => window.loopCount), 2)
  const beforeRelease = await page.evaluate(() => window.calls)
  await page.mouse.up()
  await step(6)
  await refresh()
  assert.ok(await page.evaluate(() => player.world.rooks.duel.spells[0].power === 1))
  assert.ok((await page.evaluate(() => window.calls)) > beforeRelease)
  await sound.tap()
  await step(75)
  await refresh()
  await castButton.focus()
  await page.keyboard.down('Space')
  await step(27)
  await refresh()
  assert.ok(await page.evaluate(() => player.world.rooks.duel.charging))
  await page.keyboard.up('Space')
  assert.equal(await page.evaluate(() => player.world.rooks.duel.castSerial), 2)
  assert.equal(await sound.getAttribute('aria-pressed'), 'false')
  console.log('Hold, release, sustained sound, mute, keyboard and GPU light count passed', glow)
  await verify()
  console.log('Duel touch controls, VR fallback, victory, next rooftop and local progress passed')
} finally {
  await browser.close()
}
