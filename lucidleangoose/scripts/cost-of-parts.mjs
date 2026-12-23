// What costs time in a picture? One build, several addresses, and for each the time with a part left out.
//   node scripts/cost-of-parts.mjs <app folder> [--rounds 7] [--desktop] [--turn] [--watch 10] '<#address>|<part of a pipeline label>,<…>' …
// A part "shadow" leaves out the shadow pass. --turn: also while the camera goes round her, and the pictures after it. --watch: in so many seconds, how often a place draws its scenery again.
// The last lines give the time of each address against the first one.
// The pipelines must have labels. Software GPU: compare the numbers with each other. Use: skills/frame-rate.
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1] }, on = (k) => { const i = args.indexOf('--' + k); if (i >= 0) args.splice(i, 1); return i >= 0 }
const desktop = on('desktop'), turning = on('turn'), seconds = +flag('watch', 0), rounds = +flag('rounds', 7), origin = 'http://localhost:1', folder = resolve(args.shift() ?? ''), middle = (l) => l.sort((a, b) => a - b)[l.length >> 1]
if (!existsSync(folder + '/index.html') || !args.length) { console.error('Give a folder with an index.html, and an address'); process.exit(2) }

/** Runs in the page before the app: a fixed clock and fixed random numbers, and counters at the WebGPU interface. */
function watch() {
  const real = performance.now.bind(performance); let clock = 1000, seed = 7, current
  performance.now = () => clock; Math.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  const W = (window.__watch = { real, tick: (ms) => (clock += ms), count: null, off: null, pipes: 0 }), wrap = (P, k, f) => { const o = P[k]; P[k] = function (...a) { return f.call(this, o, a) } }
  for (const k of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createComputePipelineAsync']) wrap(GPUDevice.prototype, k, function (o, a) { W.pipes++; return o.apply(this, a) })
  wrap(GPUQueue.prototype, 'writeBuffer', function (o, a) { if (W.count) W.count.bytes += a[4] != null ? a[4] * (a[2].BYTES_PER_ELEMENT ?? 1) : a[2].byteLength; return o.apply(this, a) })
  const shade = new WeakSet(), name = new WeakMap()
  wrap(GPUCommandEncoder.prototype, 'beginRenderPass', function (o, a) { const p = o.apply(this, a); if (W.count) W.count.passes++; if (![...(a[0].colorAttachments ?? [])].some(Boolean)) shade.add(p); return p })
  wrap(GPUCommandEncoder.prototype, 'beginComputePass', function (o, a) { if (W.count) W.count.compute++; return o.apply(this, a) })
  wrap(GPURenderPassEncoder.prototype, 'setPipeline', function (o, a) { name.set(this, a[0].label); return o.apply(this, a) })
  for (const k of ['draw', 'drawIndexed']) wrap(GPURenderPassEncoder.prototype, k, function (o, a) {
    const n = a[0] * (a[1] ?? 1), label = name.get(this) ?? ''
    if (W.off && (W.off.shadow ? shade.has(this) : !shade.has(this) && (W.off.least ? !label && n > W.off.least : RegExp(W.off.like).test(label)))) return
    if (W.count) { W.count.draws++; W.count.triangles += Math.round(n / 3) } return o.apply(this, a)
  })
  Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } })
}
async function open(root, at) {
  const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
  const page = await browser.newPage(desktop ? { viewport: { width: 1440, height: 860 }, deviceScaleFactor: 2 } : { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }), errors = []
  page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); return url.origin === origin && path.startsWith(root + sep) && existsSync(path) ? route.fulfill({ path }) : (errors.push('no file ' + url.pathname), route.abort()) })
  await page.addInitScript(watch); await page.goto(origin + '/index.html?offscreen&renderer=webgpu' + at)
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  /** One step of 1/60 s and one picture; milliseconds until the GPU has it. off: a part that is not drawn. */
  const draw = (off = null, count = false) => page.evaluate(async ([off, count]) => { const W = __watch; W.off = off; W.count = count ? { bytes: 0, passes: 0, compute: 0, draws: 0, triangles: 0 } : null
    player.world.step(1 / 60); W.tick(1000 / 60); player.last = null; player.stillFrame = null; const from = W.real(); player.frame(performance.now()); await player.stage.device.queue.onSubmittedWorkDone(); const ms = W.real() - from
    while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); const c = W.count; W.off = W.count = null; return { ms, ...c } }, [off, count])
  await draw(); for (let old = -1, k = 0; k < 40; k++) { const n = await page.evaluate(() => __watch.pipes); if (n === old) break; old = n; await page.waitForTimeout(4000) }
  return { page, browser, errors, draw }
}
const show = (l) => `${Math.round(middle([...l]))} ms, longest ${Math.round(Math.max(...l))}`, base = {}
for (const line of args) {
  const [at, list = ''] = line.split('|'), { browser, page, errors, draw } = await open(folder, at)
  const place = () => page.evaluate(() => JSON.stringify(player.world.atlas?.stats?.place ?? null))
  /** The camera goes round her by this angle, rad, as with a finger. */
  const turn = (by) => page.evaluate((by) => { const c = player.camera.position, t = player.controls.target, x = c.x - t.x, z = c.z - t.z; c.x = t.x + x * Math.cos(by) - z * Math.sin(by); c.z = t.z + x * Math.sin(by) + z * Math.cos(by) }, by)
  try {
    for (let k = 0; k < 4; k++) await draw()
    const parts = list.split(',').filter(Boolean), whole = [], less = parts.map(() => []), sum = await draw(null, true)
    for (let r = 0; r < rounds; r++) { const a = (await draw()).ms; whole.push(a); for (const [k, p] of parts.entries()) less[k].push(a - (await draw(p === 'shadow' ? { shadow: true } : { like: p, least: 0 })).ms) }
    const rest = middle([...whole]); base[at] = rest
    console.log(`${at}\n  at rest: ${show(whole)}; ${sum.triangles} triangles, ${sum.draws} draws, ${sum.passes} passes`); parts.forEach((p, k) => console.log(`    ${p}: about ${Math.round(middle(less[k]))} ms`))
    if (turning) { const moved = [], after = []; for (let r = 0; r < rounds; r++) { await turn(r % 8 < 4 ? 0.03 : -0.03); moved.push((await draw()).ms) } for (let r = 0; r < 8; r++) after.push((await draw()).ms); console.log(`  the camera turns: ${show(moved)}; the 8 pictures after it: ${show(after)}`) }
    if (seconds) { // how often the scenery is drawn again: small pictures, 1/30 s for each
      await page.setViewportSize({ width: 98, height: 195 }); await draw(); const was = JSON.parse(await place()); for (let k = 0; k < 30 * seconds; k++) { await page.evaluate(() => player.world.step(1 / 60)); await draw() }
      const now = JSON.parse(await place()); if (now) console.log(`  in ${seconds} s (${30 * seconds} pictures): ${['pictures', 'half', 'kept'].map((k) => k + ' ' + (now[k] - was[k])).join(', ')}`)
    }
    console.log('  place:', await place()); if (errors.length) { process.exitCode = 1; console.log('  errors: ' + errors.slice(0, 4).join(' | ')) }
  } catch (e) { process.exitCode = 1; console.log(at, 'NOT', e.message.split('\n')[0], errors.slice(0, 4).join(' | ').slice(0, 900), await page.evaluate(() => document.querySelector('#error')?.textContent).catch(() => '')) } finally { await browser.close() }
}
const [one, ...others] = Object.entries(base); for (const [at, ms] of others) console.log(`${at} : ${one[0]} = ${(ms / one[1]).toFixed(2)}`)
