// Headless check of the placed scenes in #moglob (worlds/placed.js,
// docs/multiverse-20261215.md section 0a): open the whale's link, see it
// stream in at Greenland Dock and capture it; travel by go_to {link} to the
// fox fight in Ken Wood, see the whale freed and the foxes streamed in, and
// capture them; list_places names both. 390 x 844, Chromium headless shell
// with WebGPU on SwiftShader, requests answered from the build and the local
// londat and Moglob clones (as navigation-browser.mjs).
//   node scripts/placed-browser.mjs [--dist <built app>] [--out docs/img]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'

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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-placed-'))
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
  console.error((ok ? 'ok   ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? null))
}
const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
page.on('console', (m) => m.type() === 'warning' && /placed/.test(m.text()) && errors.push(m.text()))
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
const frames = (n) =>
  page.evaluate(
    (n) =>
      new Promise((res) => {
        let k = 0
        const f = () => (++k >= n ? res() : requestAnimationFrame(f))
        requestAnimationFrame(f)
      }),
    n,
  )
const stats = () => page.evaluate(() => window.player.world.moglob?.placed?.stats() ?? null)
const stateOf = async (id) => (await stats())?.find((s) => s.id === id)?.state ?? null
async function until(id, want, ms = 240000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if ((await stateOf(id)) === want) return true
    await page.waitForTimeout(500)
  }
  return false
}
// Software rendering is slow: let the tiles and the first frames of the scene in before a capture.
const settle = async () => {
  await page.waitForTimeout(12000)
  await frames(8)
}
const shot = async (name) => {
  await settle()
  return page.screenshot({ path: path.join(out, 'placed-' + name + '-20261215.jpg'), type: 'jpeg', quality: 80 })
}
const whale = PLACED.find((p) => p.id === 'whale')
const foxes = PLACED.find((p) => p.id === 'fox-fight')

// 1. The whale's link: #moglob at Greenland Dock.
await page.goto('https://goose.test/?offscreen' + placedLink(whale))
await page.waitForFunction(() => window.ready && window.player?.view && window.player.world.moglob?.placed, null, { timeout: 300000, polling: 500 })
check('whale streams in at Greenland Dock', await until('whale', 'active'), await stats())
check('fox fight not loaded 12 km away', (await stateOf('fox-fight')) === 'away', await stats())
await frames(6)
const whaleNow = await page.evaluate(() => {
  const w = window.player.world
  const inst = w.moglob.placed.instances.get('whale')
  const m = inst.group.matrixWorld.elements
  const g = w.globe.geodetic([m[12] / 0.1, m[13] / 0.1, m[14] / 0.1])
  return { lon: g.lon, lat: g.lat, frame_y_m: inst.group.matrix.elements[13] / 0.1, seaY: w.globe.seaY(m[12] / 0.1, m[14] / 0.1) }
})
check('whale anchored on the water at the dock', Math.abs(whaleNow.lon - whale.anchor.lon) < 1e-5 && Math.abs(whaleNow.lat - whale.anchor.lat) < 1e-5 && Math.abs(whaleNow.frame_y_m - whaleNow.seaY) < 0.01, whaleNow)
// The sky and the water's mirror come in after the first frames (an early capture shows olive water).
await page.waitForTimeout(25000)
// The whale breaches as a person comes within 150 m (its 'breach' event); capture it in the air: start the
// breach again and pause the clock in the page on the first frame with the body out of the water.
const airborne = await page.evaluate(
  () =>
    new Promise((res) => {
      const p = window.player
      const placed = p.world.moglob.placed
      placed.instances.get('whale').hooks.trigger('breach')
      const t0 = performance.now()
      const look = () => {
        const now = placed.stats().find((s) => s.id === 'whale')?.now
        if (now && now.phase_s > -0.5 && now.phase_s < 0.4 && now.height_m > 0.5) {
          p.paused = true
          return res(now)
        }
        if (performance.now() - t0 > 120000) return res(null)
        requestAnimationFrame(look)
      }
      look()
    }),
)
check('the whale breaches (its event)', !!airborne, airborne)
await shot('whale')
await page.evaluate(() => (window.player.paused = !window.player.paused))

