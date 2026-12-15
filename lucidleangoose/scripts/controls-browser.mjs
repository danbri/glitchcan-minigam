// Captures and checks for docs/controls-20261215.md: the Time and place sheet (Time,
// Place, Share) and the Tools panel on a phone (390 x 844) and a desktop (1280 x 800),
// in #moglob and #titancity. Checks: the sheet opens as a dialog, a saved shot moves
// the view and sets the clock, a drag on a number field moves the view, Undo goes back,
// Escape closes and focus returns to the clock button, a long press opens Tools, a
// tool runs, the share link reloads to the same place.
// vite build into a scratch folder (never app/), Chromium headless shell with WebGPU on
// Dawn's SwiftShader, ?offscreen, requests answered from the build and the local londat
// and Moglob clones (as scripts/sources-browser.mjs).
//   node scripts/controls-browser.mjs --dist <built app> --out <dir> [--only phone|desktop]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const arg = (n) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : null
}
function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
  }
}
const dist = arg('dist')
const out = arg('out')
const only = arg('only')
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const SIZES = [
  { name: 'phone', width: 390, height: 844, mobile: true },
  { name: 'desktop', width: 1280, height: 800, mobile: false },
].filter((s) => !only || s.name === only)
fs.mkdirSync(out, { recursive: true })

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const failures = []
const check = (ok, what) => {
  console.log((ok ? 'ok   ' : 'FAIL ') + what)
  if (!ok) failures.push(what)
}
async function open(size, hash) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    isMobile: size.mobile,
    hasTouch: size.mobile,
    deviceScaleFactor: 1,
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => failures.push('page error: ' + String(e.message).slice(0, 160)))
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const p = decodeURIComponent(u.pathname)
    let file = null
    if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/')) file = path.join(londat, p.slice('/londat/'.length))
    else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
    else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ path: file })
  })
  await page.goto('https://goose.test/?offscreen' + hash)
  await page.waitForFunction(() => window.ready, null, { timeout: 240000, polling: 500 })
  await page.waitForTimeout(3000)
  return { page, context }
}
const shot = (page, name) => page.screenshot({ path: path.join(out, 'controls-' + name + '-20261215.jpg'), type: 'jpeg', quality: 62 })
const view = (page) =>
  page.evaluate(async () => {
    const v = await window.lucidGoose.tools.call('get_view')
    return { target: v.target, eye: v.eye, camera: v.camera, time: v.time, altitude: v.globe?.altitude_m }
  })
// A vertical touch or mouse drag on an element, in steps (scalar-scrub.js reads pointer moves).
async function drag(page, selector, dy, touch) {
  await page.locator(selector).scrollIntoViewIfNeeded()
  const b = await page.locator(selector).boundingBox()
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    for (let i = 1; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - (dy * i) / 10 }] })
      await page.waitForTimeout(60)
    }
    await page.waitForTimeout(300)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    for (let i = 1; i <= 10; i++) {
      await page.mouse.move(x, y - (dy * i) / 10)
      await page.waitForTimeout(60)
    }
    await page.waitForTimeout(300)
    await page.mouse.up()
  }
}
async function longPress(page, selector, touch) {
  const b = await page.locator(selector).boundingBox()
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await page.waitForTimeout(900)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.waitForTimeout(900)
    await page.mouse.up()
  }
  await page.waitForTimeout(500)
}

