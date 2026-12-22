// Run from lucidleangoose. Uses the local build unless LIVE=1.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
const base = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/titan-flight/'
const dir = 'docs/studies/titan-flight/'
const out = process.env.ARTIFACTS
if (out) await mkdir(out, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disk-cache-size=1048576'],
})
try {
  const p = await b.newPage({ viewport: { width: 390, height: 720 }, hasTouch: true, isMobile: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  if (!process.env.LIVE)
    await p.route('**/*', (r) => {
      const path = new URL(r.request().url()).pathname
      return r.fulfill({ path: dir + (path.endsWith('titan.js') ? 'titan.js' : 'index.html') })
    })
  const script = p.waitForResponse((r) => r.url().endsWith('/titan.js'))
  const page = await p.goto(base + '?view=arch')
  for (const [response, file] of [
    [page, 'index.html'],
    [await script, 'titan.js'],
  ]) {
    assert.ok(response.ok())
    assert.ok((await readFile(dir + file)).equals(await response.body()), file + ' differs')
  }
  p.setDefaultTimeout(90000)
  await p.waitForFunction(() => window.titan && document.querySelector('main').hidden)
  const position = () => p.evaluate(() => titan.pilot.eye.toArray())
  const next = () =>
    p.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  const snap = async (name) => {
    await next()
    if (out) await p.screenshot({ path: out + '/' + name + '.png' })
    const v = await p.evaluate(() => ({
      gl: document.querySelector('canvas').getContext('webgl2').getError(),
      scale: window.visualViewport.scale,
      alt: document.querySelector('#height').textContent,
      controls: [...document.querySelectorAll('button')].every((el) => {
        const r = el.getBoundingClientRect()
        return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
      }),
    }))
    console.log(name, v)
    assert.ok(v.gl === 0 && v.controls && v.scale === 1)
  }
  await snap('arch')
  const cdp = await p.context().newCDPSession(p)
  const point = (x, y, id = 0) => ({ x, y, id })
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const start = await position()
  await touch('touchStart', point(141, 268), point(249, 268, 1))
  await touch('touchMove', point(99, 268), point(291, 268, 1))
  await touch('touchEnd')
  await snap('pinch')
  assert.notDeepEqual(start, await position())
  const pad = await p.locator('#pilot').boundingBox()
  const old = await position()
  await touch('touchStart', point(pad.x + 48, pad.y + 10))
  await next()
  await touch('touchEnd')
  assert.ok((await position())[2] < old[2])
  const lift = await p.locator('[data-lift="1"]').boundingBox()
  const low = await position()
  await touch('touchStart', point(lift.x + 22, lift.y + 22))
  await next()
  await touch('touchEnd')
  assert.ok((await position())[1] > low[1])
  await p.tap('#tour')
  await p.waitForFunction(() => titan.pilot.run?.t > 0)
  await p.tap('#tour')
  await snap('pause')
  assert.ok(await p.evaluate(() => titan.pilot.run.paused))
  await p.tap('#tour')
  await p.tap('canvas', { position: { x: 156, y: 222 } })
  assert.ok(await p.evaluate(() => !titan.pilot.run))
  await p.setViewportSize({ width: 840, height: 500 })
  for (const site of ['orbit', 'arch', 'cave', 'pebbles']) {
    await p.click('[data-site="' + site + '"]')
    await snap('wide-' + site)
  }
  assert.deepEqual(errors, [])
  console.log(await p.evaluate(() => titan.stats))
} finally {
  await b.close()
}
