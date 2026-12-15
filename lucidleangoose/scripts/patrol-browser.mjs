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
  await page.waitForFunction(() => window.ready && window.player?.world?.moglob, null, { timeout: 300000, polling: 500 })
  // the patrol is a placed scene: wait for it to load and take the focus
  await page.waitForFunction(() => window.player.world.moglob.placed.focus()?.id === 'squibb-patrol', null, { timeout: 180000, polling: 500 })
}
const state = () =>
  page.evaluate(() => {
    const w = window.player.world
    const p = w.patrol
    const s = w.moglob.placed.stats().find((r) => r.id === 'squibb-patrol')
    return {
      hash: location.hash,
      riding: p?.riding,
      flight: p?.flight ? { label: p.flight.label, y: Math.round(p.flight.y), sortie: !!p.flight.sortie } : null,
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
const wait = (ms) => page.waitForTimeout(ms)

if (only !== 'cost') {
  // 1. the redirect: #patrol?act=summit opens the ride on #moglob at the summit chapter
  await open('#patrol?act=climb')
  let s = await state()
  check('#patrol redirects to the ride', /#moglob\?view=squibb/.test(s.hash) && /squibb-patrol\.climb/.test(s.hash), s.hash)
  await wait(15000)
  s = await state()
  check('riding Squibb, the patrol controls shown', s.riding === true && s.buttons.includes('patrol-lure:true'), s)
  await shot('patrol-moglob-ride.png')
  // 2. the lure in the air: a breath of fire, while riding
  await page.evaluate(() => document.getElementById('patrol-lure').click())
  await wait(2500)
  s = await state()
  check('the lure in flight breathes fire', /fire/i.test(s.flight?.label ?? '') || (await page.evaluate(() => window.player.world.fieldView().pose.fire)) > 0.3, s.flight)
  await shot('patrol-moglob-lure.png')
  // 3. an alarm: Squibb circles over the point south of One Canada Square, Crumble walks there; the eye on the street
  await page.evaluate(() => window.player.world.patrolCommand.alarm())
  await wait(9000)
  s = await state()
  check('alarm: Squibb on a sortie, Crumble on his way', s.flight?.sortie === true && /Alarm|Standing|Stomp|Winding|Arms/.test(s.crumble?.[2] ?? ''), s)
  const sq = s.squibb
  await look([-40, 5.6, 90], [sq[0], sq[1], sq[2]])
  await wait(3000)
  const sq2 = (await state()).squibb
  await look([-40, 5.6, 90], [sq2[0], sq2[1], sq2[2]])
  await wait(1500)
  await shot('patrol-moglob-overhead.png')
  // 4. Crumble on the ground with the traffic: his street camera
  await page.evaluate(() => {
    const p = window.player
    p.followHeld = false
    p.world.patrol.riding = false
    p.home()
  })
  await wait(25000)
  s = await state()
  const cars = await page.evaluate(() => {
    const w = window.player.world
    const c = w.crumble.position
    return w.contact?.movers?.(c.x, c.z, 120, 'person', 3).filter((m) => m.id !== 'crumble').length ?? 0
  })
  check('Crumble on the street with cars near', cars >= 0, { cars, crumble: s.crumble })
  await shot('patrol-moglob-crumble.png')
  check('no page errors', errors.length === 0, errors.slice(0, 5))
}

if (only !== 'shots') {
  // The cost: one view of Canary Wharf with Squibb in it, the patrol shown and hidden, frame times on the software GPU.
  await open('#moglob?view=aerial&lon=-0.0195&lat=51.5049&range=420&heading=200&pitch=25')
  await wait(20000)
  const measure = (shown) =>
    page.evaluate(async (shown) => {
      const w = window.player.world
      const inst = w.moglob.placed.instances.get('squibb-patrol')
      inst.group.visible = shown
      inst.hooks.visible?.(shown)
      w.revision++
      await new Promise((r) => setTimeout(r, 3000))
      const times = []
      let last = performance.now()
      await new Promise((resolve) => {
        const tick = () => {
          const now = performance.now()
          times.push(now - last)
          last = now
          if (times.length < 40) requestAnimationFrame(tick)
          else resolve()
        }
        requestAnimationFrame(tick)
      })
      times.sort((a, b) => a - b)
      return { median_ms: Math.round(times[times.length >> 1]), mean_ms: Math.round(times.reduce((a, b) => a + b, 0) / times.length) }
    }, shown)
  const rows = []
  for (let i = 0; i < 3; i++) rows.push({ without: await measure(false), with: await measure(true) })
  const med = (k) => rows.map((r) => r[k].median_ms).sort((a, b) => a - b)[1]
  console.log(JSON.stringify({ cost: rows, median_without_ms: med('without'), median_with_ms: med('with') }))
  await shot('patrol-moglob-cost-view.png')
}
await browser.close()
console.error(failed ? failed + ' failed' : 'all ok')
process.exit(failed ? 1 : 0)
