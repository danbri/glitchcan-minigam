// CHROMIUM=/usr/bin/chromium node scripts/crumble-study-browser.mjs [original motion JPEG directory]
// Use a browser with H.264 playback. All study requests are fulfilled from the checkout.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../docs/studies/03-hand/', import.meta.url))
const data = path => JSON.parse(readFileSync(join(root, path)))
const files = [['capture.json', root], ['rolling/capture.json', join(root, 'rolling')]]
if (process.argv[2]) files.push(['rolling/motion.json', process.argv[2]])
for (const [record, dir] of files) {
  const { frames } = data(record)
  for (const frame of frames) {
    const bytes = readFileSync(join(dir, frame.name + '.jpg'))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), frame.sha256, frame.name)
  }
  console.log(record, frames.length, 'hashes checked')
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const path = url.pathname.slice(1)
    if (url.origin !== 'https://goose.test' || !/^(?:rolling\/)?[a-z0-9-]+\.(html|jpg|png|json|mp4)$/.test(path)) return route.abort()
    const file = join(root, path)
    // Chromium requests the remainder of the film at a byte offset on seeking.
    const range = /^bytes=(\d+)-$/.exec(route.request().headers().range ?? '')
    if (!path.endsWith('.mp4') || !range) return route.fulfill({ path: file })
    const bytes = readFileSync(file), start = Number(range[1])
    return route.fulfill({
      status: 206, contentType: 'video/mp4', body: bytes.subarray(start),
      headers: { 'Content-Range': `bytes ${start}-${bytes.length - 1}/${bytes.length}`, 'Accept-Ranges': 'bytes' },
    })
  })
  await page.goto('https://goose.test/index.html')
  await page.waitForSelector('#chart')
  const film = page.locator('#film')
  assert.equal(await film.evaluate(v => v.duration), 4, 'Check H.264 support and clip length')
  for (const width of [320, 390, 768, 920, 1280]) {
    await page.setViewportSize({ width, height: 925 })
    await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())))
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width)
    for (const n of [100, 0]) {
      await page.locator(`[data-show="${n}"]`).click()
      assert.equal(await page.locator('.slide').evaluate(e => e.style.getPropertyValue('--split')), n + '%')
    }
    await page.locator('#wipe').press('ArrowRight')
    assert.equal(await page.locator('#wipe').inputValue(), '1')
    for (const model of ['before', 'after']) {
      const prefix = model === 'after' ? 'rolling/' : ''
      await page.locator(`[data-pad="${model}"]`).click()
      for (const id of data('shot.json').frames) {
        await page.locator(`[data-frame="${id}"]`).click()
        await page.locator('#paving').evaluate(e => e.decode())
        const r = data(prefix + model + '.json').samples.find(x => x.frame === id)
        const force = (r.loadN / 1e6).toFixed(2) + ' MN'
        const height = Math.abs(r.surfaceMm) + ' mm ' + (r.surfaceMm > 0 ? 'above' : 'below')
        const readout = await page.locator('.readout').first().innerText()
        assert.ok(readout.includes(height) && readout.includes(force), readout)
        assert.equal(await page.locator('.crop').getAttribute('href'), prefix + 'paving-' + id + '.jpg')
        assert.equal(await page.locator('#street').getAttribute('href'), prefix + 'street-' + id + '.jpg')
        if (model === 'after') {
          await film.evaluate((v, n) => { v.currentTime = (n - 216 + 0.2) / 24 }, id)
          await page.waitForFunction(n => !document.querySelector('#film').seeking &&
            document.querySelector('#instant').value === 'Frame ' + n, id)
          assert.equal(await page.locator('#instant').innerText(), 'Frame ' + id)
          assert.equal(await page.locator('#newtons').innerText(), force)
        }
      }
    }
    console.log(width, 'passed')
  }
  await film.evaluate(v => v.play())
  await page.waitForFunction(() => document.querySelector('#film').ended)
  await page.waitForFunction(() => document.querySelector('#instant').value === 'Frame 311')
  assert.deepEqual(errors, [])
  console.log('Replay reached frame 311')
} finally {
  await browser.close()
}
