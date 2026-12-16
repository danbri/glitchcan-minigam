// Headless frame strips of the shared flight system (docs/flight-20261215.md): three flights by fly_to, eight
// frames each at 390 x 844, and a flight during which a finger drags to look round (the path goes on). Also the
// state get_flight reports and any page errors. WebGPU on SwiftShader: slow (a few frames a second), so the frames
// are taken when get_flight's progress passes k/7, not at fixed times.
//   node scripts/flight-browser.mjs [--dist <built app>] [--out <dir>] [--stamp 20261216] [--only street|stromboli|titan|drag|link]
// --only link: the deep links that fly (fly=1, docs/flight-20261215.md section 10) start a flight on load.
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
// Lessons: skills/flight/SKILL.md.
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-flight-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out') ?? path.join(ROOT, 'docs/img')
const only = arg('only')
const stamp = arg('stamp') ?? '20261216'
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const W = 390,
  H = 844

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function open(hash) {
  // a new world: a hash change keeps the page, and the world before is still there until the new one is built
  await page.evaluate(() => (window.__flightBefore = window.player?.world ?? null)).catch(() => {})
  await page.goto('http://goose.test/' + hash)
  await page.waitForFunction(() => window.lucidGoose?.tools && window.player?.world && window.player.world !== window.__flightBefore && window.player.stage, null, { timeout: 180000 })
  // let the first tiles and cells come in
  await sleep(8000)
}
const call = (name, args) => page.evaluate(([n, a]) => window.lucidGoose.tools.call(n, a), [name, args])
const flight = () => call('get_flight', {})
async function waitProgress(p, timeout = 240000) {
  const t0 = Date.now()
  for (;;) {
    const f = await flight()
    if (f.progress >= p || f.status !== 'moving' || Date.now() - t0 > timeout) return f
    await sleep(150)
  }
}
async function strip(name, frames, label) {
  // eight frames side by side at half size, with the progress under each
  const shots = frames.map((f) => ({ src: 'data:image/jpeg;base64,' + f.png.toString('base64'), note: f.note }))
  const p2 = await context.newPage()
  await p2.setViewportSize({ width: (W / 2) * shots.length, height: H / 2 + 22 })
  await p2.setContent(
    '<body style="margin:0;background:#111;color:#ddd;font:12px system-ui;display:flex">' +
      shots.map((s) => `<figure style="margin:0;width:${W / 2}px"><img src="${s.src}" width="${W / 2}" height="${H / 2}" style="display:block"><figcaption style="padding:3px 4px">${s.note}</figcaption></figure>`).join('') +
      '</body>',
  )
  await p2.waitForTimeout(200)
  const file = path.join(out, name)
  await p2.screenshot({ path: file, type: 'jpeg', quality: 72, fullPage: true })
  await p2.close()
  console.log('strip', file, label)
}
async function flyStrip(name, args, label) {
  // the flight holds at once: the first frame is its start
  const r = await page.evaluate(async (a) => {
    const r = await window.lucidGoose.tools.call('fly_to', a)
    const f = window.player.flight
    f?.pause?.(true)
    // the renderer draws a frame every second or more here: the flight's clock runs at a tenth, so that one frame
    // does not jump a fifth of the flight (it went from 50 % to 100 % in one frame)
    if (f) f.rate = 0.1
    return r
  }, args)
  console.log(name, 'fly_to', JSON.stringify(args), '->', JSON.stringify({ duration_s: r.duration_s, flight: r.flight }))
  const frames = []
  for (let k = 0; k < 8; k++) {
    if (k === 7) await page.evaluate(() => window.player.flight && (window.player.flight.rate = 1))
    const f = k === 7 ? await waitArrive() : await holdAt(k / 7)
    frames.push({ png: await shot(), note: `${Math.round((f.progress ?? 1) * 100)}% ${f.looking_at ? '· ' + f.looking_at : ''} ${f.height_m != null ? '· ' + fmtH(f.height_m) : ''}` })
  }
  await strip(name, frames, label)
  return r
}
// the renderer is slow here: the flight holds (run.pause) at each frame's progress until a new frame is drawn,
// then goes on
const pause = (on) => page.evaluate((on) => window.player.flight?.pause?.(on), on)
async function holdAt(p) {
  await pause(false)
  const f = await waitProgress(p)
  await pause(true)
  return f
}
async function shot() {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  await sleep(2500)
  const png = await page.screenshot({ type: 'jpeg', quality: 80 })
  await pause(false)
  return png
}
const fmtH = (m) => (m >= 1e6 ? (m / 1e3).toFixed(0) + ' km' : m >= 1e4 ? (m / 1e3).toFixed(1) + ' km' : m + ' m')
async function waitArrive(timeout = 240000) {
  const t0 = Date.now()
  for (;;) {
    const f = await flight()
    if (f.status !== 'moving' || Date.now() - t0 > timeout) {
      await sleep(1500)
      return f
    }
    await sleep(250)
  }
}

