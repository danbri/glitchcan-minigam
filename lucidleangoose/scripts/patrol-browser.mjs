// Headless check and phone-size captures of the patrol at Canary Wharf (#moglob, worlds/moglob-patrol.js;
// docs/patrol-moglob-20261215.md): Squibb overhead from the street, the ride view, Crumble on the ground with the
// traffic, the lure; the redirect of #patrol; and the cost of the patrol against #moglob without it (the same
// view, the patrol's group shown and hidden, frame times on the software GPU: relative only).
//   node scripts/patrol-browser.mjs [--dist <built app>] [--out docs/img] [--only shots|cost]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-patrol-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out') ?? path.join(ROOT, 'docs/img')
const only = arg('only')
fs.mkdirSync(out, { recursive: true })
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
let failed = 0
const check = (name, ok, detail) => {
  if (!ok) failed++
  console.error((ok ? 'ok   ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? null))
}
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 200))
})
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

async function open(hash) {
  await page.goto('https://goose.test/?offscreen' + hash)
  await page.waitForFunction(() => window.ready && window.player?.world?.moglob, null, { timeout: 600000, polling: 500 })
  // the patrol is a placed scene: wait for it to load and take the focus
  await page.waitForFunction(() => window.player.world.moglob.placed.focus()?.id === 'squibb-patrol', null, { timeout: 600000, polling: 500 })
  // a count of presented frames (software frames take seconds on a loaded machine)
  await page.evaluate(() => {
    window.__frames = 0
    const p = window.player
    const prev = p.afterFrame
    p.afterFrame = (...a) => {
      window.__frames++
      return prev?.(...a)
    }
  })
}
// n more presented frames
async function rendered(n = 2) {
  const start = await page.evaluate(() => window.__frames)
  await page.waitForFunction((want) => window.__frames >= want, start + n, { timeout: 900000, polling: 250 })
}
// the clock in the page, stepped by hand (paused: the frames only draw), in steps of 1/30 s
const advance = (seconds) =>
  page.evaluate((seconds) => {
    const p = window.player
    p.paused = true
    for (let t = 0; t < seconds; t += 1 / 30) {
      p.world.step(1 / 30)
      // the follow cameras move with the world (player.updateWorld does this each frame)
      if (!p.followHeld) {
        p.world.patrol?.follow(p.camera, p.controls)
        if (!p.world.patrol?.riding) p.trackingCamera?.follow(p.camera, p.controls)
      }
    }
    p.controls.update()
    p.stillFrame = null
  }, seconds)
const state = () =>
  page.evaluate(() => {
    const w = window.player.world
    const p = w.patrol
    const s = w.moglob.placed.stats().find((r) => r.id === 'squibb-patrol')
    return {
      hash: location.hash,
      riding: p?.riding,
      flight: p?.flight ? { label: p.flight.label, y: Math.round(p.flight.y), sortie: !!p.flight.sortie, fire: Math.round(p.flight.fire * 100) / 100 } : null,
      squibb: p ? p.position.toArray().map((v) => Math.round(v * 10)) : null,
      crumble: w.crumble ? [Math.round(w.crumble.position.x), Math.round(w.crumble.position.z), w.crumble.label] : null,
      now: s?.now,
      buttons: ['wharf-actions', 'wharf-toggle', 'patrol-lure', 'patrol-sound', 'flight-jump', 'patrol-view'].map((id) => id + ':' + !document.getElementById(id).hidden),
      place: document.getElementById('place').textContent,
      title: document.querySelector('h1').textContent,
    }
  })
// the camera at an eye and a target (metres, the Docklands frame), held there (the follow cameras let go)
const look = (eye, target) =>
  page.evaluate(
    ([eye, target]) => {
      const p = window.player
      if (p.world.patrol) p.world.patrol.riding = false
      p.followHeld = true
      p.camera.position.set(eye[0] / 10, eye[1] / 10, eye[2] / 10)
      p.controls.target.set(target[0] / 10, target[1] / 10, target[2] / 10)
      p.controls.update()
      p.stillFrame = null
    },
    [eye, target],
  )
const shot = async (name) => {
  const file = path.join(out, name)
  await page.screenshot({ path: file })
  console.error('shot ' + file)
}
const tier = arg('tier') ?? 'phone'

