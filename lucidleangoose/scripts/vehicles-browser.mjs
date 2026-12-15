// Headless check of the vehicles (docs/vehicles-20261215.md): the cab rank by
// One Canada Square and a driving cab in #moglob by day and at night, the
// robotaxis in #titancity; fleet state (levels of detail, triangles, draws) and
// the GPU time of the scene pass (?gputime=split) with and without the cabs.
// vite build into a scratch folder (never app/), Chromium headless shell with
// WebGPU on Dawn's SwiftShader, ?offscreen, requests answered from the build and
// the local londat and Moglob clones, as scripts/night-browser.mjs.
//   node scripts/vehicles-browser.mjs [--dist <built app>] [--out <dir>] [--wait <s>] [--time <s>] [--only moglob|titan|timing]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
// SOFTWARE RENDERER: relative numbers only.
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-vehicles-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out')
const WAIT = Number(arg('wait')) || 20
const TIME = Number(arg('time')) || 20
const only = arg('only')
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const report = { chromium: browser.version(), shots: [], timing: [] }
const errors = []
async function open(route) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(String(e.message)))
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 200)))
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
  await page.goto('https://goose.test/?offscreen&gputime=split' + route)
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, { timeout: 300000, polling: 500 })
  return { page, context }
}
const call = (page, name, a) => page.evaluate(([n, x]) => window.lucidGoose.tools.call(n, x), [name, a])
const shot = async (page, name) => {
  const file = 'vehicles-' + name + '-20261215.jpg'
  if (out) await page.screenshot({ path: path.join(out, file), type: 'jpeg', quality: 70 })
  return file
}
async function sceneTime(page, seconds) {
  return page.evaluate(async (s) => {
    const c = window.player.stage.timing.channel('page')
    c.scene.reset()
    const end = performance.now() + s * 1000
    while (performance.now() < end) {
      window.player.stillFrame = null
      await new Promise((f) => setTimeout(f, 200))
    }
    return c.scene.summary()
  }, seconds)
}

try {
  if (!only || only === 'moglob') {
    const { page, context } = await open('#moglob?view=aerial')
    // Where the rank and the first driver are, as lon/lat (frame.toGeodetic).
    const where = async (which) =>
      page.evaluate((w) => {
        const m = window.lucidGoose.world.moglob
        const c = m.traffic
        const p = w === 'rank' ? c.rank[1] : c.drivers.drivers[0]
        const g = m.frame.toGeodetic([p.x, 4, p.z])
        return { lon: g.lon ?? g[0], lat: g.lat ?? g[1], yaw: p.yaw }
      }, which)
    for (const [name, time] of [
      ['rank-day', '2026-12-14T12:00Z'],
      ['rank-night', '2026-12-14T20:00Z'],
    ]) {
      await call(page, 'set_time', { time })
      const r = await where('rank')
      const heading = ((r.yaw * 180) / Math.PI + 140 + 360) % 360
      await call(page, 'go_to', { lon: r.lon, lat: r.lat, range_m: 15, pitch_deg: 9, heading_deg: heading, animate: false })
      await page.waitForTimeout(WAIT * 1000)
      const stats = await page.evaluate(() => ({ ...window.lucidGoose.world.moglob.traffic.fleet.stats, look: window.lucidGoose.world.preset.night ? 'night' : 'day', sunUp: window.lucidGoose.world.sky?.sunUp }))
      report.shots.push({ name, time, image: await shot(page, name), stats })
      console.error(name, JSON.stringify(stats))
    }
    // A driving cab, the camera behind it (the world paused for the capture so it holds still).
    for (const [name, time] of [
      ['street-day', '2026-12-14T11:00Z'],
      ['street-night', '2026-12-14T19:30Z'],
    ]) {
      await call(page, 'set_time', { time })
      // the cars drive for a moment, then hold still (speed 0: world time stops, the frames go on)
      await page.evaluate(() => (window.player.speed = 1))
      await page.waitForTimeout(4000)
      await page.evaluate(() => (window.player.speed = 0))
      const r = await where('driver')
      const heading = ((r.yaw * 180) / Math.PI + 200 + 360) % 360
      await call(page, 'go_to', { lon: r.lon, lat: r.lat, range_m: 13, pitch_deg: 7, heading_deg: heading, animate: false })
      await page.waitForTimeout(WAIT * 1000)
      const stats = await page.evaluate(() => ({ ...window.lucidGoose.world.moglob.traffic.fleet.stats, look: window.lucidGoose.world.preset.night ? 'night' : 'day' }))
      report.shots.push({ name, time, image: await shot(page, name), stats })
      console.error(name, JSON.stringify(stats))
    }
    await page.evaluate(() => (window.player.speed = 1))
    await context.close()
  }
  if (!only || only === 'timing') {
    // The same street pose at the rank, by day and at night, with and without the cabs.
    for (const route of ['#moglob?view=aerial', '#moglob?view=aerial&traffic=0&rank=0']) {
      const { page, context } = await open(route)
      const r = await page.evaluate(() => {
        const m = window.lucidGoose.world.moglob
        // the rank's place, from the roads, also when the cabs are off
        const g = m.frame.toGeodetic([-9, 4, 39.3])
        return { lon: g.lon ?? g[0], lat: g.lat ?? g[1] }
      })
      for (const time of ['2026-12-14T12:00Z', '2026-12-14T20:00Z']) {
        await call(page, 'set_time', { time })
        await call(page, 'go_to', { lon: r.lon, lat: r.lat, range_m: 15, pitch_deg: 9, heading_deg: 40, animate: false })
        await page.waitForTimeout(8000)
        const scene = await sceneTime(page, TIME)
        const draws = await page.evaluate(() => window.lucidGoose.world.moglob.traffic?.fleet.stats ?? null)
        report.timing.push({ route, time, scene, cabs: draws })
        console.error('timing', route, time, JSON.stringify(scene), JSON.stringify(draws))
      }
      await context.close()
    }
  }
  if (!only || only === 'titan') {
    const { page, context } = await open('#titancity')
    await page.waitForTimeout(WAIT * 1000)
    const r = await page.evaluate(() => {
      const t = window.lucidGoose.world.robotaxis
      return t ? { count: t.count(), stats: t.fleet.stats, at: t.first() } : null
    })
    report.titan = r
    console.error('titan', JSON.stringify(r))
    for (const look of r?.at ? ['day', 'night'] : []) {
      await call(page, 'set_time', { time: look })
      await page.evaluate(() => {
        const v = window.lucidGoose.world.robotaxis.first()
        window.player.camera.position.fromArray(v.eye)
        window.player.controls.target.fromArray(v.target)
        window.player.camera.lookAt(window.player.controls.target)
      })
      // the next frames choose the robotaxis' detail from the new eye: wait for a near one
      await page.waitForFunction(() => window.lucidGoose.world.robotaxis.fleet.stats.lod[0] > 0, null, { timeout: 240000, polling: 1000 }).catch(() => {})
      await page.waitForTimeout(WAIT * 1000)
      report.shots.push({ name: 'robotaxi-titan-' + look, image: await shot(page, 'robotaxi-titan-' + look), stats: await page.evaluate(() => window.lucidGoose.world.robotaxis.fleet.stats) })
    }
    await context.close()
  }
} finally {
  await browser.close()
}
report.page_errors = errors.slice(0, 20)
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, 'vehicles-browser.json'), text)
console.log(text)
