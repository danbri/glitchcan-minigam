// Standalone integration check. Exercise the exact story and comms modules with a real
// WebGPU device, without compiling the entire city's fragment shader on SwiftShader.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const app = fileURLToPath(new URL('../', import.meta.url))
const assets = resolve(process.env.SITE_ROOT || resolve(app, 'public'))
const origin = 'https://goose.test'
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
  const page = await browser.newPage({ viewport: { width: 390, height: 780 } })
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text().slice(0, 300))
  })
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    if (url.origin !== origin) return r.abort()
    if (url.pathname === '/') {
      return r.fulfill({ contentType: 'text/html', body: '<!doctype html><body>Comms test</body>' })
    }
    requests.push(url.pathname)
    const file = resolve(assets, decodeURIComponent(url.pathname.slice(1)))
    if (!file.startsWith(assets + sep) || !existsSync(file)) return r.abort()
    return r.fulfill({ path: file })
  })
  await page.goto(origin + '/?tale=peraspera#expedition')
  const source = ['tales', 'heads', 'guide', 'venue']
    .map((mod) => readFileSync(resolve(app, 'src/expedition', mod + '.js'), 'utf8'))
    .join('\n')
  await page.addScriptTag({
    content:
      source +
      `
      const AU = { ctx: new AudioContext(), on: true };
      function hostOn() { return false }
      function hostGain() { return 1 }
      window.media = { TALE, HEADS, loadTaleInk, headSay, headDone, headAvatar, headEnvelope, GUIDE_AUDIO,
        crowdLoad, CROWD_BUF, disposeTitanMedia };
    `,
  })
  const report = await page.evaluate(async () => {
    const M = window.media
    const adapter = await navigator.gpu.requestAdapter()
    const device = (M.HEADS.device = await adapter.requestDevice())
    device.addEventListener('uncapturederror', (e) => console.error(e.error.message))
    M.TALE.story = await M.loadTaleInk()
    const story = M.TALE.story
    while (story.canContinue) story.Continue()
    story.ChooseChoiceIndex(1)
    const tags = []
    while (story.canContinue) {
      story.Continue()
      tags.push(...story.currentTags)
    }
    const speech = tags.find((t) => t.startsWith('speech:'))
    if (!speech) throw Error('Expected a recorded line at the Cold Tap')
    const url = new URL(speech.slice(7).trim(), new URL('titan/story/', document.baseURI)).href
    M.crowdLoad()
    const envelope = await M.headEnvelope(url)
    const tour = await M.headEnvelope(M.GUIDE_AUDIO + '10.mp3')
    M.headSay(url, { currentTime: 0.4, paused: false, duration: 8 }, { text: 'Hello!' })
    return {
      file: M.TALE.file,
      episode: story.globalTags[0],
      url,
      samples: envelope.length,
      tour: tour.length,
    }
  })
  assert.equal(report.file, 'peraspera.fink.js')
  assert.match(report.url, /titan\/audio\/cast\/mags-\d+.mp3$/)
  assert.ok(report.samples > 60 && report.tour > 600)
  await page.waitForFunction(() => media.HEADS.frames >= 3 && media.CROWD_BUF.applause, null, {
    timeout: 30000,
  })
  const face = await page.evaluate(async () => {
    const M = media
    const H = M.HEADS
    await H.device.queue.onSubmittedWorkDone()
    const stats = { name: H.who, kind: H.r.kind, count: H.av.count, rigs: H.r.rigs.size }
    for (const name of ['dex', 'oskar', 'nuala']) {
      await M.headAvatar(name)
      const frames = H.frames
      M.headSay(
        new URL('titan/audio/cast/' + name + '-1.mp3', document.baseURI).href,
        { currentTime: 0.6, paused: false, duration: 6 },
        { text: 'Hi' },
      )
      while (frames === H.frames && !H.fail)
        await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    await H.device.queue.onSubmittedWorkDone()
    stats.retained = H.r.rigs.size
    M.disposeTitanMedia()
    stats.released = !H.r && !H.device
    return stats
  })
  assert.deepEqual(face, {
    name: 'mags',
    kind: 'webgpu',
    count: 20018,
    rigs: 1,
    retained: 3,
    released: true,
  })
  assert.equal(requests.filter((path) => path.endsWith('/skin.glb')).length, 1)
  for (const section of ['novel/cellar.html', 'bible/index.html', 'feed/index.html?line=dex-4']) {
    await page.goto(origin + '/titan/' + section)
    assert.equal(await page.locator('.titan-links .back').getAttribute('href'), '../../#expedition')
    if (section.startsWith('novel')) {
      await page.getByText('Go down to the Lantern Cellar, Chinatown').click()
      await page.getByText('Look at the stage').click()
      await page.waitForFunction(() => document.querySelector('video').readyState >= 2)
      await page.getByText('Back to Ferry Street').click()
    } else if (section.startsWith('bible')) {
      await page.getByText('Mags', { exact: true }).waitFor()
      await page.getByRole('button', { name: 'Rooms' }).click()
      assert.equal(await page.locator('.card').count(), 4)
    } else {
      await page.waitForFunction(() => window.__feed?.HEADS.frames >= 2)
      assert.equal(await page.locator('#speaker').inputValue(), 'dex')
      await page.getByRole('button', { name: 'Play line' }).click()
      await page.waitForFunction(() => window.__feed.audio.currentTime > 0)
      await page.selectOption('#speaker', 'elder')
      await page.waitForFunction(() => window.__feed.HEADS.who === 'elder' && window.__feed.HEADS.av)
      await page.getByRole('button', { name: 'Next line' }).click()
      assert.equal(await page.locator('#line').inputValue(), 'elder-nuala')
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.TITAN_MEDIA_SHOTS) {
      await page.screenshot({
        path: process.env.TITAN_MEDIA_SHOTS + '-' + section.split('/')[0] + '.png',
      })
    }
  }
  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ report, face, requests: requests.length }))
} finally {
  await browser.close()
}