if (only !== 'cost') {
  // 1. the redirect: #patrol?act=climb opens the ride on #moglob at the tower climb
  await open('#patrol?act=climb&tier=' + tier)
  let s = await state()
  check('#patrol redirects to the ride', /#moglob\?view=squibb/.test(s.hash) && /squibb-patrol\.climb/.test(s.hash), s.hash)
  await rendered(1)
  await advance(14)
  await rendered(2)
  s = await state()
  check('riding Squibb, the patrol controls shown', s.riding === true && s.buttons.includes('patrol-lure:true'), s)
  await shot('patrol-moglob-ride.png')
  // 2. the lure in the air: a breath of fire, while riding (the button in the page)
  await page.evaluate(() => document.getElementById('patrol-lure').click())
  await advance(0.9)
  await rendered(2)
  s = await state()
  const fire = await page.evaluate(() => window.player.world.fieldView().pose.fire)
  check('the lure in flight breathes fire', fire > 0.3, { fire, flight: s.flight })
  await shot('patrol-moglob-lure.png')
  // 3. an alarm: Squibb flies out to circle over the point south of One Canada Square, Crumble walks there; the
  // eye on the street under him
  await page.evaluate(() => window.player.world.patrolCommand.alarm())
  await advance(16)
  s = await state()
  check('alarm: Squibb on a sortie, Crumble on his way or there', s.flight?.sortie === true && typeof s.now?.crumble === 'object', s)
  const sq = s.squibb
  // the eye on the plaza at the alarm point (open ground; an eye picked off Squibb's position stood inside a tower)
  const at = await page.evaluate(() => window.player.world.moglob.placed.stats().find((r) => r.id === 'squibb-patrol').now.log.find((l) => l.what === 'alarm').at)
  await look([at[0] + 8, 1.7, at[1] + 12], [sq[0], sq[1], sq[2]])
  await rendered(2)
  await shot('patrol-moglob-overhead.png')
  // 4. Crumble on the ground with the traffic: his street camera
  await page.evaluate(() => {
    const p = window.player
    p.followHeld = false
    p.world.patrol.riding = false
    p.home()
  })
  await advance(3)
  await rendered(2)
  s = await state()
  const cars = await page.evaluate(() => {
    const w = window.player.world
    const c = w.crumble.position
    const near = new Set()
    for (const m of w.contact?.movers?.(c.x, c.z, 150, 'person', 3) ?? []) if (m.id !== 'crumble') near.add(m.id)
    return [...near]
  })
  check('Crumble on the street with cars near', cars.length > 0, { cars, crumble: s.crumble, now: s.now })
  await shot('patrol-moglob-crumble.png')
  check('no page errors', errors.length === 0, errors.slice(0, 5))
}

if (only !== 'shots') {
  // The cost: one view of Canary Wharf with Squibb in it, the patrol shown and hidden (interleaved), the wall time of
  // presented frames on the software GPU: relative only, and noisy on a shared machine.
  await open('#moglob?view=aerial&lon=-0.0195&lat=51.5049&range=420&heading=200&pitch=25&event=squibb-patrol.summit&tier=' + tier)
  await rendered(2)
  const measure = (shown) =>
    page.evaluate(async (shown) => {
      const w = window.player.world
      const p = window.player
      p.paused = false
      const inst = w.moglob.placed.instances.get('squibb-patrol')
      inst.group.visible = shown
      inst.hooks.visible?.(shown)
      w.revision++
      const wait = (n) => new Promise((r) => { const start = window.__frames; const f = () => (window.__frames >= start + n ? r() : setTimeout(f, 50)); f() })
      await wait(1)
      const t0 = performance.now(),
        f0 = window.__frames,
        work = []
      const prev = p.afterFrame
      p.afterFrame = (...a) => { work.push(p.workMs); return prev(...a) }
      await wait(4)
      p.afterFrame = prev
      return { frame_ms: Math.round((performance.now() - t0) / (window.__frames - f0)), work_ms: Math.round(work.reduce((a, b) => a + b, 0) / work.length) }
    }, shown)
  const rows = []
  for (let i = 0; i < 3; i++) rows.push({ without: await measure(false), with: await measure(true) })
  const med = (k, f) => rows.map((r) => r[k][f]).sort((a, b) => a - b)[1]
  console.log(JSON.stringify({ cost: rows, median_frame_without_ms: med('without', 'frame_ms'), median_frame_with_ms: med('with', 'frame_ms'), median_work_without_ms: med('without', 'work_ms'), median_work_with_ms: med('with', 'work_ms') }))
  await shot('patrol-moglob-cost-view.png')
}
await browser.close()
console.error(failed ? failed + ' failed' : 'all ok')
process.exit(failed ? 1 : 0)
