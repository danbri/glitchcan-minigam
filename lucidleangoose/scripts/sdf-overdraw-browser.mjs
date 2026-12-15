// SDF field overdraw profile (docs/sdf-overdraw-20261215.md). For each case
// (Crumble, and the SDF cabs at the rank) and each distance (near, mid, far):
//   1. profile: counters per field region for one frame (stage.fieldOptions.profile,
//      set here only): fragments invoked, those whose ray enters the box behind
//      the scene depth, misses, hits, hits in front of the scene, march steps;
//   2. time: the GPU SDF fields pass (?gputime=split) and the GPU submission,
//      median and p95 with n, over --frames frames (at most --cap seconds).
//   node scripts/sdf-overdraw-browser.mjs [--dist <built app>] [--only crumble|cabs]
//        [--at near,mid,far] [--frames 16] [--cap 240] [--fields portable|standard] [--out <json>]
// vite build into a scratch folder (never app/); Chromium headless shell, WebGPU on
// Dawn's SwiftShader (?offscreen). SOFTWARE RENDERER: relative numbers only.
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { summarize } from '../src/bench/stats.js'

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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-overdraw-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const FRAMES = Number(arg('frames', 16))
const CAP = Number(arg('cap', 240))
const FIELDS = arg('fields')
const only = arg('only')
const AT = (arg('at') ?? 'near,mid,far').split(',')
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
// Distances in metres (Crumble as the makeover report: 30, 80, 250; cabs 8, 25, 80 m from the rank).
const CASES = {
  crumble: { route: '#moglob?view=aerial&traffic=0&rank=0', ranges: { near: 30, mid: 80, far: 250 } },
  cabs: { route: '#moglob?view=aerial&rank=11&cablive=11,0,0', ranges: { near: 8, mid: 25, far: 80 } },
}

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const errors = []
async function open(route) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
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
  // Fixed render size: Rendering 0.5, no adaptive changes during a run.
  await page.evaluate(() => {
    const s = document.getElementById('resolution')
    if (s && [...s.options].some((o) => o.value === '0.5')) {
      s.value = '0.5'
      s.dispatchEvent(new Event('change'))
    }
  })
  return { page, context }
}

// Keep the camera `range` metres from the subject every frame (Crumble walks; the cabs are parked).
const aim = (page, which, range) =>
  page.evaluate(
    ([which, range]) => {
      const P = window.player
      const world = window.lucidGoose.world
      const v = P.camera.position.clone()
      const t = P.camera.position.clone()
      const place = () => {
        if (which === 'crumble') {
          world.objects.get('crumble')?.updateWorldMatrix(true, true)
          const actor = world.crumble
          t.copy(actor.position).multiplyScalar(0.1)
          t.y += 1.4
          v.set(-0.55, 0.25, 0.8).normalize().multiplyScalar(range * 0.1)
        } else {
          const m = world.moglob
          const cab = m.traffic.rank[1]
          const root = world.objects.get('moglobTraffic')
          root.updateWorldMatrix(true, false)
          t.set(cab.x, (cab.y ?? 0) + 0.7, cab.z).applyMatrix4(root.matrixWorld)
          const e = P.camera.position.clone().set(cab.x + Math.sin(cab.yaw + 0.8) * range, (cab.y ?? 0) + 1.8, cab.z + Math.cos(cab.yaw + 0.8) * range).applyMatrix4(root.matrixWorld)
          v.subVectors(e, t)
        }
        P.controls.target.copy(t)
        P.camera.position.copy(t).add(v)
        P.camera.lookAt(t)
      }
      window.__aim?.stop()
      let on = true
      const loop = () => {
        if (!on) return
        try {
          place()
        } catch {}
        requestAnimationFrame(loop)
      }
      loop()
      window.__aim = { stop: () => (on = false) }
      if (which === 'cabs') {
        const c = world.objects.get('crumble')
        if (c) c.visible = false
      }
    },
    [which, range],
  )

const frames = (page, k, timeout = 300000) =>
  page.evaluate(
    async ([k, t]) => {
      const c = window.player.stage.timing.channel('page')
      const start = c.encode.summary()?.total ?? 0
      const end = performance.now() + t
      while ((c.encode.summary()?.total ?? 0) < start + k && performance.now() < end) await new Promise((f) => setTimeout(f, 200))
    },
    [k, timeout],
  )

async function profile(page) {
  await page.evaluate(() => (window.player.stage.fieldOptions.profile = true))
  await frames(page, 4)
  const p = await page.evaluate(() => window.player.stage.fieldProfile())
  await page.evaluate(() => (window.player.stage.fieldOptions.profile = false))
  return p
    .filter((b) => b.regions?.length)
    .map((b) => {
      const sum = (k) => b.regions.reduce((t, r) => t + r[k], 0)
      return {
        batch: b.batch,
        instances: b.instances,
        regions: b.regions.length,
        invoked: sum('invoked'),
        hidden: sum('hidden'),
        missed: sum('missed'),
        hit: sum('hit'),
        kept: sum('kept'),
        steps: sum('steps'),
        top: [...b.regions].sort((x, y) => y.steps - x.steps).slice(0, 5),
      }
    })
}

async function time(page) {
  return page.evaluate(
    async ([need, cap]) => {
      const c = window.player.stage.timing.channel('page')
      const got = { fields: [], submit: [] }
      const taps = []
      for (const name of ['fields', 'submit']) {
        const r = c[name]
        const add = r.add
        r.add = (v) => {
          add(v)
          if (Number.isFinite(v)) got[name].push(v)
        }
        taps.push(() => (r.add = add))
      }
      const end = performance.now() + cap * 1000
      while (got.fields.length < need && performance.now() < end) await new Promise((f) => setTimeout(f, 250))
      taps.forEach((f) => f())
      return got
    },
    [FRAMES, CAP],
  )
}

const report = { chromium: browser.version(), fields: FIELDS ?? 'default', results: [] }
try {
  for (const [name, c] of Object.entries(CASES)) {
    if (only && !only.split(',').includes(name)) continue
    const { page, context } = await open(c.route)
    await frames(page, 3)
    for (const at of AT) {
      const range = c.ranges[at]
      await aim(page, name, range)
      await frames(page, 4)
      const prof = await profile(page)
      const got = await time(page)
      const s = (v) => summarize(v)
      const r = {
        case: name,
        at,
        range_m: range,
        fieldMode: await page.evaluate(() => window.player.stage.fieldMode),
        profile: prof,
        fields: s(got.fields),
        submit: s(got.submit),
      }
      report.results.push(r)
      const f = (x) => (x ? x.median.toFixed(1) + ' (p95 ' + x.p95.toFixed(1) + ', n ' + x.n + ')' : '-')
      console.log(name + ' ' + at + ' ' + range + ' m · ' + r.fieldMode + ' · fields ' + f(r.fields) + ' · submit ' + f(r.submit))
      for (const p of prof)
        console.log('  batch ' + p.batch + ' x' + p.instances + ': regions ' + p.regions + ', invoked ' + p.invoked + ', hidden ' + p.hidden + ', missed ' + p.missed + ', hit ' + p.hit + ', kept ' + p.kept + ', steps ' + p.steps)
    }
    await context.close()
  }
} finally {
  await browser.close()
}
report.errors = errors.slice(0, 20)
if (errors.length) console.log('Page errors: ' + errors.length + '\n' + errors.slice(0, 5).join('\n'))
const out = arg('out')
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
