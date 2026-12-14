// Headless zoom-out from Canary Wharf to the whole Earth and back in #moglob
// (docs/globe-frame-20261214.md): go_to with alt_m from 2 km to 20,000 km,
// then back down. vite build into a scratch folder (never app/), Chromium
// headless shell with WebGPU on Dawn's SwiftShader, ?offscreen, requests
// answered from the build and the local londat and Moglob clones (no server,
// no port), as scripts/gap-browser.mjs.
//   node scripts/globe-browser.mjs [--dist <built app>] [--out <dir for JSON and images>] [--wait <s>]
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-globe-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], {
    cwd: ROOT,
    stdio: 'inherit',
  })
}
const out = arg('out')
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: [
    '--enable-unsafe-webgpu',
    '--use-vulkan=swiftshader',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-features=Vulkan',
  ],
})
const report = { chromium: browser.version(), steps: [] }
const WAIT = Number(arg('wait')) || 30
// Canary Wharf, looking north (pitch from the horizontal).
const SITE = { lon: -0.0195, lat: 51.5049 }
const STEPS = [
  { name: 'aerial-2km', alt_m: 2000, pitch_deg: 45 },
  { name: '20km', alt_m: 20000, pitch_deg: 60 },
  { name: '200km', alt_m: 200000, pitch_deg: 70 },
  { name: '2000km', alt_m: 2e6, pitch_deg: 80 },
  { name: '20000km', alt_m: 2e7, pitch_deg: 89 },
  { name: 'back-400km', alt_m: 4e5, pitch_deg: 60 },
  { name: 'back-2km', alt_m: 2000, pitch_deg: 45 },
  // Any point on the body: Sydney from 400 km, looking north (only the world relief there: no DEM tiles).
  { name: 'sydney-400km', alt_m: 4e5, pitch_deg: 60, lon: 151.2, lat: -33.86 },
  // The antipode of Canary Wharf (South Pacific) from 20 km: the far side of the frame, 12,700 km under its origin.
  { name: 'antipode-20km', alt_m: 2e4, pitch_deg: 45, lon: 179.9805, lat: -51.5049 },
]

const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 200)))
await page.route('**/*', (r) => {
  const u = new URL(r.request().url())
  const p = decodeURIComponent(u.pathname)
  let file = null
  if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/'))
    file = path.join(londat, p.slice('/londat/'.length))
  else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
  else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
  if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
  return r.fulfill({ path: file })
})
try {
  const t0 = Date.now()
  await page.goto('https://goose.test/?offscreen#moglob?view=aerial')
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, { timeout: 240000, polling: 500 })
  report.load_s = Math.round((Date.now() - t0) / 100) / 10
  for (const step of STEPS) {
    const before = errors.length
    await page.evaluate(
      (a) => window.lucidGoose.tools.call('go_to', a),
      { lon: step.lon ?? SITE.lon, lat: step.lat ?? SITE.lat, alt_m: step.alt_m, pitch_deg: step.pitch_deg, heading_deg: 0, animate: false },
    )
    await page.waitForTimeout(WAIT * 1000)
    const state = await page.evaluate(async () => {
      const w = window.lucidGoose.world
      const v = await window.lucidGoose.tools.call('get_view', {})
      const t = w.moglob.terrain
      const o = w.floatingOrigin
      const cam = window.player.camera
      return {
        eye: v.eye,
        camera: v.camera,
        globe: v.globe,
        origin: o ? o.origin.toArray().map((x) => Math.round(x)) : null,
        recentres: o?.recentres ?? null,
        near: cam.near,
        far: Math.round(cam.far),
        up: cam.up.toArray().map((x) => Math.round(x * 1e4) / 1e4),
        fog: [Math.round(w.scene.fog.near), Math.round(w.scene.fog.far)],
        terrain: t ? { drawn: t.stats.drawn, maxLevel: t.stats.maxLevel, vertices: t.stats.vertices, reach_km: Math.round(t.stats.reach / 1000) } : null,
        cells: w.moglob.streamer?.stats ? { drawn: w.moglob.streamer.stats.drawn } : null,
      }
    })
    const shot = 'globe-' + step.name + '-20261214.jpg'
    if (out) await page.screenshot({ path: path.join(out, shot), type: 'jpeg', quality: 80 })
    report.steps.push({ ...step, image: shot, ...state, page_errors: errors.slice(before, before + 5) })
    console.error(step.name, JSON.stringify(state.globe), state.terrain && JSON.stringify(state.terrain))
  }
} finally {
  await browser.close()
}
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, 'globe-browser.json'), text)
console.log(text)
