// Headless check of the night windows from data (docs/night-windows-data-20261215.md):
// the river view of the Canary Wharf towers in #moglob at three local times of a
// weekday night (00:00, 19:00, 23:30 London), a capture of each, what features_at
// reports for the building at the centre of the view, then the GPU time of the
// scene pass (?gputime=split) at that pose. Run it on two builds (before and
// after a change) for a comparison. vite build into a scratch folder (never
// app/), Chromium headless shell with WebGPU on Dawn's SwiftShader, ?offscreen,
// requests answered from the build and the local londat and Moglob clones, as
// scripts/night-browser.mjs.
//   node scripts/windows-browser.mjs --dist <built app> [--out <dir>] [--tag <name>] [--wait <s>] [--time <s>] [--world moglob|london]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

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
const dist = arg('dist')
if (!dist) throw Error('--dist <built app> (vite build into a scratch folder)')
const out = arg('out')
const TAG = arg('tag') || 'windows'
const WAIT = Number(arg('wait')) || 30
const TIME = Number(arg('time')) || 30
const WORLD = arg('world') || 'moglob'
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
// The towers from the river (Limehouse Reach, south-west of Canary Wharf), the
// riverside-south proposal on the left bank of the view.
const VIEW = { lon: -0.0215, lat: 51.5045, range_m: 1300, pitch_deg: 6, heading_deg: 62 }
// A Tuesday in December: London is on UTC, so these are local times.
const STEPS = [
  { name: 'midnight', time: '2026-12-15T00:00Z' },
  { name: '1900', time: '2026-12-15T19:00Z' },
  { name: '2330', time: '2026-12-15T23:30Z' },
]

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const report = { tag: TAG, world: WORLD, chromium: browser.version(), view: VIEW, steps: [], timing: [] }
const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 300)))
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
const goTo = () => call('go_to', { ...VIEW, animate: false })
try {
  const t0 = Date.now()
  await page.goto('https://goose.test/?offscreen&gputime=split#' + WORLD + '?view=aerial')
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, { timeout: 240000, polling: 500 })
  report.load_s = Math.round((Date.now() - t0) / 100) / 10
  for (const step of STEPS) {
    const before = errors.length
    const t = await call('set_time', { time: step.time })
    await goTo()
    await page.waitForTimeout(WAIT * 1000)
    const state = await page.evaluate(async () => {
      const w = window.lucidGoose.world
      const v = await window.lucidGoose.tools.call('get_view', {})
      let night = 0
      w.scene.traverse((o) => o.isMesh && [o.material].flat().some((m) => m?.userData?.nightWindows) && night++)
      return { time: v.time ?? null, look: w.preset.night ? 'night' : 'day', night_window_meshes: night }
    })
    // the building at the centre of the view, and the towers by name
    const fa = await call('features_at', {}).catch((e) => ({ error: String(e.message ?? e) }))
    const towers = []
    for (const [name, lon, lat] of [
      ['One Canada Square', -0.019461, 51.50489],
      ['8 Canada Square (HSBC)', -0.01811, 51.50579],
    ]) {
      const r = await call('features_at', { lon, lat }).catch((e) => ({ error: String(e.message ?? e) }))
      towers.push({ name, building: r.building ? { name: r.building.name, drawn_as: r.building.drawn_as, night: r.building.night } : null, error: r.error })
    }
    // place-layer models in view (the proposal) with their night facts
    const dv = await call('describe_view', {}).catch((e) => ({ error: String(e.message ?? e) }))
    const places = JSON.parse(JSON.stringify(dv, (k, v) => v))
    const placeNight = []
    JSON.stringify(places, (k, v) => {
      if (v && typeof v === 'object' && v.kind === 'place') placeNight.push({ name: v.name, night: v.night ?? null })
      return v
    })
    towers.push(...placeNight.map((p) => ({ name: p.name, place: true, building: { night: p.night } })))
    const shot = TAG + '-' + step.name + '-20261215.jpg'
    if (out) await page.screenshot({ path: path.join(out, shot), type: 'jpeg', quality: 80 })
    report.steps.push({
      ...step,
      set_time_look: t.look,
      image: shot,
      ...state,
      centre: fa.building ? { name: fa.building.name, drawn_as: fa.building.drawn_as, night: fa.building.night } : fa.text ?? fa.error,
      towers,
      page_errors: errors.slice(before, before + 8),
    })
    console.error(step.name, state.look, JSON.stringify(towers[0]?.building?.night ?? null))
  }
  // GPU time of the scene pass at the midnight pose
  for (const step of [STEPS[0]]) {
    await call('set_time', { time: step.time })
    await goTo()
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
      return { scene: c.scene.summary(), after: c.after?.summary() ?? null }
    }, TIME)
    report.timing.push({ pose: 'river-' + step.name, time: step.time, ...r })
    console.error('timing', step.name, JSON.stringify(r.scene))
  }
} finally {
  await browser.close()
}
report.page_errors = errors.slice(0, 20)
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, TAG + '-browser.json'), text)
console.log(text)
