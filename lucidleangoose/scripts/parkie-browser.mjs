// Parkie in the worlds (docs/parkie-20261215.md): captures of Parkie 17 at the cab
// rank in #moglob by day and at night, a close-up, a phone-size view; Parkie 04 at a
// robotaxi dock in #titancity; and the agent tools (list_characters, steer_character).
// Built on scripts/vehicles-sdf-browser.mjs (the same build, browser and routing).
//   node scripts/parkie-browser.mjs [--dist <built app>] [--out <dir>] [--wait <s>] [--only moglob|phone|titan]
// Below: the header of the vehicle script.
// Headless check of the SDF vehicles (docs/vehicles-20261215.md, section 8):
// captures of the cab rank by day and at night, the robotaxi on Titan and the
// Node editor with the cab's parameters on a phone-size view; and the GPU time
// of the passes (?gputime=split: the pass before the fields, the SDF fields pass,
// the pass after) with 1, 4 and 11 cabs parked near the eye against no cabs,
// Crumble and Bramble hidden. (The triangle cab, ?vehicles=mesh, was removed on
// 2026-12-15: to compare with it, run this script on a build of e2f03735.)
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-parkie-'))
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
  const file = 'parkie-' + name + '-20261215.jpg'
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
      const cab = m.traffic.rank[Math.min(k, m.traffic.rank.length - 1)]
      const root = window.lucidGoose.world.objects.get('moglobTraffic')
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
    const c = window.lucidGoose.world.moglob?.traffic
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
    let n = w.objects.get('moglobTraffic')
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
    const r = m.traffic?.rank
    const x = r?.length ? r.reduce((a, b) => a + b.x, 0) / r.length : -9
    const z = r?.length ? r.reduce((a, b) => a + b.z, 0) / r.length : 39.3
    const g = m.frame.toGeodetic([x, 4, z])
    return { lon: g.lon ?? g[0], lat: g.lat ?? g[1], yaw: r?.[0]?.yaw ?? 0 }
  })


// Aim the person's camera at a Parkie unit: the eye `range` m out at `turn` radians round from its front, `up` m high.
const aimParkie = (page, k = 0, range = 6, turn = 0.6, up = 1.7, look = 1.1) =>
  page.evaluate(
    ([k, range, turn, up, look]) => {
      const u = window.lucidGoose.world.parkies.units[k]
      const root = u.nearObject.parent
      root.updateWorldMatrix(true, false)
      const P = window.player
      const at = (x, y, z) => P.camera.position.clone().set(x, y, z).applyMatrix4(u.matrix).applyMatrix4(root.matrixWorld)
      const t = at(0, look, 0)
      const e = at(Math.sin(turn) * range, up, Math.cos(turn) * range)
      // the world's viewpoint keeps the eye 40 m out or more; a close look needs less
      if (P.controls.minDistance != null) P.controls.minDistance = 0.01
      P.controls.target.copy(t)
      P.camera.position.copy(e)
      P.camera.lookAt(t)
      P.controls.update?.()
      return { action: u.mind.state.action, pixels: u.pixels }
    },
    [k, range, turn, up, look],
  )
