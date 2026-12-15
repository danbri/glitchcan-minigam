// Headless check of the compositor (src/compositor-view.js, docs/compositor-20261215.md) at phone size 390 x 844:
// every preset draws with no WebGPU validation error, captures at docs/img/compositor-*-20261215.jpg, the editor,
// and interleaved A/B costs (each preset against "plain", alternating blocks, GPU timestamps with ?gputime=split
// where the adapter has them, else the CPU submit-to-done time). vite build into a scratch folder (never app/);
// Chromium headless shell with WebGPU on SwiftShader; requests answered from the build and the local londat and
// Moglob clones, as navigation-browser.mjs. ALL NUMBERS ARE SOFTWARE RENDERING: relative only.
//   node scripts/compositor-browser.mjs [--dist <built app>] [--only captures|costs|beauty] [--presets a,b] [--blocks 4] [--frames 10]
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-comp-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const only = arg('only')
const BLOCKS = Number(arg('blocks', 4))
const FRAMES = Number(arg('frames', 10))
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const IMG = path.join(ROOT, 'docs/img')
const W = 390,
  H = 844
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const report = { when: new Date().toISOString(), software: true, viewport: [W, H], checks: [], costs: [], captures: [] }
let failed = 0
const check = (name, ok, detail) => {
  report.checks.push({ name, ok: !!ok, detail })
  if (!ok) failed++
  console.error((ok ? 'ok   ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? ''))
}

async function open(route) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
  page.on('console', (m) => {
    const t = m.text()
    if (m.type() === 'error' || /WGSL|GPUValidationError|Invalid|shader/i.test(t)) errors.push(m.type() + ': ' + t.slice(0, 400))
  })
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
  await page.goto('https://goose.test/?offscreen&gputime=split' + route)
  await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor && window.player?.world, null, { timeout: 300000, polling: 500 })
  return { page, context, errors }
}
const frames = (page, n) =>
  page.evaluate(
    (n) =>
      new Promise((resolve) => {
        let i = 0
        const step = () => (++i >= n ? resolve() : requestAnimationFrame(step))
        requestAnimationFrame(step)
      }),
    n,
  )
// Wait until the renderer has finished n frames since now (a software GPU can take seconds a frame).
async function drawn(page, n = 3, timeout = 180000) {
  await page.evaluate(() => window.lucidGoose.timing?.reset('page'))
  await page.waitForFunction((n) => (window.lucidGoose.timing?.channel('page').encode.summary()?.total ?? 0) >= n, n, { timeout, polling: 250 })
}
const settle = async (page, ms = 2500) => {
  await drawn(page, 3)
  await page.waitForTimeout(ms)
  await drawn(page, 2)
}
async function shot(page, name) {
  const file = path.join(IMG, 'compositor-' + name + '-20261215.jpg')
  // The "Try Lite" prompt (a software GPU is slow) covers the view: hide it for the picture only.
  await page.evaluate(() => {
    const e = document.querySelector('#lite-reason')?.parentElement?.closest('[id]')
    if (e) e.hidden = true
  })
  await page.screenshot({ path: file, type: 'jpeg', quality: 72 })
  report.captures.push(path.relative(ROOT, file))
}
const setComp = (page, x) => page.evaluate((x) => window.lucidGoose.compositor.set(x), x)
// One block: reset the page channel, draw n frames, read the GPU submission and CPU submit-to-done medians.
async function block(page, n) {
  await page.evaluate(() => window.lucidGoose.timing?.reset('page'))
  const t0 = Date.now()
  await page.waitForFunction((n) => (window.lucidGoose.timing?.channel('page').encode.summary()?.total ?? 0) >= n, n, { timeout: 600000, polling: 100 })
  const wall = (Date.now() - t0) / n
  return page.evaluate((wall) => {
    const c = window.lucidGoose.timing?.channel('page')
    const s = (r) => r?.summary() ?? null
    return { wall, gpu: s(c?.submit), after: s(c?.after), encode: s(c?.encode), panels: window.lucidGoose.compositor.get().outputs.filter((o) => o.panel).map((o) => o.panel.ms) }
  }, wall)
}
const med = (a) => {
  const v = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y)
  return v.length ? v[Math.floor((v.length - 1) / 2)] : null
}
async function ab(page, name, a, b, prepare = null) {
  const A = [],
    B = []
  for (let i = 0; i < BLOCKS; i++) {
    for (const [x, list] of i % 2 ? [[b, B], [a, A]] : [[a, A], [b, B]]) {
      await setComp(page, x)
      if (prepare) await prepare(x)
      await drawn(page, 2)
      list.push(await block(page, FRAMES))
    }
  }
  const sum = (L) => ({ gpu: med(L.map((r) => r.gpu?.median)), encode: med(L.map((r) => r.encode?.median)), wall: med(L.map((r) => r.wall)), frames: L.reduce((n, r) => n + (r.encode?.n ?? 0), 0), gpuFrames: L.reduce((n, r) => n + (r.gpu?.n ?? 0), 0), panelMs: med(L.flatMap((r) => r.panels ?? [])) })
  const ra = sum(A),
    rb = sum(B)
  const row = { name, a, b, A: ra, B: rb, gpuDelta: ra.gpu != null && rb.gpu != null ? rb.gpu - ra.gpu : null, encodeDelta: rb.encode - ra.encode, wallDelta: rb.wall - ra.wall }
  report.costs.push(row)
  console.error('cost ' + name + ' ' + JSON.stringify(row))
  return row
}

