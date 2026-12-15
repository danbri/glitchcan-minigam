// Headless check of the SDF vehicles (docs/vehicles-20261215.md, section 8):
// captures of the cab rank by day and at night, the robotaxi on Titan and the
// Node editor with the cab's parameters on a phone-size view; and the GPU time
// of the passes (?gputime=split: the pass before the fields, the SDF fields pass,
// the pass after) with 1, 4 and 11 cabs parked near the eye, SDF against the old
// triangle cab (?vehicles=mesh) and no cabs, Crumble and Bramble hidden.
// vite build into a scratch folder (never app/), Chromium headless shell with
// WebGPU on Dawn's SwiftShader, ?offscreen, requests answered from the build and
// the local londat and Moglob clones (as scripts/vehicles-browser.mjs).
//   node scripts/vehicles-sdf-browser.mjs [--dist <built app>] [--out <dir>] [--wait <s>] [--time <s>]
//        [--only rank|titan|editor|timing] [--counts 1,4,11]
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-sdf-vehicles-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out')
const WAIT = Number(arg('wait')) || 20
const TIME = Number(arg('time')) || 30
const isolate = process.argv.includes('--isolate')
// --fields portable|standard: force the field shader mode (portable is the Quest's)
const FIELDS = arg('fields')
const only = arg('only')
const want = (k) => !only || only.split(',').includes(k)
const counts = (arg('counts') ?? '1,4,11').split(',').map(Number)
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const report = { chromium: browser.version(), shots: [], timing: [] }
const errors = []
async function open(route, viewport = { width: 960, height: 600 }, extra = {}) {
  const context = await browser.newContext({ viewport, ...extra })
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(String(e.message)))
  page.on('console', (m) => (m.type() === 'error' || /WGSL|shader|pipeline/i.test(m.text())) && errors.push('console: ' + m.text().slice(0, 300)))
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
  await page.goto('https://goose.test/?offscreen&gputime=split' + (FIELDS ? '&fields=' + FIELDS : '') + route)
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, { timeout: 400000, polling: 500 })
  return { page, context }
}
const call = (page, name, a) => page.evaluate(([n, x]) => window.lucidGoose.tools.call(n, x), [name, a])
const shot = async (page, name) => {
  const file = 'vehicles-sdf-' + name + '-20261215.jpg'
  if (out) await page.screenshot({ path: path.join(out, file), type: 'jpeg', quality: 72 })
  return file
}
// Wait until `frames` more frames are encoded (each frame takes seconds in software under load).
const settle = (page, frames = 3, timeout = 300000) =>
  page.evaluate(
    async ([k, t]) => {
      const c = window.player.stage.timing.channel('page')
      const start = c.encode.summary()?.total ?? 0
      const end = performance.now() + t
      while ((c.encode.summary()?.total ?? 0) < start + k && performance.now() < end) {
        window.player.stillFrame = null
        await new Promise((f) => setTimeout(f, 300))
      }
    },
    [frames, timeout],
  )
// Put the eye `range` metres from the k-th rank cab, `turn` radians round from its nose, `up` metres high.
const aim = (page, k = 1, range = 8, turn = 0.8, up = 1.8) =>
  page.evaluate(
    ([k, range, turn, up]) => {
      const m = window.lucidGoose.world.moglob
      const cab = m.cabs.rank[Math.min(k, m.cabs.rank.length - 1)]
      const root = window.lucidGoose.world.objects.get('moglobCabs')
      root.updateWorldMatrix(true, false)
      const P = window.player
      const y = cab.y ?? 0
      const t = P.camera.position.clone().set(cab.x, y + 0.7, cab.z).applyMatrix4(root.matrixWorld)
      const a = cab.yaw + turn
      const e = P.camera.position.clone().set(cab.x + Math.sin(a) * range, y + up, cab.z + Math.cos(a) * range).applyMatrix4(root.matrixWorld)
      P.controls.target.copy(t)
      P.camera.position.copy(e)
      P.camera.lookAt(t)
      P.controls.update?.()
      return y
    },
    [k, range, turn, up],
  )
const cabStats = (page) =>
  page.evaluate(() => {
    const c = window.lucidGoose.world.moglob?.cabs
    return c ? { ...c.fleet.stats, look: window.lucidGoose.world.preset.night ? 'night' : 'day', fields: window.player.stage?.fieldMode, by: window.lucidGoose.world.renderedBy } : null
  })
// The characters walk in and out of view: hide them for the measurements.
const hideCharacters = (page) =>
  page.evaluate(() => {
    window.lucidGoose.world.scene.traverse((o) => {
      const id = o.lucidDocument?.meridianWorld
      if (id === 'crumble' || id === 'brambleStreet') o.visible = false
    })
  })
// --isolate: hide everything on the way from the scene to the cabs but the cabs and the lights, so the scene pass
// holds the triangle cabs alone (the SDF cabs are in the fields pass either way).
const isolateCabs = (page) =>
  page.evaluate(() => {
    const w = window.lucidGoose.world
    let n = w.objects.get('moglobCabs')
    let hidden = 0
    while (n && n.parent) {
      for (const o of n.parent.children) if (o !== n && !o.isLight && o.visible) (o.visible = false), hidden++
      n = n.parent
    }
    return hidden
  })
