// Headless check of the knowledge graph tools (describe_view, find_places,
// features_at, go_to place) in #moglob and #london: vite build into a scratch
// folder (never app/), Chromium headless shell with WebGPU on Dawn's
// SwiftShader, ?offscreen, requests answered from the build and the local
// londat and Moglob clones (as scripts/bench.mjs; no server, no port). Records
// every request, so the check shows where the graph files came from.
//   node scripts/kg-browser.mjs [--dist <built app>] [--out <dir for JSON and images>]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
// Results: docs/knowledge-graph-20261214.md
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

async function run(route, steps) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
  const page = await context.newPage()
  const requests = []
  const errors = []
  const missing = []
  page.on('pageerror', (e) => errors.push(String(e.message)))
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 200)))
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const p = decodeURIComponent(u.pathname)
    requests.push(u.origin + p)
    let file = null
    if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/'))
      file = path.join(londat, p.slice('/londat/'.length))
    else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
    else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      missing.push(u.origin + p)
      return r.fulfill({ status: 404, body: '' })
    }
    return r.fulfill({ path: file })
  })
  const t0 = Date.now()
  await page.goto('https://goose.test/?offscreen' + route)
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, {
    timeout: 240000,
    polling: 500,
  })
  const kgBefore = requests.filter((u) => u.includes('/kg/')).length
  const results = {
    route,
    load_s: Math.round((Date.now() - t0) / 100) / 10,
    kg_requests_before_first_call: kgBefore,
  }
  for (const s of steps) {
    if (s.wait) {
      await page.waitForTimeout(s.wait * 1000)
      continue
    }
    if (s.shot && out) {
      await page.screenshot({ path: path.join(out, s.shot), type: 'jpeg', quality: 82 })
      continue
    }
    const t = Date.now()
    const r = await page.evaluate(
      ([n, a]) =>
        window.lucidGoose.tools.call(n, a).then(
          (x) => x,
          (e) => ({ refused: String(e.message || e) }),
        ),
      [s.call, s.args ?? {}],
    )
    results[s.as ?? s.call] = { ms: Date.now() - t, result: r }
  }
  results.kg_requests = [...new Set(requests.filter((u) => u.includes('/kg/')))]
  results.origins = [...new Set(requests.map((u) => new URL(u).origin))]
  results.page_errors = errors.slice(0, 10)
  results.not_found = [...new Set(missing)].slice(0, 10)
  report.runs.push(results)
  await context.close()
}

try {
  await run('#moglob?view=aerial', [
    {
      call: 'go_to',
      args: {
        lon: -0.0235,
        lat: 51.5055,
        range_m: 900,
        heading_deg: 100,
        pitch_deg: 22,
        animate: false,
      },
    },
    { wait: 40 },
    { call: 'describe_view', args: { maxItems: 6 } },
    { call: 'describe_view', args: { maxItems: 6 }, as: 'describe_view_again' },
    { call: 'features_at', args: {}, as: 'features_at_centre' },
    {
      call: 'features_at',
      args: { lon: -0.019498, lat: 51.504902 },
      as: 'features_at_one_canada_square',
    },
    {
      call: 'features_at',
      args: { easting: 537400, northing: 179950, crs: 'bng' },
      as: 'features_at_bng',
    },
    { call: 'find_places', args: { query: 'canada water', limit: 5 } },
    { shot: 'kg-moglob-docklands.jpg' },
    // outside the Docklands box: Moglob cell tiles (the City of London)
    {
      call: 'go_to',
      args: {
        lon: -0.0835,
        lat: 51.5145,
        range_m: 700,
        heading_deg: 270,
        pitch_deg: 25,
        animate: false,
      },
    },
    { wait: 60 },
    { call: 'describe_view', args: { maxItems: 6 }, as: 'describe_view_city' },
    { call: 'features_at', args: {}, as: 'features_at_city_centre' },
    { call: 'features_at', args: { lon: -0.0803, lat: 51.5145 }, as: 'features_at_gherkin' },
    { call: 'find_places', args: { query: 'st mary axe', limit: 3 }, as: 'find_places_st_mary_axe' },
    // west of the Docklands box (x < -5150 m): Moglob cell tiles
    {
      call: 'go_to',
      args: { lon: -0.0984, lat: 51.5138, range_m: 600, heading_deg: 90, pitch_deg: 30, animate: false },
    },
    { wait: 60 },
    { call: 'describe_view', args: { maxItems: 6 }, as: 'describe_view_st_pauls' },
    { call: 'features_at', args: {}, as: 'features_at_st_pauls_centre' },
    { call: 'features_at', args: { lon: -0.0984, lat: 51.5138 }, as: 'features_at_st_pauls' },
    { shot: 'kg-moglob-st-pauls.jpg' },
    { shot: 'kg-moglob-city.jpg' },
  ])
  await run('#london', [
    { call: 'describe_view', args: { maxItems: 6 } },
    { call: 'features_at', args: { lon: -0.019498, lat: 51.504902 } },
    {
      call: 'go_to',
      args: { place: 'Canada Water station', animate: false, range_m: 400, pitch_deg: 30 },
    },
    { call: 'describe_view', args: { maxItems: 6 }, as: 'describe_view_canada_water' },
  ])
} finally {
  await browser.close()
}
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, 'kg-browser.json'), text)
console.log(text)
