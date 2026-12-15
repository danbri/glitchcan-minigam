// Headless captures and GPU times of #moglob at the five views of the owner's
// target picture (docs/img/owner-target-look-20261214.jpg; docs/beauty-20261215.md):
// grass with a low sun, a plaza, a street with trees, the river at sunset
// with the riverside-south proposal, a rooftop. Each view: set_time, go_to (no
// animation), a wait, a capture, then the GPU time of the submission and the
// scene pass (?gputime=split) over --time seconds.
// vite build into a scratch folder (never app/), Chromium headless shell with
// WebGPU on Dawn's SwiftShader, ?offscreen, requests answered from the build
// and the local londat and Moglob clones (as scripts/night-browser.mjs).
//   node scripts/beauty-browser.mjs [--dist <built app>] [--out <dir>] [--tag <name>]
//        [--viewport 960x600] [--query "shadows=0&tier=quest"] [--only grass,plaza] [--wait <s>] [--time <s>] [--scale 0.5] [--ab]
// --ab: in the same page, the GPU time with shadows and clouds off and on, twice (world.shadows, world.clouds).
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-beauty-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], {
    cwd: ROOT,
    stdio: 'inherit',
  })
}
const out = arg('out')
const TAG = arg('tag') || 'beauty'
const WAIT = Number(arg('wait')) || 25
const TIME = Number(arg('time')) || 20
const QUERY = arg('query') || ''
const ONLY = arg('only')?.split(',') ?? null
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
// The riverside-south proposal (londat docklands/model-layers/proposals.json).
const PROPOSAL = { lon: -0.026583, lat: 51.504111 }
// Points in the Docklands frame (metres east, up, south of One Canada Square).
export const VIEWS = [
  // Westferry Circus garden on a June evening, the sun about 14 degrees up in the west-north-west
  // behind the eye: long tree shadows on the grass. (Jubilee Park is in the towers' shadow
  // all morning and evening when the sun is under about 35 degrees: checked with ?shadowdebug.)
  {
    name: 'grass',
    time: '2026-06-21T18:15Z',
    lon: -0.0274,
    lat: 51.5057,
    heading_deg: 70,
    pitch_deg: 8,
    range_m: 40,
  },
  // Cabot Square looking east to One Canada Square, sun about 30 degrees up behind the eye.
  {
    name: 'plaza',
    time: '2026-06-21T16:30Z',
    point: [-208, 5, -56],
    heading_deg: 90,
    pitch_deg: 7,
    range_m: 45,
  },
  // A street by Jubilee Park's trees at noon.
  {
    name: 'street',
    time: '2026-06-21T11:30Z',
    point: [60, 5, 30],
    heading_deg: 70,
    pitch_deg: 6,
    range_m: 40,
  },
  // The proposal from the east at sunset (September), the river and the low sun beyond it.
  {
    name: 'river-sunset',
    time: '2026-09-22T17:30Z',
    ...PROPOSAL,
    heading_deg: 262,
    pitch_deg: 5,
    range_m: 1100,
  },
  // Above One Canada Square's roof, looking west over the city.
  {
    name: 'rooftop',
    time: '2026-06-21T12:30Z',
    point: [0, 238, 0],
    heading_deg: 255,
    pitch_deg: 18,
    range_m: 70,
  },
]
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
const report = { tag: TAG, query: QUERY, chromium: browser.version(), views: [] }
const [VW, VH] = (arg('viewport') || '960x600').split('x').map(Number)
const context = await browser.newContext({ viewport: { width: VW, height: VH } })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 300)))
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
const call = (name, a) => page.evaluate(([n, x]) => window.lucidGoose.tools.call(n, x), [name, a])
try {
  const t0 = Date.now()
  await page.goto(
    'https://goose.test/?offscreen&gputime=split#moglob?view=aerial' + (QUERY ? '&' + QUERY : ''),
  )
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, {
    timeout: 300000,
    polling: 500,
  })
  report.load_s = Math.round((Date.now() - t0) / 100) / 10
  // Half resolution (a Rendering option, as scripts/bench.mjs), and no hint over the view.
  await page.evaluate(
    (scale) => {
      const select = document.getElementById('resolution')
      select.value = scale
      select.dispatchEvent(new Event('change'))
      const style = document.createElement('style')
      style.textContent = '#lite-prompt { display: none !important }'
      document.head.append(style)
    },
    arg('scale') || '0.5',
  )
  // Frames done since a reset of the submission timer (frames are seconds apart in software).
  const frames = (n, seconds) =>
    page.evaluate(
      async ([n, seconds]) => {
        const c = window.player.stage.timing.channel('page')
        c.submit.reset()
        const end = performance.now() + seconds * 1000
        while (performance.now() < end && (c.submit.summary()?.n ?? 0) < n) {
          window.player.stillFrame = null
          await new Promise((f) => setTimeout(f, 200))
        }
        return c.submit.summary()?.n ?? 0
      },
      [n, seconds],
    )
  for (const v of VIEWS) {
    if (ONLY && !ONLY.includes(v.name)) continue
    const before = errors.length
    await call('set_time', { time: v.time })
    const { name, time, ...pose } = v
    await call('go_to', { ...pose, animate: false })
    // Streaming settles, then two whole frames at the new pose before the capture.
    await page.waitForTimeout(WAIT * 1000)
    await frames(2, 120)
    const shot = TAG + '-' + name + '-20261215.jpg'
    if (out) await page.screenshot({ path: path.join(out, shot), type: 'jpeg', quality: 70 })
    // A/B in the same page: the GPU time with shadows and clouds off, then on (--ab).
    const ab = []
    if (process.argv.includes('--ab'))
      for (const on of [false, true, false, true]) {
        const t = await page.evaluate(
          async ([on, n]) => {
            const w = window.lucidGoose.world
            w.shadows = on
            w.clouds = on
            const c = window.player.stage.timing.channel('page')
            // One frame to settle (a shadow map drawn again), then n timed.
            for (const k of ['submit', 'scene']) c[k].reset()
            const end = performance.now() + 240000
            while (performance.now() < end && (c.submit.summary()?.n ?? 0) < n + 1) {
              window.player.stillFrame = null
              await new Promise((f) => setTimeout(f, 200))
            }
            return {
              on,
              submit: c.submit.summary()?.median,
              scene: c.scene.summary()?.median,
              n: c.submit.summary()?.n,
            }
          },
          [on, 2],
        )
        ab.push(t)
      }
    const r = await page.evaluate(async (seconds) => {
      const c = window.player.stage.timing.channel('page')
      for (const k of ['submit', 'scene', 'fields', 'after', 'draws', 'triangles']) c[k].reset()
      const end = performance.now() + seconds * 1000
      while (performance.now() < end || (c.submit.summary()?.n ?? 0) < 3) {
        if (performance.now() > end + 120000) break
        window.player.stillFrame = null
        await new Promise((f) => setTimeout(f, 200))
      }
      const w = window.lucidGoose.world
      const s = w.sky
      const deg = (x) => Math.round((Math.asin(Math.max(-1, Math.min(1, x))) * 1800) / Math.PI) / 10
      const pick = (x) => (x ? { median: +x.median.toFixed(1), p95: +x.p95.toFixed(1), n: x.n } : null)
      return {
        submit: pick(c.submit.summary()),
        scene: pick(c.scene.summary()),
        fields: pick(c.fields.summary()),
        after: pick(c.after.summary()),
        draws: pick(c.draws.summary()),
        triangles: pick(c.triangles.summary()),
        sun_deg: s ? deg(s.sunUp) : null,
        shadows: w.shadowStats?.() ?? null,
      }
    }, TIME)
    report.views.push({ ...v, image: shot, ...r, ab, page_errors: errors.slice(before, before + 5) })
    console.error(name, JSON.stringify(r), JSON.stringify(ab))
  }
} finally {
  await browser.close()
}
report.page_errors = errors.slice(0, 20)
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, TAG + '-browser.json'), text)
console.log(text)