try {
  for (const size of SIZES) {
    const touch = size.mobile
    // ---- Moglob: Time, a shot, Place, a drag, Undo, Share, reload from the link, Tools
    {
      const { page, context } = await open(size, '#moglob?view=aerial')
      await page.click('#time-place-open')
      await page.waitForTimeout(1200)
      check(await page.evaluate(() => document.querySelector('#time-place').open), size.name + ': the sheet opens')
      check((await page.getAttribute('#time-place-open', 'aria-expanded')) === 'true', size.name + ': aria-expanded on the clock')
      await page.click('[data-shot="proposal-midnight"]')
      await page.waitForTimeout(7000)
      let v = await view(page)
      check(Math.abs(v.target.lon + 0.026583) < 1e-5 && v.time?.instant === '2026-12-14T00:00:00Z' && v.time.look === 'night', size.name + ': shot "proposal at midnight" moves and sets the time')
      await page.click('[data-event="dusk"]')
      await page.waitForTimeout(2500)
      v = await view(page)
      check(v.time?.instant === '2026-12-14T16:31:00Z', size.name + ': Dusk sets 16:31 UTC on 14 December (' + v.time?.instant + ')')
      await shot(page, 'time-' + size.name)
      await page.click('#tp-tab-place')
      await page.waitForTimeout(800)
      const h0 = v.camera.heading_deg
      await drag(page, '#time-place input[aria-label^="Heading"]', 70, touch)
      await page.waitForTimeout(2000)
      v = await view(page)
      check(Math.abs(v.camera.heading_deg - h0) > 20, size.name + ': a drag on Heading turns the view (' + h0 + ' -> ' + v.camera.heading_deg + ')')
      await page.click('#time-place button[aria-label="Undo"]')
      await page.waitForTimeout(2000)
      v = await view(page)
      check(Math.abs(v.camera.heading_deg - h0) < 1, size.name + ': Undo turns it back (' + v.camera.heading_deg + ')')
      await page.fill('#time-place .tp-search', 'canada')
      await page.waitForTimeout(2500)
      await shot(page, 'place-' + size.name)
      await page.click('#tp-tab-share')
      await page.waitForTimeout(800)
      const url = await page.inputValue('#time-place .tp-url')
      check(/#moglob\?view=.*lon=.*lat=.*time=/.test(url), size.name + ': share link ' + url.replace('https://goose.test/', ''))
      await shot(page, 'share-' + size.name)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(300)
      const after = await page.evaluate(() => [document.querySelector('#time-place').open, document.activeElement?.id])
      check(!after[0] && after[1] === 'time-place-open', size.name + ': Escape closes, focus returns to the clock')
      // Tools: long press, run go_to
      await longPress(page, '#time-place-open', touch)
      check(await page.evaluate(() => document.querySelector('#tools-panel').open), size.name + ': a long press opens Tools')
      await page.selectOption('#tool-name', 'set_time')
      await page.fill('#tool-arg-time', '2026-12-14T12:00Z')
      await page.click('#tools-panel .tp-apply')
      await page.waitForTimeout(1500)
      const result = await page.textContent('#tools-panel .tool-result')
      check(/"sun_elevation_deg"/.test(result), size.name + ': Run shows the result as JSON')
      await page.selectOption('#tool-name', 'go_to')
      await drag(page, '#tool-arg-pitch_deg', 60, touch)
      check(Number(await page.inputValue('#tool-arg-pitch_deg')) > 5, size.name + ': a drag sets a number field of a tool')
      check((await page.$$('#tools-panel .tool-history li')).length >= 1, size.name + ': history lists the call')
      await shot(page, 'tools-' + size.name)
      await context.close()
      // The link reloads to the same place and time.
      const { page: p2, context: c2 } = await open(size, url.slice(url.indexOf('#')))
      const v2 = await view(p2)
      check(Math.abs(v2.target.lon - v.target.lon) < 1e-4 && v2.time?.instant === '2026-12-14T16:31:00Z', size.name + ': the link opens the same place and time')
      await c2.close()
    }
    // ---- Drift City on the engine
    {
      const { page, context } = await open(size, '#titancity')
      await page.click('#time-place-open')
      await page.waitForTimeout(1200)
      await page.click('[data-shot="aerial"]')
      await page.waitForTimeout(4000)
      const v = await view(page)
      check(v.time?.look === 'day', size.name + ': titancity shot Aerial sets day')
      await shot(page, 'titan-' + size.name)
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(failures.length ? failures.length + ' failed' : 'all passed')
process.exit(failures.length ? 1 : 0)
