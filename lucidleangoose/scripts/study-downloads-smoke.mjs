// CHROMIUM=/usr/bin/chromium node scripts/study-downloads-smoke.mjs
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { films, studies } from './study-downloads.mjs'

const server = await createServer({
  configFile: false,
  root: fileURLToPath(studies),
  optimizeDeps: { noDiscovery: true },
  server: { host: '127.0.0.1', port: 0 },
})
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
let browser
try {
  await server.listen()
  const origin = server.resolvedUrls.local[0]
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  const page = await browser.newPage({ acceptDownloads: true })
  for (const film of films) {
    const pageUrl = new URL(film.page, origin)
    const source = new URL(film.file, new URL(film.page, studies))
    await page.goto(pageUrl.href, { waitUntil: 'domcontentloaded' })
    const link = page.locator(`a[href="${film.file}"][download="${film.name}"]`)
    assert.match(await link.innerText(), /^(?:↓ )?download .+ (?:\(mp4\)|· mp4)$/i)
    if (film.file === 'recovery.mp4') {
      const video = page.locator('video')
      await video.evaluate(v => { v.preload = 'auto'; v.load() })
      await page.waitForFunction(() => document.querySelector('video').readyState >= 1)
      assert.deepEqual(await video.evaluate(v => [v.videoWidth,v.videoHeight,v.duration]), [1440,1000,24])
      for (const width of [1280,390]) {
        await page.setViewportSize({ width, height:800 })
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        for (const frame of [89,90,233,354,355,378,522]) {
          await page.locator('button[data-frame="' + frame + '"]').click()
          await page.waitForFunction(frame => {
            const v = document.querySelector('video')
            return !v.controls && v.paused && !v.seeking && Math.floor(v.currentTime*24) === frame && v.readyState >= 2
          }, frame)
          assert.ok(await page.locator('#play').isVisible())
          assert.ok(await page.locator('output').innerText().then(t => t.endsWith('Step ' + (288 + frame % 144))))
        }
        await page.click('#play')
        await page.waitForFunction(() => {
          const v = document.querySelector('video')
          return v.controls && !v.paused && v.currentTime > 21.9
        })
        await video.evaluate(v => v.pause())
      }
      await page.setViewportSize({ width:1280, height:720 })
    }
    if (film.file === 'shift.mp4') {
      // Exercise seeking over HTTP with byte ranges, including the freeze on the two forces.
      const video = page.locator('#film video')
      await video.evaluate(v => { v.preload = 'auto'; v.load() })
      await page.waitForFunction(() => document.querySelector('#film video').readyState >= 1)
      await video.evaluate(v => { v.currentTime = 9 })
      await page.waitForFunction(() => {
        const v = document.querySelector('#film video')
        return v.paused && !v.seeking && Math.abs(v.currentTime - 9) < .01 && v.readyState >= 2
      })
      assert.deepEqual(await video.evaluate(v => [v.videoWidth, v.videoHeight, v.duration]), [1280, 720, 16])
    }
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
    assert.equal(download.url(), new URL(film.file, pageUrl).href)
    assert.equal(download.suggestedFilename(), film.name)
    const expected = sha256(await readFile(source))
    assert.equal(sha256(await readFile(await download.path())), expected, film.name)
    console.log(`${film.name} SHA-256 ${expected}`)
  }
} finally {
  await browser?.close()
  await server.close()
}
