// Headless captures and draw counts of the self-driving traffic (src/engine/traffic/, docs/traffic-20261215.md):
// #moglob at street level by day and at night, from the air, a cab picking up a person (a hail through the tools'
// facade, world.traffic.hail), and #titancity's robotaxis. 390 x 844, WebGPU on SwiftShader (slow: a few frames a
// second, so the cars move in big steps between frames; the pickup runs the world's systems ahead between frames). Writes docs/img/traffic-*.jpg and prints JSON: the
// traffic's stats (cars by tier, trips, hails), the fleets' draws and triangles, the renderer's totals.
//   node scripts/traffic-browser.mjs [--dist <built app>] [--only street,night,aerial,pickup,titan]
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-traffic-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const only = (arg('only') ?? 'street,night,aerial,pickup,titan').split(',')
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const out = path.join(ROOT, 'docs/img')
fs.mkdirSync(out, { recursive: true })

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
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

async function open(hash, ready) {
  await page.goto('https://goose.test/?offscreen' + hash)
  await page.waitForFunction(ready, null, { timeout: 300000, polling: 500 })
}
const wait = (ms) => page.waitForTimeout(ms)
// Wait until `frames` more frames are encoded (each frame takes seconds in software under load).
const settle = (frames = 3, timeout = 400000) =>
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
const stats = () =>
  page.evaluate(() => {
    const w = window.player.world
    const t = w.traffic
    const r = window.player.renderer?.info?.render
    const s = t?.stats?.()
    return {
      traffic: s ? { cars: s.cars, near: s.near, mid: s.mid, far: s.far, ghosts: s.ghosts, parked: s.parked, ranked: s.ranked, trips: s.trips, hails: s.hails, fares: s.fares, ms50: s.ms50, ms95: s.ms95, nearMs: s.nearMs, midMs: s.midMs, farMs: s.farMs, planMs: s.planMs, graph: s.graph, drawn: s.drawn } : null,
      renderer: r ? { draws: r.drawCalls ?? r.calls, triangles: r.triangles } : null,
    }
  })
const shot = async (name) => {
  const file = path.join(out, 'traffic-' + name + '.jpg')
  await page.screenshot({ path: file, type: 'jpeg', quality: 72 })
  return path.relative(ROOT, file)
}
// The eye `range` metres from a car, `turn` radians round from its nose, `up` metres high (the traffic root's frame).
const aimAt = (id, range = 14, turn = 0.9, up = 4) =>
  page.evaluate(
    ([id, range, turn, up]) => {
      const w = window.player.world
      const c = w.traffic.find(id)
      if (!c) return null
      const root = w.objects.get('moglobTraffic')
      const P = window.player
      const V = P.camera.position.constructor
      const a = c.yaw + turn
      let t, e
      if (root) {
        root.updateWorldMatrix(true, false)
        t = new V(c.x, c.y + 1, c.z).applyMatrix4(root.matrixWorld)
        e = new V(c.x + Math.sin(a) * range, c.y + up, c.z + Math.cos(a) * range).applyMatrix4(root.matrixWorld)
      } else {
        // Titan: the tools' locate gives the roof in world units; offsets in metres times the world scale
        const k = w.traffic.scale
        const p = w.traffic.locate(id)
        const q = Array.isArray(p) ? p : [p.x, p.y, p.z]
        t = new V(q[0], q[1], q[2])
        e = new V(q[0] + Math.sin(a) * range * k, q[1] + up * k, q[2] + Math.cos(a) * range * k)
      }
      P.controls.target.copy(t)
      P.camera.position.copy(e)
      P.camera.lookAt(t)
      P.controls.update?.()
      P.stillFrame = null
      return [c.x, c.z]
    },
    [id, range, turn, up],
  )
// The eye at street level behind a driving car near the rank by One Canada Square (the street view follows Crumble)
async function streetEye() {
  const id = await page.evaluate(() => {
    const t = window.player.world.moglob.traffic.traffic
    const r = t.ranks[0]
    const cars = t.cars.filter((c) => c.state === 'drive' && !c.uturn && c.v > 2)
    cars.sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z))
    return cars[0]?.id ?? null
  })
  if (id) await aimAt(id, 22, Math.PI + 0.35, 2.4)
  return id
}
const report = { captures: {}, stats: {}, errors }
const moglobReady = () => window.ready && window.player?.world?.traffic && window.player.world.moglob?.traffic

