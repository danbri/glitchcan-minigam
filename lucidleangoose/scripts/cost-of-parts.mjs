// What costs time in a picture? One build, several addresses, and for each the time with a part left out.
//   node scripts/cost-of-parts.mjs <app folder> [--rounds 7] [--desktop] '<#address>|<part of a pipeline label>,<…>' …      a part "shadow" leaves out the shadow pass
// The pipelines must have labels. Software GPU: compare the numbers with each other. Use: skills/frame-rate.
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1] }, on = (k) => { const i = args.indexOf('--' + k); if (i >= 0) args.splice(i, 1); return i >= 0 }
const desktop = on('desktop'), rounds = +flag('rounds', 7), origin = 'http://localhost:1', folder = resolve(args.shift() ?? ''), middle = (l) => l.sort((a, b) => a - b)[l.length >> 1]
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
for (const line of args) {
  const [at, list = ''] = line.split('|'), { browser, page, errors, draw } = await open(folder, at)
  try {
    for (let k = 0; k < 4; k++) await draw()
    const parts = list.split(',').filter(Boolean), whole = [], less = parts.map(() => []), sum = await draw(null, true)
    for (let r = 0; r < rounds; r++) { const a = (await draw()).ms; whole.push(a); for (const [k, p] of parts.entries()) less[k].push(a - (await draw(p === 'shadow' ? { shadow: true } : { like: p, least: 0 })).ms) }
    console.log(`${at}: ${Math.round(middle(whole))} ms, ${sum.triangles} triangles, ${sum.draws} draws, ${sum.passes} passes`); parts.forEach((p, k) => console.log(`  ${p}: about ${Math.round(middle(less[k]))} ms`))
    console.log('  place:', await page.evaluate(() => JSON.stringify(player.world.atlas?.stats?.place ?? null)))
    if (errors.length) { process.exitCode = 1; console.log('  errors: ' + errors.slice(0, 4).join(' | ')) }
  } finally { await browser.close() }
}
