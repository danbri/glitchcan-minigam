// Headless capture of the #moglob draw gap (docs/moglob-gap-20261214.md): the
// City of London from the aerial view with the gap mesh off (?gap=0, as before
// the fix) and on. vite build into a scratch folder (never app/), Chromium
// headless shell with WebGPU on Dawn's SwiftShader, ?offscreen, requests
// answered from the build and the local londat and Moglob clones (as
// scripts/kg-browser.mjs; no server, no port).
//   node scripts/gap-browser.mjs [--dist <built app>] [--out <dir for JSON and images>] [--wait <s>]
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-kg-'))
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
const report = { chromium: browser.version(), runs: [] }
const WAIT = Number(arg('wait')) || 90
// Over the Tower of London, looking north-west at the City (30 St Mary Axe, the City cluster, St Paul's beyond the box).
const VIEW = {
  lon: -0.0745,
  lat: 51.5045,
  range_m: 2600,
  heading_deg: 315,
  pitch_deg: 32,
  animate: false,
}

async function run(route, shot) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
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
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory())
      return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ path: file })
  })
  const t0 = Date.now()
  await page.goto('https://goose.test/?offscreen' + route)
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, {
    timeout: 240000,
    polling: 500,
  })
  const gap = await page.evaluate(() => window.lucidGoose.world.moglob?.gap ?? null)
  await page.evaluate((v) => window.lucidGoose.tools.call('go_to', v), VIEW)
  await page.waitForTimeout(WAIT * 1000)
  const scene = await page.evaluate(() => {
    const w = window.lucidGoose.world
    const g = w.objects.get('moglobGap')
    let meshes = 0
    g?.traverse((o) => o.isMesh && meshes++)
    const credit = document.querySelector('.moglob-credit')?.textContent ?? null
    const at = (lon, lat) =>
      window.lucidGoose.tools.call('features_at', { lon, lat }).catch((e) => ({ refused: String(e) }))
    return Promise.all([at(-0.080338, 51.514487)]).then(([gherkin]) => ({
      gap_meshes: meshes,
      credit,
      features_at_30_st_mary_axe: gherkin?.buildings?.slice?.(0, 2) ?? gherkin,
      cells: w.moglob.streamer?.stats ?? null,
    }))
  })
  if (out && shot) await page.screenshot({ path: path.join(out, shot), type: 'jpeg', quality: 82 })
  report.runs.push({
    route,
    load_s: Math.round((Date.now() - t0) / 100) / 10,
    gap,
    ...scene,
    page_errors: errors.slice(0, 10),
  })
  await context.close()
}

try {
  await run('#moglob?view=aerial&gap=0&trees=0', 'moglob-gap-city-before-20261214.jpg')
  await run('#moglob?view=aerial&trees=0', 'moglob-gap-city-after-20261214.jpg')
} finally {
  await browser.close()
}
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, 'gap-browser.json'), text)
console.log(text)