async function passTimes(page, seconds) {
  return page.evaluate(async (s) => {
    const c = window.player.stage.timing.channel('page')
    for (const k of ['scene', 'fields', 'after', 'draws', 'triangles']) c[k].reset()
    const end = performance.now() + s * 1000
    while (performance.now() < end) {
      window.player.stillFrame = null
      await new Promise((f) => setTimeout(f, 200))
    }
    const pick = (k) => c[k].summary()
    return { before: pick('scene'), fields: pick('fields'), after: pick('after'), draws: pick('draws'), triangles: pick('triangles') }
  }, seconds)
}
// The rank's place as lon/lat (frame.toGeodetic), from the cab rank or its fixed place when the cabs are off.
const rankPlace = (page) =>
  page.evaluate(() => {
    const m = window.lucidGoose.world.moglob
    const r = m.cabs?.rank
    const x = r?.length ? r.reduce((a, b) => a + b.x, 0) / r.length : -9
    const z = r?.length ? r.reduce((a, b) => a + b.z, 0) / r.length : 39.3
    const g = m.frame.toGeodetic([x, 4, z])
    return { lon: g.lon ?? g[0], lat: g.lat ?? g[1], yaw: r?.[0]?.yaw ?? 0 }
  })

try {
  if (want('rank')) {
    const { page, context } = await open('#moglob?view=aerial')
    for (const [name, time] of [
      ['rank-day', '2026-12-14T12:00Z'],
      ['rank-night', '2026-12-14T20:00Z'],
    ]) {
      await call(page, 'set_time', { time })
      const r = await rankPlace(page)
      const heading = ((r.yaw * 180) / Math.PI + 140 + 360) % 360
      await call(page, 'go_to', { lon: r.lon, lat: r.lat, range_m: 13, pitch_deg: 10, heading_deg: heading, animate: false })
      await settle(page, 2)
      await aim(page, 1, 9, 0.75, 1.9)
      await settle(page, 4)
      await page.waitForTimeout(WAIT * 1000)
      const stats = await cabStats(page)
      report.shots.push({ name, time, image: await shot(page, name), stats })
      console.error(name, JSON.stringify(stats))
    }
    await context.close()
  }
  if (want('titan')) {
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
      await page.waitForFunction(() => window.lucidGoose.world.robotaxis.fleet.stats.live?.[0] > 0, null, { timeout: 240000, polling: 1000 }).catch(() => {})
      await settle(page, 4)
      await page.waitForTimeout(WAIT * 1000)
      report.shots.push({ name: 'robotaxi-titan-' + look, image: await shot(page, 'robotaxi-titan-' + look), stats: await page.evaluate(() => window.lucidGoose.world.robotaxis.fleet.stats) })
    }
    await context.close()
  }
  if (want('editor')) {
    // A phone: 390 x 844 CSS pixels, touch. The Node editor opens on the cab (?edit=cab&nodes).
    const { page, context } = await open('#moglob?view=aerial&edit=cab&nodes', { width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 1 })
    await page.waitForSelector('#node-editor[open]', { timeout: 240000 }).catch(() => {})
    await page.waitForTimeout(WAIT * 1000)
    // Open the Parameters list, then the wheelbase parameter (its slider is what the owner drags).
    await page.click('#node-parameters').catch(() => {})
    await page.waitForTimeout(3000)
    report.shots.push({ name: 'editor-phone-list', image: await shot(page, 'editor-phone-list') })
    await page.getByText('wheelbase', { exact: false }).first().click({ timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(WAIT * 1000)
    const params = await page.evaluate(() => [...document.querySelectorAll('#node-editor *')].map((e) => e.textContent).filter((t) => /wheelbase|roofHeight|rideHeight|glassTint|roofSign/.test(t ?? '')).length)
    report.shots.push({ name: 'editor-phone', image: await shot(page, 'editor-phone'), params })
    console.error('editor', params)
    await context.close()
  }
  if (want('timing')) {
    // Parked cabs at the rank (?rank=<n>, two lanes), nothing driving, the eye 15 m off; live budget for all.
    const cases = [['none', '#moglob?view=aerial&cabs=0']]
    for (const n of counts) {
      cases.push(['sdf ' + n, '#moglob?view=aerial&cabs=0&rank=' + n + '&cablive=' + n + ',0,0'])
      cases.push(['mesh ' + n, '#moglob?view=aerial&cabs=0&rank=' + n + '&vehicles=mesh'])
    }
    for (const [label, route] of cases) {
      const { page, context } = await open(route)
      await hideCharacters(page)
      await call(page, 'set_time', { time: '2026-12-14T12:00Z' })
      const r = await rankPlace(page)
      const heading = ((r.yaw * 180) / Math.PI + 140 + 360) % 360
      await call(page, 'go_to', { lon: r.lon, lat: r.lat, range_m: 15, pitch_deg: 12, heading_deg: heading, animate: false })
      await settle(page, 3)
      if (isolate) await isolateCabs(page)
      if (isolate) await settle(page, 2)
      const passes = await passTimes(page, TIME)
      const stats = await cabStats(page)
      report.timing.push({ label, route, isolate, passes, cabs: stats })
      console.error('timing', label, JSON.stringify(passes), JSON.stringify(stats))
      if (label === 'sdf ' + counts[counts.length - 1] || label === 'mesh ' + counts[counts.length - 1]) await shot(page, 'timing-' + label.replace(' ', '-'))
      await context.close()
    }
  }
} finally {
  await browser.close()
}
report.page_errors = errors.slice(0, 30)
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, 'vehicles-sdf-browser.json'), text)
console.log(text)