const todo = only ? only.split(',') : ['street', 'stromboli', 'drag', 'titan', 'link']
const report = {}
if (todo.includes('street') || todo.includes('stromboli') || todo.includes('drag')) {
  await open('#moglob?view=aerial&lon=-0.022050&lat=51.508562&range=70&heading=78.6&pitch=10&time=day')
  if (todo.includes('street')) {
    report.street = await flyStrip('flight-street-' + stamp + '.jpg', { lon: -0.01485, lat: 51.508562, range_m: 70, heading_deg: 258, pitch_deg: 10 }, 'street to street, 500 m east')
  }
  if (todo.includes('drag')) {
    await call('go_to', { lon: -0.02205, lat: 51.508562, range_m: 70, heading_deg: 78.6, pitch_deg: 10, animate: false })
    await sleep(4000)
    const r = await call('fly_to', { lon: -0.01485, lat: 51.508562, range_m: 70, heading_deg: 258, pitch_deg: 10, gaze: 'goal', duration_s: 90 })
    const frames = []
    let f = await holdAt(0.3)
    frames.push({ png: await shot(), note: `${Math.round(f.progress * 100)}% before the drag` })
    // a finger drags to the left: the view turns right, the path goes on
    await touch('touchStart', [[300, 420]])
    for (let k = 1; k <= 12; k++) {
      await touch('touchMove', [[300 - k * 18, 420 + k * 3]])
      await sleep(40)
    }
    f = await flight()
    frames.push({ png: await page.screenshot({ type: 'jpeg', quality: 80 }), note: `${Math.round(f.progress * 100)}% dragging (${f.person_looking ? 'looking round' : '?'})` })
    await sleep(800)
    f = await flight()
    frames.push({ png: await page.screenshot({ type: 'jpeg', quality: 80 }), note: `${Math.round(f.progress * 100)}% held, ${f.status}` })
    await touch('touchEnd', [])
    f = await holdAt(Math.min(0.95, f.progress + 0.15))
    frames.push({ png: await shot(), note: `${Math.round(f.progress * 100)}% released, going back` })
    f = await waitArrive()
    frames.push({ png: await page.screenshot({ type: 'jpeg', quality: 80 }), note: `${f.status}` })
    report.drag = { started: r.flight, end: f }
    await strip('flight-drag-' + stamp + '.jpg', frames, 'a drag to look round mid-flight')
    // a tap stops a flight
    await call('fly_to', { lon: -0.02205, lat: 51.508562, range_m: 70, heading_deg: 78.6, pitch_deg: 10 })
    await waitProgress(0.2)
    await touch('touchStart', [[195, 420]])
    await touch('touchEnd', [])
    await sleep(500)
    report.tap = await flight()
    console.log('tap during a flight ->', JSON.stringify(report.tap))
  }
  if (todo.includes('stromboli')) {
    await call('go_to', { lon: -0.02205, lat: 51.508562, range_m: 600, heading_deg: 78.6, pitch_deg: 30, animate: false })
    await sleep(5000)
    report.stromboli = await flyStrip('flight-stromboli-' + stamp + '.jpg', { lon: 15.213, lat: 38.789, range_m: 6000, heading_deg: 0, pitch_deg: 30 }, 'Canary Wharf to Stromboli')
  }
}
if (todo.includes('titan')) {
  await open('#titancity?place=market_1')
  await sleep(4000)
  report.titan = await flyStrip('flight-titan-saturn-' + stamp + '.jpg', { place: 'saturn' }, 'Titan market to the Saturn system')
}
if (todo.includes('link')) {
  // a deep link with fly=1: the world opens on its default start and flies to the link's place
  report.link = {}
  for (const hash of ['#moglob?view=aerial&lon=15.213&lat=38.789&range=6000&heading=0&pitch=30&time=day&fly=1', '#titancity?place=saturn&fly=1']) {
    await open(hash)
    // the link is applied when the world reports loaded (tiles in), which can be well after the world exists
    let first = await flight()
    for (let t0 = Date.now(); first.status === 'idle' && Date.now() - t0 < 180000; first = await flight()) await sleep(500)
    const end = await waitArrive(400000)
    const view = await call('get_view', {})
    report.link[hash] = { first, end, eye: view.eye ?? view.at ?? null }
    console.log('link', hash, '->', JSON.stringify({ first, end }))
  }
}
console.log(JSON.stringify({ errors: errors.slice(0, 10) }, null, 1))
await browser.close()