const parkieState = (page) => page.evaluate(() => window.lucidGoose.world.parkies?.units.map((u) => ({ id: u.id, action: u.mind.state.action, history: u.mind.state.history.slice(-12), pixels: Math.round(u.pixels), near: u.nearObject.fieldFleet.count, mid: u.midObject.fieldFleet.count, far: u.far?.visible })))
async function moglobAt(page, range) {
  const r = await rankPlace(page)
  const heading = ((r.yaw * 180) / Math.PI + 140 + 360) % 360
  await call(page, 'go_to', { lon: r.lon, lat: r.lat, range_m: range, pitch_deg: 10, heading_deg: heading, animate: false })
  await settle(page, 2)
}
try {
  if (want('moglob')) {
    const { page, context } = await open('#moglob?view=aerial')
    report.tools = {}
    for (const [name, time, range, turn, up] of [
      ['rank-day', '2026-12-14T12:00Z', 14, 1.25, 3.2],
      ['rank-night', '2026-12-14T20:00Z', 14, 1.25, 3.2],
      // Moglob's near plane is 5 m: 6.5 m is as close as the world draws it
      ['close', '2026-12-14T12:00Z', 6.5, 0.9, 1.9],
    ]) {
      await call(page, 'set_time', { time })
      await moglobAt(page, 15)
      await aimParkie(page, 0, range, turn, up)
      await settle(page, 3)
      await page.waitForTimeout(WAIT * 1000)
      await aimParkie(page, 0, range, turn, up)
      await settle(page, 2)
      report.shots.push({ name, time, image: await shot(page, name), parkie: await parkieState(page) })
      console.error(name, JSON.stringify(await parkieState(page)))
    }
    report.tools.list = await call(page, 'list_characters', {}).catch((e) => String(e))
    report.tools.steer = await call(page, 'steer_character', { id: 'parkie-17', cue: 'whack', duration_s: 3 }).catch((e) => String(e))
    await page.waitForTimeout(4000)
    report.tools.after = await parkieState(page)
    console.error('tools', JSON.stringify(report.tools).slice(0, 1500))
    await context.close()
  }
  if (want('phone')) {
    // A phone: 390 x 844 CSS pixels; Parkie about a third of the screen's height, by day; then a tap on it.
    const { page, context } = await open('#moglob?view=aerial', { width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 1 })
    await call(page, 'set_time', { time: '2026-12-14T15:00Z' })
    await moglobAt(page, 15)
    await aimParkie(page, 0, 8, 1.2, 2.2, 1.0)
    await settle(page, 3)
    await page.waitForTimeout(WAIT * 1000)
    await aimParkie(page, 0, 8, 1.2, 2.2, 1.0)
    await settle(page, 2)
    report.shots.push({ name: 'phone', image: await shot(page, 'phone'), parkie: await parkieState(page) })
    // tap at the projected middle of the unit
    const xy = await page.evaluate(() => {
      const u = window.lucidGoose.world.parkies.units[0]
      const v = window.player.camera.position.clone().set(0, 1.4, 0).applyMatrix4(u.matrix).applyMatrix4(u.nearObject.parent.matrixWorld).project(window.player.camera)
      return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]
    })
    await page.mouse.move(xy[0], xy[1])
    await page.mouse.down()
    await page.mouse.up()
    report.bubble = await page.evaluate(() => document.querySelector('.parkie-bubble')?.textContent ?? null)
    report.shots.push({ name: 'phone-tap', image: await shot(page, 'phone-tap') })
    console.error('bubble', report.bubble)
    await context.close()
  }
  if (want('titan')) {
    const { page, context } = await open('#titancity')
    await page.waitForFunction(() => window.lucidGoose.world.robotaxis?.parkie?.(), null, { timeout: 400000, polling: 2000 }).catch(() => {})
    const ok = await page.evaluate(() => !!window.lucidGoose.world.parkies)
    report.titan = { parkie: ok }
    for (const look of ok ? ['day', 'night'] : []) {
      await call(page, 'set_time', { time: look })
      await aimParkie(page, 0, 7, 0.7, 2.4)
      await settle(page, 3)
      await page.waitForTimeout(WAIT * 1000)
      await aimParkie(page, 0, 7, 0.7, 2.4)
      await settle(page, 2)
      report.shots.push({ name: 'titan-' + look, image: await shot(page, 'titan-' + look), parkie: await parkieState(page) })
    }
    report.titan.list = await call(page, 'list_characters', {}).then((r) => JSON.stringify(r).match(/parkie[^"]*/g)).catch((e) => String(e))
    console.error('titan', JSON.stringify(report.titan))
    await context.close()
  }
} finally {
  await browser.close()
}
report.page_errors = errors.slice(0, 30)
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, 'parkie-browser.json'), text)
console.log(text)
