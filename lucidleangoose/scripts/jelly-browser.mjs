// Headless captures and cost of the Greenland Dock jellyfish in #moglob (worlds/placed.js, worlds/jellyfish.js;
// docs/gpu-soft-physics-20261215.md, section 11): from above the water, at the surface and under it, by day and
// by night, at phone size (390 x 844); then an interleaved A/B of the frame with the jellyfish shown and hidden,
// above and under the water. Chromium headless shell with WebGPU on SwiftShader; requests answered from the build
// and the local londat and Moglob clones (as placed-browser.mjs). Software rendering: compare ratios, not ms.
//   node scripts/jelly-browser.mjs [--dist <built app>] [--out <dir>] [--views above,surface,under,arms] [--times day,night]
//     [--ab 0|<frames per arm>]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'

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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-jelly-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out', path.join(ROOT, 'docs/img/gpu-soft-physics'))
fs.mkdirSync(out, { recursive: true })
const views = arg('views', 'above,surface,under,arms').split(',')
const times = arg('times', 'day,night').split(',')
const abFrames = Number(arg('ab', '8'))
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const W = 390,
  H = 844
// The instants: noon at midsummer, and a December night (no moon in this sky; the bell's glow shows).
const INSTANTS = { day: '2026-06-20T12:00:00Z', night: '2026-12-15T22:00:00Z' }
// Eye round the jellyfish's body (x, z metres from its solved centroid; y metres from the water's surface, y = 0
// of the anchor) and the look point (metres from the centroid): above, 4.5 m up and 4 m off; at the surface, 15 cm
// over the water and 6 m off; under, 1.6 m down and 2.3 m off (the dock's visibility is 4 m); arms, a close-up of
// the oral arms 1.5 m off at their middle depth.
const VIEWS = {
  above: { eye: [3, 4.5, 3], look: [0, 0, 0] },
  surface: { eye: [4.5, 0.3, 4], look: [0, 0.4, 0] },
  under: { eye: [2.2, -3, 2.2], look: [0, 0.3, 0] },
  arms: { eye: [1.2, -1.5, 0.9], look: [0, 0.6, 0] },
}

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'],
})
const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
page.on('console', (m) => (m.type() === 'error' || (m.type() === 'warning' && /WGSL|shader|placed|pipeline/i.test(m.text()))) && errors.push(m.text().slice(0, 600)))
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
const jelly = PLACED.find((p) => p.id === 'jellyfish')
const log = (...a) => console.error(new Date().toISOString().slice(11, 19), ...a)
await page.goto('https://goose.test/?offscreen&gputime=split' + placedLink(jelly))
await page.waitForFunction(() => window.ready && window.player?.view && window.player.world.moglob?.placed, null, { timeout: 300000, polling: 500 })
const t0 = Date.now()
while (Date.now() - t0 < 240000) {
  const s = await page.evaluate(() => window.player.world.moglob.placed.stats().find((x) => x.id === 'jellyfish')?.state)
  if (s === 'active') break
  await page.waitForTimeout(500)
}
log('jellyfish active')
await page.waitForTimeout(20000)
await frames(6)

// Put the camera at a view round the bell (its solved centroid: the GPU solver moves it within its leash).
async function aim(name) {
  const v = VIEWS[name]
  return page.evaluate(async (v) => {
    const p = window.player
    const inst = p.world.moglob.placed.instances.get('jellyfish')
    const jelly = inst.group.getObjectByName('Jellyfish')
    const body = (await jelly.inspect()).bodies?.[0]
    const c = body?.centroid ?? [0, -1, 0]
    const anchor = inst.sub?.scene ?? inst.group
    anchor.updateWorldMatrix(true, true)
    const T = p.camera.position.constructor
    // the centroid is in the jellyfish's frame; the jellyfish sits at the anchor's origin
    const eye = new T(c[0] + v.eye[0], v.eye[1], c[2] + v.eye[2]).applyMatrix4(anchor.matrixWorld)
    const look = new T(c[0] + v.look[0], c[1] + v.look[1], c[2] + v.look[2]).applyMatrix4(anchor.matrixWorld)
    // The deep link's range (12 m) sets the orbit's least distance to 11.4 m (webmcp-world.js); these views are
    // closer, as a deep link with a short range or the dolly gives.
    p.controls.minDistance = Math.min(p.controls.minDistance, 0.1)
    p.controls.target.copy(look)
    p.camera.position.copy(eye)
    p.camera.lookAt(look)
    p.controls.update?.()
    return { centroid: c.map((x) => +x.toFixed(2)), eyeY_m: v.eye[1], underwater: !!p.world.underwater?.(p.camera.position), water: p.world.water?.id ?? null, mode: jelly.sense().mode }
  }, v)
}
const results = { captures: [], ab: [], errors }
for (const time of times) {
  const set = await page.evaluate((t) => window.lucidGoose.tools.call('set_time', { time: t }), INSTANTS[time])
  log('time', time, set?.look ?? set?.error ?? '')
  await page.waitForTimeout(4000)
  for (const name of views) {
    const where = await aim(name)
    await frames(4)
    await page.waitForTimeout(3000)
    await aim(name)
    await frames(3)
    const file = path.join(out, `jelly-${name}-${time}.jpg`)
    await page.screenshot({ path: file, type: 'jpeg', quality: 82 })
    log('capture', file, JSON.stringify(where))
    results.captures.push({ file: path.basename(file), time, view: name, ...where })
  }
}