const STYLES_ALL = ['default', 'plain', 'minimap', 'agent', 'drone-watch', 'pixel', 'lines', 'vectrex', 'vectrex-overlay', 'paint', 'ghost', 'relief', 'drone-ride', 'boat-ride', 'walk-ride', 'under']
const STYLES = arg('presets') ? arg('presets').split(',') : STYLES_ALL
try {
  if (!only || only === 'captures' || only === 'costs') {
    const { page, context, errors } = await open('#moglob?view=aerial')
    await drawn(page, 3, 300000)
    // The browser agent's look camera (made at its first call), turned to look along the river.
    await page.evaluate(async () => {
      const t = window.lucidGoose.tools
      await t.call('get_view', {}, t.BROWSER_AGENT)
      try {
        await t.call('go_to', { camera: 'look:browser-agent', lon: -0.0175, lat: 51.5045, range_m: 700, pitch_deg: 25, heading_deg: 270, animate: false }, t.BROWSER_AGENT)
      } catch {}
    })
    // Canary Wharf from 1.2 km: the whole-city aerial view fills the phone tier's memory budget, and under
    // memory pressure the panels pause (panelBudget). Wait for the pressure to fall (at most 90 s).
    await page.evaluate(() => window.lucidGoose.tools.call('go_to', { lon: -0.0195, lat: 51.5049, range_m: 1200, pitch_deg: 35, heading_deg: 250, animate: false }).catch((e) => String(e)))
    await settle(page)
    const pressure = await page.evaluate(async () => {
      for (let i = 0; i < 45; i++) {
        const { pressure, tier } = window.lucidGoose.compositor.get()
        if (pressure === 'ok') return tier + ' ok after ' + i * 2 + ' s'
        await new Promise((r) => setTimeout(r, 2000))
      }
      return 'pressure still ' + window.lucidGoose.compositor.get().pressure
    })
    console.error('memory ' + pressure)
    report.pressure = pressure
    const lintErrors = await page.evaluate(() => window.lucidGoose.compositor.presets().length)
    check('presets listed', lintErrors >= 9, lintErrors)
    if (only !== 'costs') {
      for (const id of STYLES) {
        const before = errors.length
        await setComp(page, { preset: id })
        await settle(page, id.includes('ride') || id.includes('watch') ? 4000 : 2500)
        const state = await page.evaluate(() => window.lucidGoose.compositor.get())
        await shot(page, id)
        check('preset ' + id + ' draws with no error', errors.length === before && !state.error, { error: state.error, pressure: state.pressure, new: errors.slice(before), outputs: state.outputs.map((o) => o.type + ':' + (o.style ?? '-') + (o.panel ? ':' + JSON.stringify(o.panel) : '')) })
      }
      await setComp(page, { preset: 'under' })
      await page.evaluate(() => window.lucidGoose.compositor.set({ graph: { nodes: window.lucidGoose.compositor.graph().nodes.map((n) => (n.type === 'layers' ? { ...n, cut: -10 } : n)) } }))
      await settle(page)
      await shot(page, 'under-cut-minus10')
      const under = await page.evaluate(() => window.lucidGoose.compositor.get().layers.under_stats)
      check('below ground layer built', under && under.triangles > 0, under)
      // A short form in the deep link: reload with comp= and read it back.
      const short = 'main@person.vz:3.pixel:4~minimap@person.top'
      await setComp(page, short)
      const hash = await page.evaluate(() => location.hash)
      check('comp= written to the deep link', hash.includes('comp='), hash)
      await setComp(page, { preset: 'default' })
      // The editor sheet
      await page.evaluate(() => window.lucidGoose.compositor.open())
      await settle(page, 800)
      await shot(page, 'editor')
      await page.evaluate(() => document.querySelector('#comp-editor').close())
      // capture_view with the credit strip
      const cap = await page.evaluate(async () => {
        const r = await window.lucidGoose.compositor.tools.call('capture_view', { quality: 0.7 })
        return { width: r.width, height: r.height, credit: r.credit, bytes: r.image.length }
      })
      check('capture_view has the credit strip', cap.height > 844 - 1 && cap.credit?.length > 0, cap)
    }
    if (!only || only === 'costs') {
      await setComp(page, { preset: 'plain' })
      await settle(page, 1000)
      const costIds = arg('costs') ? arg('costs').split(',') : ['default', 'pixel', 'lines', 'vectrex', 'paint', 'ghost', 'under', 'relief', 'minimap', 'agent', 'drone-watch', 'drone-ride']
      for (const id of costIds)
        await ab(page, id + ' vs plain', { preset: 'plain' }, { preset: id })
      // Three panels at once (the desktop limit; phones draw one)
      if (!arg('costs')) await ab(page, 'three panels vs plain', { preset: 'plain' }, 'main@person~inset@drone:copter~minimap@person.top~agent@look:browser-agent')
    }
    report.pageErrors = errors
    await context.close()
  }
  if (!only || only === 'beauty') {
    // Before (plain) and after (default: the finish) at phone size, with the cost of the finish.
    const SCENES = [
      { name: 'moglob-river-sunset', route: '#moglob?view=aerial', go: { lon: -0.026583, lat: 51.504111, range_m: 900, pitch_deg: 12, heading_deg: 60 }, time: '2026-12-14T15:45Z' },
      { name: 'moglob-cab-rank-dusk', route: '#moglob?view=aerial', go: { lon: -0.0195, lat: 51.5049, height_m: 2, range_m: 160, pitch_deg: 6, heading_deg: 250 }, time: '2026-12-14T16:05Z' },
      { name: 'titancity-market-night', route: '#titancity', go: { place: 'market_1' }, time: 'night' },
      { name: 'expedition-market-night', route: '#expedition', go: { place: 'market_1' }, time: 'night' },
      { name: 'dragon', route: '#dragon' },
    ]
    for (const sc of SCENES) {
      let ctx = null
      try {
        const { page, context, errors } = await open(sc.route)
        ctx = context
        await drawn(page, 3, 300000)
        const moved = await page.evaluate(async (sc) => {
          const t = window.lucidGoose.tools
          const out = []
          for (const [name, args] of [sc.go && ['go_to', { ...sc.go, animate: false }], sc.time && ['set_time', { time: sc.time }]].filter(Boolean))
            try {
              await t.call(name, args)
              out.push(name + ' ok')
            } catch (e) {
              try {
                if (name === 'go_to') {
                  const { animate, ...rest } = args
                  await t.call(name, rest)
                  out.push(name + ' ok (glide)')
                } else throw e
              } catch (e2) {
                out.push(name + ': ' + String(e2?.message || e2).slice(0, 160))
              }
            }
          return out
        }, sc)
        await page.waitForTimeout(6000)
        for (const id of ['plain', 'default']) {
          const before = errors.length
          await setComp(page, { preset: id })
          await settle(page, 1500)
          await shot(page, 'beauty-' + sc.name + '-' + (id === 'plain' ? 'before' : 'after'))
          check('beauty ' + sc.name + ' ' + id, errors.length === before, { moved, new: errors.slice(before) })
        }
        await ab(page, 'finish on ' + sc.name, { preset: 'plain' }, { preset: 'default' })
      } catch (e) {
        check('beauty ' + sc.name, false, String(e?.message || e))
      } finally {
        await ctx?.close()
      }
    }
  }
} catch (e) {
  check('run', false, String(e?.stack || e))
} finally {
  fs.writeFileSync(arg('out') ?? path.join(ROOT, 'docs/compositor-browser-20261215.json'), JSON.stringify(report, null, 1))
  await browser.close()
  console.error(failed ? failed + ' failed' : 'all ok')
  process.exit(failed ? 1 : 0)
}
