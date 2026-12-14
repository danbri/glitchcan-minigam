// Headless check of the sun, sky and light in #moglob (docs/sun-sky-20261214.md):
// set_time with ISO 8601 instants, then go_to Sydney, London and orbit; a
// capture and the sky state of each step; then the GPU time of the scene
// pass (?gputime=split) with the baked sky (look mode) against the analytic
// sky (an instant) at the same poses. vite build into a scratch folder (never
// app/), Chromium headless shell with WebGPU on Dawn's SwiftShader,
// ?offscreen, requests answered from the build and the local londat and
// Moglob clones, as scripts/globe-browser.mjs.
//   node scripts/sun-browser.mjs [--dist <built app>] [--out <dir>] [--wait <s>] [--time <s per timing case>]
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-sun-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out')
const WAIT = Number(arg('wait')) || 30
const TIME = Number(arg('time')) || 40
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const SITE = { lon: -0.0195, lat: 51.5049 }
// 01:50 UTC on 2026-12-14 is about Sydney's solar noon and London's night; 15:56 UTC is London's sunset.
const STEPS = [
  { name: 'sydney-noon-400km', time: '2026-12-14T01:50Z', lon: 151.2093, lat: -33.8688, alt_m: 4e5, pitch_deg: 60, heading_deg: 0 },
  { name: 'london-dusk-street', time: '2026-12-14T15:56Z', lon: -0.0195, lat: 51.5049, alt_m: 40, pitch_deg: 5, heading_deg: 230 },
  { name: 'earth-20000km-terminator', time: '2026-12-14T15:56Z', alt_m: 2e7, pitch_deg: 89, heading_deg: 0 },
  { name: 'antipode-20km-london-midnight', time: '2026-12-14T00:00Z', lon: 179.9805, lat: -51.5049, alt_m: 2e4, pitch_deg: 45, heading_deg: 0 },
  { name: 'london-midnight-2km', time: '2026-12-14T00:00Z', alt_m: 2000, pitch_deg: 45, heading_deg: 0 },
  { name: 'sydney-400km-look-day', time: 'day', lon: 151.2093, lat: -33.8688, alt_m: 4e5, pitch_deg: 60, heading_deg: 0 },
]
// GPU time: the same pose in look mode (baked cube) and at an instant (analytic sky, limb, per-point light).
const TIMING = [
  { name: 'orbit-20000km', lon: -0.0195, lat: 51.5049, alt_m: 2e7, pitch_deg: 89, heading_deg: 0 },
  { name: 'street-sky', lon: -0.0195, lat: 51.5049, alt_m: 40, pitch_deg: 5, heading_deg: 230 },
]

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const report = { chromium: browser.version(), steps: [], timing: [] }
const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
const page = await context.newPage()
const errors = []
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
const call = (name, a) => page.evaluate(([n, x]) => window.lucidGoose.tools.call(n, x), [name, a])
const goTo = (s) => call('go_to', { lon: s.lon ?? SITE.lon, lat: s.lat ?? SITE.lat, alt_m: s.alt_m, pitch_deg: s.pitch_deg, heading_deg: s.heading_deg, animate: false })
try {
  const t0 = Date.now()
  await page.goto('https://goose.test/?offscreen&gputime=split#moglob?view=aerial')
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, { timeout: 240000, polling: 500 })
  report.load_s = Math.round((Date.now() - t0) / 100) / 10
  for (const step of STEPS) {
    const before = errors.length
    const t = await call('set_time', { time: step.time })
    await goTo(step)
    await page.waitForTimeout(WAIT * 1000)
    const state = await page.evaluate(async () => {
      const w = window.lucidGoose.world
      const v = await window.lucidGoose.tools.call('get_view', {})
      const s = w.sky
      const deg = (x) => Math.round((Math.asin(Math.max(-1, Math.min(1, x))) * 1800) / Math.PI) / 10
      return {
        time: { instant: v.time?.instant, look: v.time?.look, place: v.time?.place, sun_elevation_deg: v.time?.sun_elevation_deg, subsolar: v.time?.subsolar },
        globe: v.globe,
        sky: s ? { mode: s.mode, sun_under_eye_deg: deg(s.sunUp), sun_at_target_deg: deg(s.targetSunUp) } : null,
        look: w.preset.night ? 'night' : 'day',
        fog: [Math.round(w.scene.fog.near), Math.round(w.scene.fog.far)],
      }
    })
    const shot = 'sun-' + step.name + '-20261214.jpg'
    if (out) await page.screenshot({ path: path.join(out, shot), type: 'jpeg', quality: 72 })
    report.steps.push({ ...step, set_time_look: t.look, image: shot, ...state, page_errors: errors.slice(before, before + 5) })
    console.error(step.name, JSON.stringify(state.sky), state.look, JSON.stringify(state.time))
  }
  for (const pose of TIMING) {
    for (const time of ['day', '2026-12-14T15:56Z']) {
      await call('set_time', { time })
      await goTo(pose)
      await page.waitForTimeout(8000)
      const r = await page.evaluate(async (seconds) => {
        const c = window.player.stage.timing.channel('page')
        c.scene.reset()
        c.after?.reset()
        const end = performance.now() + seconds * 1000
        while (performance.now() < end) {
          window.player.stillFrame = null
          await new Promise((f) => setTimeout(f, 200))
        }
        return { scene: c.scene.summary(), after: c.after?.summary() ?? null, mode: window.lucidGoose.world.sky?.mode }
      }, TIME)
      report.timing.push({ pose: pose.name, time, ...r })
      console.error('timing', pose.name, time, JSON.stringify(r.scene))
    }
  }
} finally {
  await browser.close()
}
report.page_errors = errors.slice(0, 20)
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, 'sun-browser.json'), text)
console.log(text)
