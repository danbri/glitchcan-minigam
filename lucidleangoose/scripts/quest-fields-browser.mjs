// Run after npm run build. Set SITE_ROOT for the packaged site or LITE=1 to
// exercise the smaller render target. This is a pixel test, not a Quest emulator.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before running the field tests')
const origin = 'https://lg.test'

function instrument() {
  // Freeze animation and camera damping. Draw only the requested frames through
  // the real player so every pair has identical pose, lights and scenery.
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(p) {
      current = p
      p.paused = true
      const frame = p.frame.bind(p)
      p.frame = () => {}
      window.draw = (hidden) => {
        const { world } = p
        const actors = world.sparring?.actors ?? [world.character]
        actors.forEach(({ anatomy }, index) => {
          if (!anatomy?.program?.visibleGroups.length) throw Error('Missing bounded field program')
          // Leave the parent, shadow, coat splats and other actors untouched.
          anatomy.visible = index !== hidden
        })
        p.stillFrame = p.last = null
        frame(performance.now())
      }
    },
  })
  const submit = GPUQueue.prototype.submit
  window.submissions = 0
  GPUQueue.prototype.submit = function (commands) {
    submit.call(this, commands)
    window.submissions++
  }
}

function readPixels(baseline) {
  const canvas = player.outputCanvas
  const { width, height } = canvas
  const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data
  if (baseline) {
    window.fullFrame = pixels
    return { width, height }
  }
  const full = window.fullFrame
  if (pixels.length !== full.length) throw Error('Changed render resolution between paired frames')
  const changed = []
  for (let i = 0; i < pixels.length; i += 4) {
    const delta =
      Math.abs(pixels[i] - full[i]) +
      Math.abs(pixels[i + 1] - full[i + 1]) +
      Math.abs(pixels[i + 2] - full[i + 2])
    if (delta > 24) changed.push(i / 4)
  }
  return changed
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
  // Exercise default selection in an ordinary headset tab, without XR.
  const page = await browser.newPage({
    viewport: { width: 352, height: 264 },
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Quest 3) OculusBrowser/158.0',
  })
  const errors = []
  page.setDefaultTimeout(120000)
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
  async function draw(hidden = -1) {
    const before = await page.evaluate((index) => {
      const count = window.submissions
      window.draw(index)
      return count
    }, hidden)
    // The SwiftShader offscreen stage is busy until mapAsync and putImageData finish.
    await page.waitForFunction(() => !player.stage.busy)
    await verify()
    assert.ok(await page.evaluate((n) => window.submissions > n, before), 'No WebGPU submission')
    return page.evaluate(readPixels, hidden === -1)
  }
  async function measure(scene, mode) {
    const base =
      origin +
      '/?offscreen' +
      (mode === 'standard' ? '&fields=standard' : '') +
      (process.env.LITE === '1' ? '&quality=lite' : '')
    if (page.url().startsWith(base + '#')) {
      await page.evaluate((id) => {
        window.ready = false
        location.hash = id
      }, scene)
    } else await page.goto(base + '#' + scene)
    await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
    await verify()
    assert.equal(await page.evaluate(() => player.stage.fieldMode), mode)
    const probe = await page.evaluate(() => player.stage.fieldTest)
    console.log('reference fields', probe)
    assert.match(probe, new RegExp(mode + ' pass '))
    assert.ok(
      await page.evaluate(() => player.stage.readback),
      'Use SwiftShader with offscreen readback',
    )
    const { width, height } = await draw()
    const actors = scene === 'sparring' ? ['redFox', 'silverFox'] : [scene]
    const masks = []
    for (const [i, id] of actors.entries()) {
      const mask = await draw(i)
      const fraction = mask.length / (width * height)
      console.log(mode, id, mask.length, 'body pixels', (fraction * 100).toFixed(2) + '%')
      assert.ok(
        fraction > (actors.length === 2 ? 0.002 : 0.02),
        id + ' body missing or nearly invisible',
      )
      assert.ok(fraction < 0.8, id + ' changed most of the background')
      masks.push(mask)
    }
    return { width, height, mask: new Set(masks[0]) }
  }

  await measure('dragon', 'portable')
  const portable = await measure('donkey', 'portable')
  // The rival foxes are a placed scene in #moglob now (Ken Wood): bench.mjs placed-foxes measures them.
  // Bramble has a static background without shadow or coat layers. Compare
  // silhouettes rather than exact colors, since lighting and normals can differ.
  const standard = await measure('donkey', 'standard')
  assert.equal(standard.width, portable.width)
  assert.equal(standard.height, portable.height)
  let common = 0
  for (const pixel of standard.mask) if (portable.mask.has(pixel)) common++
  const overlap = common / (portable.mask.size + standard.mask.size - common)
  console.log('Bramble silhouette intersection over union', overlap.toFixed(3))
  assert.ok(overlap > 0.8, 'Portable silhouette diverges from standard fields')
} finally {
  await browser.close()
}
