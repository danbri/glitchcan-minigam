// Captures of the rooftop stand (docs/rooftop-stand-20261215.md, section 9) in headless Chromium with WebGPU on
// SwiftShader (software: relative costs only): at the phone tier (390 x 844) and a desktop size (1280 x 800), the wide
// shot from 25 Canada Square by day and at golden hour, and three strips of 8 frames over 3 s of scene time: a dive
// with fire (chase camera), a swat (camera on Crumble), the gulls scattering (wide). The scene is paused between
// frames and stepped by exactly 3/8 s, so a slow software frame does not change what the strip shows. Also the
// per-frame costs the scene reports (CPU: minds, Crumble's body, Squibb, flock, contact) and the page's frame time.
//   node scripts/rooftop-stand-browser.mjs [--dist <built app>] [--out <dir>] [--only phone|desktop]
//     [--steps wide,costs,dive,swat,perch,roar,gulls,golden] (default: all) [--frames 8]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'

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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-roof-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out') || path.join(ROOT, '..', '..', 'roof-captures')
fs.mkdirSync(out, { recursive: true })
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const stand = PLACED.find((p) => p.id === 'rooftop-stand')
const steps = new Set((arg('steps') || 'wide,costs,dive,swat,perch,gulls,golden').split(','))
const FRAMES = +(arg('frames') || 8)

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const report = {}
const sizes = { phone: { width: 390, height: 844, isMobile: true, hasTouch: true, tier: 'ios-phone' }, desktop: { width: 1280, height: 800, isMobile: false, hasTouch: false, tier: 'desktop' } }
for (const [tier, size] of Object.entries(sizes)) {
  if (arg('only') && arg('only') !== tier) continue
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: size.isMobile, hasTouch: size.hasTouch, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.message)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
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
  const R = {}
  report[tier] = R
  // wait for n more frames drawn by the page (software WebGPU here draws one in 5 to 30 s at these sizes)
  async function drawn(n = 2, timeout = 900000) {
    await page.evaluate(() => window.lucidGoose.timing?.reset('page'))
    await page.waitForFunction((n) => (window.lucidGoose.timing?.channel('page').encode.summary()?.total ?? 0) >= n, n, { timeout, polling: 250 })
  }
  async function open(time, extra = '') {
    const hash = placedLink(stand, { gate: true }) + '&time=' + time + '&tier=' + size.tier + '&clear' + extra
    const t0 = Date.now()
    await page.goto('https://goose.test/?offscreen' + hash)
    await page.waitForFunction(() => window.ready && window.player?.world?.moglob?.placed, null, { timeout: 300000, polling: 500 })
    await page.waitForFunction(() => window.player.world.moglob.placed.instances.get('rooftop-stand')?.group.visible, null, { timeout: 240000, polling: 500 })
    R.load_s = (Date.now() - t0) / 1000
    await drawn(3)
  }
  const scene = (fn, arg) => page.evaluate(([src, a]) => new Function('S', 'a', src)(window.player.world.moglob.placed.instances.get('rooftop-stand').hooks, a), [fn, arg])
  async function shot(name) {
    await drawn(2)
    await page.screenshot({ path: path.join(out, tier + '-' + name + '.png') })
    console.log(tier, name)
  }
  // step the scene by seconds of its own time (paused between: the page's frames then draw the same instant)
  const advance = (seconds) =>
    scene(
      `S.scene.paused = false
       for (let i = 0; i < Math.round(a * 60); i++) S.scene.step(1 / 60)
       S.scene.paused = true
       return S.scene.sense()`,
      seconds,
    )
  async function strip(name, until, camera, frames = FRAMES, span = 3) {
    await scene('S.control({ camera: a }); S.scene.paused = true', camera)
    // a view change glides over page frames (dt is capped at 0.05 s a frame): let it arrive
    await drawn(8)
    // run (paused for the page, stepped here) until the moment the strip starts
    let state = null
    for (let i = 0; i < 400; i++) {
      state = await scene(`S.scene.paused = false; for (let i = 0; i < 15; i++) S.scene.step(1 / 60); S.scene.paused = true; return { s: S.scene.sense(), p: S.scene.pilot.state, d: Math.hypot(...S.scene.squibb.p.map((x, k) => x - S.scene.ape.toFrame(S.scene.ape.sim.headFrame.origin)[k])), fire: S.scene.pilot.fire, swing: S.scene.ape.swing?.kind ?? null, alarm: S.scene.flock.shape().alarm }`)
      if (new Function('x', 'return ' + until)(state)) break
    }
    R[name] = { start: state }
    const t0 = Date.now()
    for (let k = 0; k < frames; k++) {
      await shot(name + '-' + k)
      R[name]['f' + k] = await advance(span / frames)
    }
    R[name].wall_s = (Date.now() - t0) / 1000
  }

  // 1. by day: the wide shot, then the strips (13:00 local in December: the sun 15 degrees up, in the south)
  await open('2026-12-15T13:00')
  if (steps.has('wide')) {
    await scene('S.control({ camera: "wide" })')
    await drawn(8)
    await shot('wide-day')
    // the gulls' size on screen (wharf-flock.js gullMeshes sight): smallest true span in pixels, birds drawn larger
    R.gullDraw = await scene('return { ...S.lend.rooftop.gulls.stats }')
    console.log(tier, 'gulls', JSON.stringify(R.gullDraw))
  }
  // the scene's own per-step costs (ms, CPU) on 6 drawn frames, and the page's frame time: software WebGPU on a
  // shared CPU, so relative numbers only
  if (steps.has('costs')) {
    const acc = { minds: 0, ape: 0, squibb: 0, flock: 0, contact: 0 }
    const t0 = Date.now()
    for (let k = 0; k < 6; k++) {
      await drawn(1)
      const st = await scene('return { ...S.scene.stats }')
      for (const key in acc) acc[key] += st[key] / 6
    }
    for (const key in acc) acc[key] = Math.round(acc[key] * 1000) / 1000
    R.costs = { ...acc, frame_s: (Date.now() - t0) / 6000 }
    console.log(tier, 'costs', JSON.stringify(R.costs))
  }
  if (steps.has('dive')) await strip('dive-fire', 'x.p === "dive" && x.fire > 0', 'chase')
  if (steps.has('swat')) await strip('swat', 'x.swing === "swat"', 'crumble')
  if (steps.has('perch')) {
    await scene('S.control({ camera: "crumble" })')
    await drawn(8)
    await shot('perch')
  }
  if (steps.has('roar')) await strip('roar', 'x.s.crumble.label === "Roaring"', 'crumble', 3, 0.75)
  if (steps.has('gulls')) await strip('gulls', 'x.alarm > 0.25', 'wide')
  // 2. golden hour: 15:15 local (the sun about 3 degrees up, south-west)
  if (steps.has('golden')) {
    await open('2026-12-15T15:15')
    await scene('S.control({ camera: "wide" })')
    await drawn(8)
    await shot('wide-golden')
    await scene('S.control({ camera: "low" })')
    await drawn(8)
    await shot('low-golden')
  }
  R.errors = errors.slice(0, 20)
  await context.close()
}
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
console.log(JSON.stringify(report, null, 1).slice(0, 4000))
await browser.close()
