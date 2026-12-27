// Two builds of the app side by side: the same picture? how much work, how much time? Run it before each release.
//   node scripts/compare-builds.mjs <app folder before> <app folder after> [--at "#ana?do=push&view=whole"] [--before-at "#orchard"] [--desktop] [--rounds 9] [--parts] [--out folder]
// Both draw in turn, so a busy computer slows both. Software GPU: use the ratio, not the milliseconds. Why and what the numbers cannot show: skills/frame-rate.
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args.splice(i, 2)[1]) }, on = (k) => { const i = args.indexOf('--' + k); if (i >= 0) args.splice(i, 1); return i >= 0 }
const desktop = on('desktop'), parts = on('parts'), at = flag('at', '#ana?do=push&view=whole'), first = flag('before-at', at), rounds = +flag('rounds', 9), out = flag('out', ''), origin = 'http://localhost:1', folders = args.map((f) => resolve(f))
if (folders.length !== 2 || !folders.every((f) => existsSync(f + '/index.html'))) { console.error('Give two folders with an index.html'); process.exit(2) }
const PARTS = { hair: ['', 3000], clothes: ['cloth|watch|body', 0], skin: ['· skin$', 0], face: ['· face$|smooth', 0], 'eyes, teeth': ['eye|hard|lash', 0], shadow: null }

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
async function open(root, i) {
  const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
  const page = await browser.newPage(desktop ? { viewport: { width: 1440, height: 860 }, deviceScaleFactor: 2 } : { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }), errors = []
  page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); return url.origin === origin && path.startsWith(root + sep) && existsSync(path) ? route.fulfill({ path }) : (errors.push('no file ' + url.pathname), route.abort()) })
  await page.addInitScript(watch); await page.goto(origin + '/index.html?offscreen&renderer=webgpu' + (i ? at : first))
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  /** One step of 1/60 s and one picture; milliseconds until the GPU has it. off: a part that is not drawn. */
  const draw = (off = null, count = false) => page.evaluate(async ([off, count]) => { const W = __watch; W.off = off; W.count = count ? { bytes: 0, passes: 0, compute: 0, draws: 0, triangles: 0 } : null
    player.world.step(1 / 60); W.tick(1000 / 60); player.last = null; player.stillFrame = null; const from = W.real(); player.frame(performance.now()); await player.stage.device.queue.onSubmittedWorkDone(); const ms = W.real() - from
    while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); const c = W.count; W.off = W.count = null; return { ms, ...c } }, [off, count])
  await draw(); for (let old = -1, k = 0; k < 40; k++) { const n = await page.evaluate(() => __watch.pipes); if (n === old) break; old = n; await page.waitForTimeout(4000) }
  return { page, browser, errors, draw }
}
const sides = await Promise.all(folders.map(open)), middle = (l) => l.sort((a, b) => a - b)[l.length >> 1]
/** Each round draws one picture of each build and, for a part, one without it; the order changes from round to round. */
async function cost(n, off) { const ms = [[], []], without = [[], []], ratio = []; for (let k = 0; k < n; k++) { const t = []; for (const i of k % 2 ? [1, 0] : [0, 1]) { ms[i].push((t[i] = (await sides[i].draw()).ms)); if (off) without[i].push(t[i] - (await sides[i].draw(off)).ms) } ratio.push(t[1] / t[0]) } return { ms: ms.map(middle), part: off && without.map(middle), ratio: middle(ratio) } }
try {
  for (const s of sides) for (let k = 0; k < 3; k++) await s.draw()
  const pictures = []; for (const [i, s] of sides.entries()) { if (out) mkdirSync(out, { recursive: true }); pictures.push((await s.page.screenshot({ scale: 'css', ...(out ? { path: `${out}/${i ? 'after' : 'before'}.png` } : {}) })).toString('base64')) }
  const same = await sides[0].page.evaluate(async (list) => { const d = await Promise.all(list.map(async (b) => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), x = new OffscreenCanvas(im.width, im.height).getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height).data })); let most = 0, over = 0; for (let i = 0; i < d[0].length; i += 4) { const e = Math.max(...[0, 1, 2].map((k) => Math.abs(d[0][i + k] - d[1][i + k]))); most = Math.max(most, e); over += e > 12 } return { most, over, points: d[0].length / 4 } }, pictures)
  console.log(`picture: largest difference ${same.most} of 255, ${same.over} of ${same.points} points differ by more than 12`)
  const work = []; for (const s of sides) { const sum = {}; for (let k = 0; k < 8; k++) for (const [n, v] of Object.entries(await s.draw(null, true))) sum[n] = (sum[n] ?? 0) + v / 8; work.push(sum) } for (const k of ['triangles', 'draws', 'passes', 'compute', 'bytes']) console.log(`${k}: ${Math.round(work[0][k])} -> ${Math.round(work[1][k])}`)
  const all = await cost(rounds, null); console.log(`time of a picture: ${all.ms.map(Math.round).join(' -> ')} ms, ratio ${all.ratio.toFixed(2)}`)
  if (parts) for (const [k, p] of Object.entries(PARTS)) { const c = await cost(Math.ceil(rounds / 2), p ? { like: p[0], least: p[1] } : { shadow: true }); console.log(`  ${k}: about ${c.part.map(Math.round).join(' -> ')} ms`) }
  for (const [i, s] of sides.entries()) if (s.errors.length) { process.exitCode = 1; console.log((i ? 'after' : 'before') + ', errors: ' + s.errors.slice(0, 4).join(' | ')) }
} finally { await Promise.all(sides.map((s) => s.browser.close())) }
