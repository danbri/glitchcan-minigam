// Chromium touch emulation at two compact phone sizes. Run against a built
// dist with CAPTURES=/tmp/mobile node scripts/mobile-browser.mjs.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before testing')
const captures = process.env.CAPTURES
if (captures) mkdirSync(captures, { recursive: true })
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

function measure() {
  const v = visualViewport
  const overflow = []
  for (const selector of ['.ne-header', '.ne-header button', '#node-preview canvas']) {
    for (const el of document.querySelectorAll(selector)) {
      const box = el.getBoundingClientRect()
      if (
        box.width < 1 ||
        box.height < 1 ||
        box.left < v.offsetLeft - 1 ||
        box.right > v.offsetLeft + v.width + 1 ||
        box.top < v.offsetTop - 1 ||
        box.bottom > v.offsetTop + v.height + 1
      ) {
        overflow.push([el.id || selector, box.toJSON()])
      }
    }
  }
  return {
    scale: v.scale,
    width: v.width,
    height: v.height,
    overflow,
    preview: document.querySelector('#node-preview-toggle').getAttribute('aria-pressed'),
    zoom: parseInt(document.querySelector('.ne-zoom button:nth-child(2)').textContent),
    error: document.querySelector('.ne-report:not([hidden]),#error:not([hidden])')?.textContent,
    submissions: window.submissions,
  }
}

async function pinch(page, cdp) {
  // Choose clear canvas space dynamically so neither finger starts inside
  // a form control, card, or floating tray regardless of the initial layout.
  const start = await page.evaluate(() => {
    const board = document.querySelector('.ne-board'),
      r = board.getBoundingClientRect()
    const clear = (x, y) =>
      document.elementFromPoint(x, y)?.closest('.ne-board') === board &&
      !document.elementFromPoint(x, y)?.closest('.ne-node')
    for (let y = r.top + 20; y < r.bottom - 20; y += 10) {
      for (let x = r.left + 54; x < r.right - 54; x += 8) {
        if (clear(x - 30, y) && clear(x + 30, y)) return { x, y }
      }
    }
    return null
  })
  assert.ok(start, 'No clear area on the graph for a pinch')
  const touch = (type, distance) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: distance
        ? [-1, 1].map((sign, id) => ({ id, x: start.x + distance * sign, y: start.y }))
        : [],
    })
  await touch('touchStart', 30)
  for (const d of [35, 41, 48, 54]) await touch('touchMove', d)
  await touch('touchEnd')
}

async function check(width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  const cdp = await page.context().newCDPSession(page)
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
  })
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const path = resolve(
      root,
      u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname.slice(1)),
    )
    if (u.origin !== origin || !path.startsWith(root + sep)) return r.abort()
    if (!existsSync(path)) {
      errors.push('Missing asset ' + u.pathname)
      return r.fulfill({ status: 404, body: '' })
    }
    return r.fulfill({ path })
  })
  await page.addInitScript(() => {
    window.submissions = 0
    const submit = GPUQueue.prototype.submit
    GPUQueue.prototype.submit = function (commands) {
      submit.call(this, commands)
      window.submissions++
    }
  })
  async function verify(label, scale) {
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )
    if (captures)
      await page.screenshot({ path: resolve(captures, 'dragon-' + width + '-' + label + '.png') })
    const state = await page.evaluate(measure)
    console.log(width + '×' + height, label, JSON.stringify(state))
    assert.deepEqual(errors, [])
    assert.ok(!state.error, state.error)
    assert.equal(state.preview, 'true', 'Mobile preview must be enabled')
    assert.ok(Math.abs(state.scale - scale) < 0.01, 'Unexpected page zoom')
    assert.deepEqual(state.overflow, [], 'Controls outside the visual viewport')
    for (const id of ['#node-apply', '#node-close']) {
      assert.ok(await page.locator(id).isVisible(), id + ' missing')
      assert.ok(await page.locator(id).isEnabled(), id + ' disabled')
    }
    return state
  }
  try {
    await page.goto(origin + '/?offscreen#dragon?nodes')
    await page.waitForSelector('#node-editor[open] .ne-node')
    assert.equal(
      await page.getAttribute('#node-preview-toggle', 'aria-pressed'),
      'true',
      'Preview disabled on entry',
    )
    await page.waitForSelector('#node-preview canvas')
    await page.waitForFunction(
      () => window.submissions > 0 || !!document.querySelector('.ne-report:not([hidden])'),
    )
    const initial = await verify('open', 1)
    assert.ok(initial.submissions > 0, 'Expected a WebGPU submission')
    await pinch(page, cdp)
    const graph = await verify('pinch', 1)
    assert.ok(graph.zoom > initial.zoom + 10, 'Two-finger pinch did not zoom the node graph')
    const force = () => cdp.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.5 })
    await force()
    if (await page.evaluate(() => visualViewport.scale < 1.49)) {
      // Chrome can clamp CDP requests to the page's maximum. Only in this
      // last phase simulate a browser that ignores the author's zoom limit.
      await page.evaluate(() => {
        const stressViewport = document.createElement('meta')
        stressViewport.name = 'viewport'
        stressViewport.content =
          'width=device-width,initial-scale=1.5,minimum-scale=1,maximum-scale=3,user-scalable=yes'
        document.head.append(stressViewport)
      })
      // Apply the viewport policy before requesting another page scale.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
      )
      await force()
    }
    const stress = await verify('forced-zoom', 1.5)
    assert.equal(stress.zoom, graph.zoom, 'Browser zoom changed the graph scale')
  } finally {
    await page.close()
  }
}
try {
  await check(390, 664)
  await check(320, 550)
} finally {
  await browser.close()
}