// Interleaved A/B: the jellyfish shown (b) and hidden (a), blocks of 3 frames, the GPU timestamps of the page's submission
// and of the SDF fields pass (?gputime=split, gpu-timing.js) read after each block.
async function abAt(name, kept) {
  await aim(name)
  const arms = { a: { frame: [], fields: [] }, b: { frame: [], fields: [] } }
  const num = (lines, key) => {
    const l = lines.find((x) => x && x.includes(key))
    const m = l && /median ([\d.]+)/.exec(l)
    return m ? Number(m[1]) : null
  }
  let k = 0
  while (arms.a.frame.length < kept || arms.b.frame.length < kept) {
    const arm = k++ % 2 ? 'b' : 'a'
    const lines = await page.evaluate(async (show) => {
      const p = window.player
      p.world.moglob.placed.instances.get('jellyfish').group.getObjectByName('Jellyfish').visible = show
      const wait = (n) => new Promise((res) => { let i = 0; const f = () => (++i >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f) })
      await wait(2)
      await new Promise((r) => setTimeout(r, 1500))
      p.stage.timing.reset()
      await wait(3)
      // software WebGPU: a frame can take seconds and its timestamps land later
      for (let t = 0; t < 120 && !p.stage.timing.lines().some((l) => l.includes('GPU submission')); t++) await new Promise((r) => setTimeout(r, 500))
      return p.stage.timing.lines()
    }, arm === 'b')
    const frame = num(lines, 'GPU submission'),
      fields = num(lines, 'SDF fields pass')
    if (frame != null) arms[arm].frame.push(frame)
    if (fields != null) arms[arm].fields.push(fields)
    if (frame == null && k > 4 * kept) throw Error('no GPU timing: ' + JSON.stringify(lines))
  }
  await page.evaluate(() => (window.player.world.moglob.placed.instances.get('jellyfish').group.getObjectByName('Jellyfish').visible = true))
  // Hardware-independent cost: the field regions' counters for one frame (fragments, hits, march steps).
  await page.evaluate(() => (window.player.stage.fieldOptions.profile = true))
  await frames(4)
  // the counters come back by mapAsync, a frame or more later (seconds on software WebGPU)
  await page.waitForFunction(() => window.player.stage.fieldProfile().some((b) => b.frames > 0 && b.regions?.some((r) => r.invoked > 0)), null, { timeout: 120000, polling: 1000 }).catch(() => null)
  const regions = await page.evaluate(() =>
    window.player.stage.fieldProfile().flatMap((b) => (b.regions ?? []).map((r) => ({ batch: b.batch, name: b.name, ...r }))).filter((r) => r.invoked > 0),
  )
  await page.evaluate(() => (window.player.stage.fieldOptions.profile = false))
  const med = (v) => {
    const s = [...v].sort((x, y) => x - y)
    return s.length ? +s[s.length >> 1].toFixed(2) : null
  }
  const r = (x) => ({ frame_ms: med(x.frame), fields_ms: med(x.fields) })
  return { view: name, hidden: r(arms.a), shown: r(arms.b), frame_ratio: +(med(arms.b.frame) / med(arms.a.frame)).toFixed(2), n: Math.min(arms.a.frame.length, arms.b.frame.length), regions }
}
if (abFrames > 0) {
  await page.evaluate((t) => window.lucidGoose.tools.call('set_time', { time: t }), INSTANTS.day)
  for (const name of ['above', 'under']) {
    const r = await abAt(name, abFrames)
    log('ab', JSON.stringify(r))
    results.ab.push(r)
  }
}
console.log(JSON.stringify(results, null, 1))
fs.writeFileSync(path.join(out, 'jelly-browser.json'), JSON.stringify(results, null, 1) + '\n')
await browser.close()
