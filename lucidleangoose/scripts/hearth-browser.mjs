// Squibb's home of fire (the placed scene under Stromboli): the field profile of the chamber view and the phone-size
// captures, inside and from above, by day and by night. docs/squibb-chamber-20261215.md; the placed-scenes skill.
//   node scripts/hearth-browser.mjs [--dist <built app>] [--out <dir>] [--tag <text>] [--only profile|shots]
//        [--scale 0.75] [--query tier=quest]
// Profile: per region of each field batch, for one frame of the chamber view (stage.fieldOptions.profile):
// fragments invoked, hidden behind the scene depth, missed, hit, march steps. Shots: 390 x 844, Chromium headless
// shell, WebGPU on SwiftShader (the flags the bench uses). SOFTWARE RENDERER: counts are exact, times are not.
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACED } from '../src/engine/placed-scenes.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const arg = (n, d = null) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : d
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-hearth-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out') || path.join(ROOT, 'docs/img')
const tag = arg('tag') || '20261215'
const only = arg('only')
const query = arg('query') || ''
fs.mkdirSync(out, { recursive: true })
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const hearth = PLACED.find((p) => p.id === 'squibb-hearth')
// the chamber view of the bench (src/bench/scenarios.json placed-hearth)
const CHAMBER = '#moglob?view=aerial&point=1341292.4,-264329.2,1228331.7&range=14&heading=210&pitch=10'

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
page.on('console', (m) => (m.type() === 'error' || /WGSL|pipeline|placed/i.test(m.text())) && errors.push('console: ' + m.text().slice(0, 300)))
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
const tool = (name, args = {}) => page.evaluate(([n, a]) => window.lucidGoose.tools.call(n, a), [name, args])
const state = () => page.evaluate(() => window.player.world.moglob?.placed?.stats().find((s) => s.id === 'squibb-hearth')?.state ?? null)
async function until(want, ms = 240000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if ((await state()) === want) return true
    await page.waitForTimeout(500)
  }
  return false
}
const shot = async (name, wait = 12000) => {
  await page.waitForTimeout(wait)
  await frames(6)
  const file = path.join(out, 'hearth-' + name + '-' + tag + '.jpg')
  await page.screenshot({ path: file, type: 'jpeg', quality: 80 })
  console.error('shot ' + file)
}

const report = { chromium: browser.version(), profile: null, errors }
try {
  await page.goto('https://goose.test/?offscreen' + (query ? '&' + query : '') + CHAMBER + '&time=2026-12-15T12:00Z')
  await page.waitForFunction(() => window.ready && window.player?.world?.moglob?.placed, null, { timeout: 400000, polling: 500 })
  console.error('active: ' + (await until('active')))
  // a fixed render size (no adaptive Lite during a run): --scale, default 0.75
  await page.evaluate((v) => {
    const s = document.getElementById('resolution')
    s.value = v
    s.dispatchEvent(new Event('change'))
  }, arg('scale', '0.75'))
  report.tier = await page.evaluate(() => ({ half: window.player.stage.halfFields }))
  await page.waitForTimeout(15000)
  await frames(4)
  if (!only || only === 'profile') {
    await page.evaluate(() => (window.player.stage.fieldOptions.profile = true))
    // the counters are read back after the GPU is done: wait for two readings
    await page.waitForFunction(() => window.player.stage.fieldProfile().some((b) => b.frames >= 2), null, { timeout: 120000, polling: 500 })
    report.profile = await page.evaluate(() =>
      window.player.stage.fieldProfile().map((b) => {
        const sum = (k) => (b.regions ?? []).reduce((t, r) => t + (r[k] ?? 0), 0)
        return { batch: b.batch, name: b.name, instances: b.instances, invoked: sum('invoked'), hidden: sum('hidden'), missed: sum('missed'), hit: sum('hit'), steps: sum('steps'), regions: b.regions }
      }),
    )
    await page.evaluate(() => (window.player.stage.fieldOptions.profile = false))
    for (const b of report.profile)
      console.log(
        [b.batch, b.name, 'regions ' + (b.regions?.length ?? 0), 'invoked ' + b.invoked, 'hidden ' + b.hidden, 'missed ' + b.missed, 'hit ' + b.hit, 'steps ' + b.steps, 'steps/frag ' + (b.steps / Math.max(1, b.invoked)).toFixed(1)].join('  '),
      )
  }
  if (!only || only === 'shots') {
    await shot('chamber-day')
    await tool('set_time', { time: '2026-12-15T23:00Z' })
    await shot('chamber-night')
    // the breath: the event throws a crystal; Squibb tracks it, then breathes (wait for the fire, at most 90 s)
    await page.evaluate(() => window.player.world.moglob.placed.request?.('squibb-hearth', 'breathe'))
    const fireNow = () => page.evaluate(() => window.player.world.moglob.placed.stats().find((s) => s.id === 'squibb-hearth')?.now?.fire ?? 0)
    for (let t0 = Date.now(); Date.now() - t0 < 90000 && (await fireNow()) < 0.4; ) await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(out, 'hearth-breath-' + tag + '.jpg'), type: 'jpeg', quality: 80 })
    report.breath = await page.evaluate(() => window.player.world.moglob.placed.stats().find((s) => s.id === 'squibb-hearth')?.now ?? null)
    const v = hearth.view
    await tool('go_to', { lon: hearth.anchor.lon, lat: hearth.anchor.lat, range_m: 260, heading_deg: v.heading, pitch_deg: 35, animate: false })
    await shot('above-night', 20000)
    await tool('go_to', { lon: hearth.anchor.lon, lat: hearth.anchor.lat, range_m: 150, heading_deg: v.heading, pitch_deg: 70, animate: false })
    await shot('top-night')
    await tool('set_time', { time: '2026-12-15T12:00Z' })
    await shot('top-day')
    await tool('go_to', { lon: hearth.anchor.lon, lat: hearth.anchor.lat, range_m: 260, heading_deg: v.heading, pitch_deg: 35, animate: false })
    await shot('above-day')
  }
} finally {
  report.errors = errors.slice(0, 20)
  fs.writeFileSync(path.join(out, 'hearth-profile-' + tag + '.json'), JSON.stringify(report, null, 1))
  console.error('errors: ' + JSON.stringify(errors.slice(0, 5)))
  await browser.close()
}