// 2. list_places names both, on Earth, with their links.
const places = await page.evaluate(() => window.lucidGoose.tools.call('list_places', {}))
const placedRows = (places.places ?? places).filter?.((p) => p.kind === 'placed') ?? []
check('list_places gives the placed scenes on Earth', placedRows.length === 2 && placedRows.every((p) => p.body === 'earth' && p.link.startsWith('#moglob?')), placedRows.map((p) => [p.id, p.link]))

// 3. Travel to the fox fight by its link, in the same world (no scene load).
await page.evaluate(() => (window.__placedWorld = window.player.world))
const moved = await page.evaluate((link) => window.lucidGoose.tools.call('go_to', { link }), placedLink(foxes))
check('go_to {link} to Ken Wood', !moved?.error, moved)
check('fox fight streams in at Ken Wood', await until('fox-fight', 'active'), await stats())
check('whale freed after the person left Greenland Dock', await until('whale', 'away', 30000), await stats())
check('same world, no scene load', await page.evaluate(() => window.player.world === window.__placedWorld), null)
await frames(30)
const fox = await page.evaluate(() => window.player.world.moglob.placed.stats().find((s) => s.id === 'fox-fight'))
check('the foxes move (their solver steps)', fox?.now && typeof fox.now.distance_m === 'number', fox)
await shot('foxes')
// A wider view: the glade on the Heath's terrain, with the stand-in wood.
await page.evaluate(() => window.lucidGoose.tools.call('go_to', { lon: -0.1645, lat: 51.5733, range_m: 140, heading_deg: 200, pitch_deg: 62, animate: false }))
await frames(20)
await page.waitForTimeout(4000)
await shot('ken-wood')
// 4. Earth -1: the same place on Earth and on the mirrored Earth, by link (body=earth-1), with no reload.
const earthLink = '#moglob?view=aerial&lon=-0.0195&lat=51.5049&range=900&heading=250&pitch=25'
const mirrorLink = '#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25'
await page.evaluate((link) => window.lucidGoose.tools.call('go_to', { link }), earthLink)
await shot('earth')
const onEarth = await page.evaluate(() => window.lucidGoose.tools.call('get_view', {}))
const mirrored = await page.evaluate((link) => window.lucidGoose.tools.call('go_to', { link }), mirrorLink)
await shot('earth-1')
const onMirror = await page.evaluate(() => window.lucidGoose.tools.call('get_view', {}))
check(
  'Earth -1 by link: body, lon and heading in the mirrored Earth, the same world',
  onMirror.globe?.body === 'earth-1' &&
    Math.abs(onMirror.target.lon - 0.0195) < 1e-4 &&
    Math.abs(onMirror.camera.heading_deg - 110) < 0.5 &&
    /body=earth-1/.test(onMirror.share_hash) &&
    (await page.evaluate(() => window.player.world === window.__placedWorld)),
  { mirrored: mirrored?.link, target: onMirror.target, heading: onMirror.camera?.heading_deg, share: onMirror.share_hash, earth: onEarth.share_hash },
)
check('Earth -1 mirrors the projection', await page.evaluate(() => window.player.camera.projectionMatrix.elements[0] < 0), null)
await page.evaluate(() => window.lucidGoose.tools.call('go_to', { body: 'earth' }))
await frames(2)
check('back to Earth', await page.evaluate(() => window.player.camera.projectionMatrix.elements[0] > 0), null)
// 5. The multiverse map: Greenland Dock and Hampstead Heath on Earth, Earth -1 beside it.
await page.evaluate(() => window.lucidGoose.tools.call('go_to', { link: '#multiverse' }))
await page.waitForSelector('.mv-marker', { timeout: 60000 })
// Zoom in on Earth (the Earth button), so that London's sites part.
await page.click('.mv-jumps button[data-body="earth"]')
await page.waitForTimeout(1500)
const labels = await page.$$eval('.mv-marker', (ns) => ns.map((n) => n.getAttribute('aria-label')))
check('the map shows Earth -1 and the placed sites', labels.some((l) => /Earth -1/.test(l)) && labels.some((l) => /Greenland Dock|Hampstead Heath/.test(l)), labels)
await page.screenshot({ path: path.join(out, 'placed-map-20261215.jpg'), type: 'jpeg', quality: 80 })
check('no page errors', errors.length === 0, errors.slice(0, 5))
console.log(JSON.stringify({ failed, stats: await stats() }, null, 1))
await browser.close()
process.exit(failed ? 1 : 0)