if (only.includes('street')) {
  await open('#moglob?view=aerial&time=2026-06-21T12:00:00Z', moglobReady)
  await settle(3)
  report.followed = await streetEye()
  await settle(4)
  report.captures.street = await shot('street-day')
  report.stats.street = await stats()
}
if (only.includes('night')) {
  await open('#moglob?view=aerial&time=2026-12-15T21:00:00Z', moglobReady)
  await settle(3)
  await streetEye()
  await settle(4)
  report.captures.night = await shot('street-night')
  report.stats.night = await stats()
}
if (only.includes('aerial')) {
  await open('#moglob?view=aerial&time=2026-06-21T12:00:00Z', moglobReady)
  await settle(3)
  // 160 m up over a car near the rank, looking down along its road
  const id = await streetEye()
  if (id) await aimAt(id, 170, Math.PI + 0.5, 160)
  await settle(4)
  report.captures.aerial = await shot('aerial')
  report.stats.aerial = await stats()
}
if (only.includes('pickup')) {
  await open('#moglob?view=aerial&time=2026-06-21T12:00:00Z', () => window.ready && window.player?.world?.traffic && window.player.world.characterSystem)
  await settle(3)
  // the outdoor person nearest the rank hails a cab to their home
  const who = await page.evaluate(() => {
    const w = window.player.world
    const rank = w.moglob.traffic.traffic.ranks[0]
    const people = w.characterSystem.system.people.filter((p) => !p.indoors)
    people.sort((a, b) => Math.hypot(a.x - rank.x, a.z - rank.z) - Math.hypot(b.x - rank.x, b.z - rank.z))
    for (const p of people) {
      try {
        return w.traffic.hail(p.id)
      } catch {}
    }
    return null
  })
  report.pickup = { hail: who, states: [] }
  let seen = null
  // software rendering gives a frame every few seconds and a frame steps the world at most 0.1 s: run the world's
  // systems (the traffic, the crowd, the hails, Crumble) 8 s ahead between looks
  // (it stops when the cab is at the kerb by the person: far from the eye that state lasts a step or two)
  const ahead = (seconds) =>
    page.evaluate(
      ([n, pid]) => {
        const w = window.player.world
        w.__ffT = (w.__ffT ?? performance.now() / 1000) + 0
        for (let i = 0; i < n; i++) {
          w.__ffT += 0.1
          for (const f of w.systems) f(w.__ffT, 0.1)
          const st = w.moglob.traffic.hails?.status(pid)?.state
          if (st === 'waiting' || st === 'boarding') return
        }
      },
      [Math.round(seconds * 10), who.person],
    )
  for (let i = 0; i < 100 && who; i++) {
    await ahead(8)
    await settle(1)
    const st = await page.evaluate((id) => window.player.world.moglob.traffic.hails?.status(id), who.person)
    if (!st) break
    if (st.state !== report.pickup.states.at(-1)) report.pickup.states.push(st.state)
    if (st.cab) {
      await aimAt(st.cab, 11, -0.7, 3)
      await settle(1)
    }
    if ((st.state === 'waiting' || st.state === 'boarding') && !seen) {
      await settle(2)
      seen = await shot('pickup')
    }
    if (st.state === 'riding' || st.state === 'done') {
      if (!seen) seen = await shot('pickup')
      break
    }
  }
  report.captures.pickup = seen
  report.stats.pickup = await stats()
}
if (only.includes('titan')) {
  // the street view, then the camera by a robotaxi that is driving
  await open('#titancity?view=street', () => window.ready && window.player?.world?.traffic)
  await settle(3)
  const taxi = await page.evaluate(() => {
    const t = window.player.world.traffic
    const cars = t.traffic.cars
    const moving = cars.find((c) => c.state === 'drive' && c.v > 2) ?? cars[0]
    return moving?.id ?? null
  })
  report.titan = { taxi }
  if (taxi) {
    await aimAt(taxi, 5, 0.9, 24)
    await settle(2)
    await aimAt(taxi, 5, 0.9, 24)
    await settle(2)
  }
  report.captures.titan = await shot('titan')
  report.stats.titan = await stats()
}
console.log(JSON.stringify(report, null, 1))
await browser.close()
