// Headless check of the multiverse map (#multiverse) and of deep links into scenes
// (docs/multiverse-20261215.md) at 390 x 844 with touches sent by CDP: the map opens with
// every site, a pinch zooms, a two-finger slide pans, a tap opens a site's card, Go travels
// (fly, fade, load), Scenes > Map returns, and links round-trip through a page load
// (open a link, get_view share_url, reload it, the same link). Captures go to
// docs/img/multiverse-*-20261215.jpg. vite build into a scratch folder (never app/),
// Chromium headless shell with WebGPU on SwiftShader, requests answered from the build and
// the local londat and Moglob clones, as navigation-browser.mjs.
//   node scripts/multiverse-browser.mjs [--dist <built app>] [--out <dir>]
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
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
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-mv-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out') || path.join(ROOT, 'docs/img')
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const W = 390,
  H = 844

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
let failed = 0
const check = (name, ok, detail) => {
  if (!ok) failed++
  console.error((ok ? 'ok   ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? ''))
}
const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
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
const cdp = await context.newCDPSession(page)
const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
const shot = (name) => page.screenshot({ path: path.join(out, 'multiverse-' + name + '-20261215.jpg'), type: 'jpeg', quality: 80 })
const wait = (ms) => page.waitForTimeout(ms)
const ready = () => page.waitForFunction(() => window.ready && window.player?.world, null, { timeout: 240000, polling: 500 })
const view = () => page.evaluate(() => window.lucidGoose.tools.call('get_view'))

// 1. The map, opened directly
await page.goto('https://goose.test/?offscreen#multiverse')
await page.waitForSelector('#multiverse:not([hidden]) .mv-marker', { timeout: 60000 })
await wait(300)
let st = await page.evaluate(() => window.lucidGoose.map.state())
const ids = st.clusters.flatMap((c) => c.sites)
check('map shows every site', ['canary-wharf', 'drift-city', 'lucid-gallery', 'pocket:dragon', 'earth-orbit'].every((s) => ids.includes(s)), ids)
const markers = await page.$$eval('.mv-marker', (b) => b.map((x) => { const r = x.getBoundingClientRect(); return [r.width, r.height] }))
check('markers are 44 px targets', markers.every(([w, h]) => w >= 43.5 && h >= 43.5), markers)
await shot('map-phone')

// 2. Pinch on Titan, then a two-finger slide
const k0 = st.cam.k
const T = await page.evaluate(() => {
  const s = window.lucidGoose.map.state()
  const c = s.clusters.find((c) => c.sites.includes('drift-city'))
  return [c.x, c.y + document.querySelector('.mv-stage').getBoundingClientRect().top]
})
await touch('touchStart', [[T[0] - 30, T[1]], [T[0] + 30, T[1]]])
for (let i = 1; i <= 10; i++) {
  await touch('touchMove', [[T[0] - 30 - i * 12, T[1]], [T[0] + 30 + i * 12, T[1]]])
  await wait(16)
}
await touch('touchEnd', [])
await wait(200)
st = await page.evaluate(() => window.lucidGoose.map.state())
check('pinch zooms in', st.cam.k > k0 * 2.5, { k0, k: st.cam.k })
const titanParted = st.clusters.filter((c) => c.sites.some((s) => ['drift-city', 'kraken-mare'].includes(s)))
check('pinch parts the Titan sites', titanParted.length === 2, titanParted)
const y0 = st.cam.y
await touch('touchStart', [[150, 500], [240, 500]])
for (let i = 1; i <= 8; i++) {
  await touch('touchMove', [[150, 500 + i * 15], [240, 500 + i * 15]])
  await wait(16)
}
await touch('touchEnd', [])
await wait(200)
st = await page.evaluate(() => window.lucidGoose.map.state())
check('two-finger slide pans', st.cam.y < y0 - 20, { y0, y: st.cam.y })
await shot('titan-phone')

// 3. The Earth-to-Titan flight (a capture half way), then the card of Canary Wharf by a tap
await page.evaluate(() => window.lucidGoose.map.fly({ x: 0, y: -40, k: 1.6 }, 0))
const flight = page.evaluate(() => window.lucidGoose.map.fly({ x: 0, y: 760, k: 1.6 }, 2400))
await wait(1100)
await shot('flight-phone')
const mid = await page.evaluate(() => window.lucidGoose.map.state().cam)
await flight
check('the flight zooms out between Earth and Titan', mid.k < 1.0, mid)
await page.evaluate(() => window.lucidGoose.map.fly({ x: 0, y: 0, k: 1.4 }, 0))
await wait(100)
const cw = await page.evaluate(() => {
  const s = window.lucidGoose.map.state()
  const c = s.clusters.find((c) => c.sites.includes('canary-wharf'))
  return [c.x, c.y + document.querySelector('.mv-stage').getBoundingClientRect().top]
})
await touch('touchStart', [cw])
await touch('touchEnd', [])
await page.waitForSelector('.mv-card:not([hidden])', { timeout: 5000 }).catch(() => {})
const cardTitle = await page.$eval('#mv-card-title', (e) => e.textContent).catch(() => null)
check('a tap opens the site card', /Canary Wharf/.test(cardTitle ?? ''), cardTitle)
await shot('card-phone')

// 4. Go: Docklands loads after the fade; get_view gives a link of the scene
await page.click('.mv-place[aria-label^="Go to Docklands"]')
await page.waitForFunction(() => location.hash.startsWith('#london'), null, { timeout: 10000 })
await ready()
await wait(800)
let v = await view()
check('travel opened Docklands', v.world?.id === 'london', v.world)
check('get_view gives share_url', /^https:\/\/goose\.test\/.*#london\?/.test(v.share_url ?? ''), v.share_url)
check('the fade lifted', await page.$eval('#mv-veil', (e) => !e.classList.contains('on')))

// 5. Scenes > Map returns to the map, with "you are here"
await page.evaluate(() => document.querySelector('#scene-picker').click())
await page.click('#open-map')
await page.waitForSelector('#multiverse:not([hidden])')
const here = await page.$$eval('.mv-marker.current', (b) => b.map((x) => x.getAttribute('aria-label')))
check('back on the map, the current site is marked', here.some((l) => /Canary Wharf/.test(l)), here)

// 6. Round trips through a page load: a pocket world, a Lucid artwork, Docklands
async function roundTrip(route, change) {
  await page.goto('https://goose.test/?offscreen' + route)
  await ready()
  await wait(500)
  await page.evaluate((a) => window.lucidGoose.tools.call('go_to', { ...a, animate: false }), change)
  const a = await view()
  await page.goto('about:blank')
  await page.goto(a.share_url.replace('https://goose.test/', 'https://goose.test/?offscreen'))
  await ready()
  await wait(800)
  const b = await view()
  check('round trip ' + route, a.share_hash === b.share_hash, { a: a.share_hash, b: b.share_hash })
  return b
}
await roundTrip('#dragon', { point: [0, 1, 0], range_m: 9, heading_deg: 40, pitch_deg: 18 })
await roundTrip('#lucid/nature/sunflower', { point: [0, 0.5, 0], range_m: 4, heading_deg: 300, pitch_deg: 12 })
await roundTrip('#london', { lon: -0.0195, lat: 51.5049, range_m: 400, heading_deg: 250, pitch_deg: 30 })
// The Share tab of the sheet in a Lucid scene
await page.goto('https://goose.test/?offscreen#lucid/nature/sunflower')
await ready()
await wait(800)
await page.click('#time-place-open')
await page.click('#tp-tab-share')
await wait(400)
const url = await page.$eval('#time-place .tp-url', (e) => e.value)
check('Share tab gives the Lucid scene link', /#lucid\/nature\/sunflower\?/.test(url), url)
await shot('share-phone')

check('no page errors', errors.length === 0, errors)
await browser.close()
console.error(failed ? failed + ' failed' : 'all passed')
process.exit(failed ? 1 : 0)
