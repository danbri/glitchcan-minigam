// What costs time in a picture? One build, several addresses, and for each the time with a part left out.
//   node scripts/cost-of-parts.mjs <app folder> [--rounds 7] [--desktop] [--turn] [--watch 10] '<#address>|<part of a pipeline label>,<…>' …
// '<folder>::<#address>|…' takes this address from another folder. A part "shadow" leaves out the shadow pass. |* alone: each program that draws or calculates in the picture, one by one. --turn: also while the camera goes round her, and the pictures after it. After a turn, pictures of a place are sorted by kind: a half picture or a strip of the full one. --watch: in so many seconds, how often a place draws its scenery again.
// All addresses are open at the same time, each in its own browser, and draw in turn, so a busy computer slows all of them. Two numbers for each picture: ms until it is ready, and
// the processor time (cpu) of the GPU process, which other programs do not change much. The last lines give each address against the first one: the median of the ratios of the rounds.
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
  for (const k of ['createRenderPipeline', 'createRenderPipelineAsync', 'createComputePipeline', 'createComputePipelineAsync']) wrap(GPUDevice.prototype, k, function (o, a) { W.pipes++; const own = a[0].label; a[0].label = own || `no label ${a[0].vertex?.entryPoint ?? a[0].compute?.entryPoint ?? ''} ${a[0].fragment?.entryPoint ?? ''} ${a[0].vertex?.module?.label ?? ''}`; return o.apply(this, a) })
  wrap(GPUQueue.prototype, 'writeBuffer', function (o, a) { if (W.count) W.count.bytes += a[4] != null ? a[4] * (a[2].BYTES_PER_ELEMENT ?? 1) : a[2].byteLength; return o.apply(this, a) })
  const shade = new WeakSet(), name = new WeakMap()
  wrap(GPUCommandEncoder.prototype, 'beginRenderPass', function (o, a) { const p = o.apply(this, a); if (W.count) W.count.passes++; if (![...(a[0].colorAttachments ?? [])].some(Boolean)) shade.add(p); return p })
  wrap(GPUCommandEncoder.prototype, 'beginComputePass', function (o, a) { if (W.count) W.count.compute++; return o.apply(this, a) })
  wrap(GPURenderPassEncoder.prototype, 'setPipeline', function (o, a) { name.set(this, a[0].label); return o.apply(this, a) })
  wrap(GPUComputePassEncoder.prototype, 'setPipeline', function (o, a) { name.set(this, a[0].label); return o.apply(this, a) })
  wrap(GPUComputePassEncoder.prototype, 'dispatchWorkgroups', function (o, a) { const label = name.get(this) ?? ''; W.names?.add(label); if (W.off?.only === label) return; return o.apply(this, a) })
  for (const k of ['draw', 'drawIndexed']) wrap(GPURenderPassEncoder.prototype, k, function (o, a) {
    const n = a[0] * (a[1] ?? 1), label = (shade.has(this) ? 'shadow: ' : '') + (name.get(this) ?? ''); W.names?.add(label); if (W.off?.only != null) { if (W.off.only === label) return }
    else if (W.off && (W.off.shadow ? shade.has(this) : !shade.has(this) && (W.off.least ? label.startsWith('no label') && n > W.off.least : RegExp(W.off.like).test(label)))) return
    if (W.count) { W.count.draws++; W.count.triangles += Math.round(n / 3) } return o.apply(this, a)
  })
  Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } })
}
const browsers = []
async function open(root, at) {
  const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] }); browsers.push(browser)
  const page = await browser.newPage(desktop ? { viewport: { width: 1440, height: 860 }, deviceScaleFactor: 2 } : { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }), errors = []
  page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); return url.origin === origin && path.startsWith(root + sep) && existsSync(path) ? route.fulfill({ path }) : (errors.push('no file ' + url.pathname), route.abort()) })
  await page.addInitScript(watch); await page.goto(origin + '/index.html?offscreen&renderer=webgpu' + at)
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  const cdp = await browser.newBrowserCDPSession(), used = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.filter((p) => /gpu/i.test(p.type)).reduce((s, p) => s + 1000 * p.cpuTime, 0)
  /** One step of 1/60 s and one picture; milliseconds until the GPU has it, and its processor time. off: a part that is not drawn. */
  const draw = async (off = null, count = false) => { const was = await used(), d = await picture(off, count); return { ...d, cpu: (await used()) - was } }, picture = (off, count) => page.evaluate(async ([off, count]) => { const W = __watch, place = () => player.world.atlas?.stats?.place, old = { ...place() }; W.off = off; W.count = count ? { bytes: 0, passes: 0, compute: 0, draws: 0, triangles: 0 } : null
    player.world.step(1 / 60); W.tick(1000 / 60); player.last = null; player.stillFrame = null; const from = W.real(); player.frame(performance.now()); await player.stage.device.queue.onSubmittedWorkDone(); const ms = W.real() - from
    while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); const c = W.count; W.off = W.count = null; const now = place(); return { ms, ...c, kind: !now ? '' : now.half > old.half ? 'half' : now.kept > old.kept ? 'kept' : 'strip' } }, [off, count])
  await draw(); for (let old = -1, same = 0, k = 0; k < 60 && same < 3; k++) { const n = await page.evaluate(() => __watch.pipes); same = n === old ? same + 1 : 0; old = n; await page.waitForTimeout(3000); await draw() }
  return { page, errors, draw }
}
const show = (l) => ['ms', 'cpu'].map((k) => `${Math.round(middle(l.map((d) => d[k])))}${k === 'ms' ? ' ms' : ' cpu'}, longest ${Math.round(Math.max(...l.map((d) => d[k])))}`).join('; ')
/** The camera goes round her by this angle, rad, as with a finger. */
const turn = (page, by) => page.evaluate((by) => { const c = player.camera.position, t = player.controls.target, x = c.x - t.x, z = c.z - t.z; c.x = t.x + x * Math.cos(by) - z * Math.sin(by); c.z = t.z + x * Math.sin(by) + z * Math.cos(by) }, by)
const place = (s) => s.page.evaluate(() => JSON.stringify(player.world.atlas?.stats?.place ?? null)), sides = []
/** Each address one time, then again; the order turns round. */
async function each(n, f) { for (let r = 0; r < n; r++) for (const s of r % 2 ? [...sides].reverse() : sides) await f(s, r) }
try {
  for (const line of args) { const [name, list = ''] = line.split('|'), [at, where = folder] = name.split('::').reverse(), s = { at: name, parts: list.split(',').filter(Boolean), rest: [], turned: [], after: [] }; sides.push(Object.assign(s, await open(resolve(where), at))); s.less = s.parts.map(() => []); for (let k = 0; k < 4; k++) await s.draw(); s.sum = await s.draw(null, true); if (s.parts[0] === '*') { await s.page.evaluate(() => { __watch.names = new Set() }); await s.draw(); s.parts = (await s.page.evaluate(() => { const l = [...__watch.names]; __watch.names = null; return l })).map((only) => ({ only })); s.less = s.parts.map(() => []) } }
  // In each round: one picture after a turn of the camera, ten more until all is stored, one at rest, then those without a part.
  for (let r = 0; r < rounds; r++) {
    if (turning) { await each(1, async (s) => { await turn(s.page, r % 8 < 4 ? 0.03 : -0.03); s.turned.push(await s.draw()) }); await each(10, async (s) => s.after.push(await s.draw())) }
    await each(1, async (s) => { const a = await s.draw(); s.rest.push(a); for (const [k, p] of s.parts.entries()) { const b = await s.draw(p.only != null ? p : p === 'shadow' ? { shadow: true } : { like: p, least: 0 }); s.less[k].push({ ms: a.ms - b.ms, cpu: a.cpu - b.cpu }) } })
  }
  if (seconds) for (const s of sides) { // how often the scenery is drawn again: small pictures, 1/30 s for each
    await s.page.setViewportSize({ width: 98, height: 195 }); await s.draw(); const was = JSON.parse(await place(s)); if (!was) continue
    for (let k = 0; k < 30 * seconds; k++) { await s.page.evaluate(() => player.world.step(1 / 60)); await s.draw() } const now = JSON.parse(await place(s)); s.again = `  in ${seconds} s (${30 * seconds} pictures): ${['pictures', 'half', 'kept'].map((k) => k + ' ' + (now[k] - was[k])).join(', ')}`
  }
  for (const s of sides) {
    console.log(`${s.at}\n  at rest: ${show(s.rest)}; ${s.sum.triangles} triangles, ${s.sum.draws} draws, ${s.sum.passes} passes`); s.parts.forEach((p, k) => console.log(`    ${p.only ?? p}: about ${show(s.less[k]).replace(/, longest -?\d+/g, '')}`))
    if (turning) console.log(`  the camera turns: ${show(s.turned)}\n  the 10 pictures after it: ${show(s.after)}`); if (s.again) console.log(s.again); console.log('  place:', await place(s))
  }
  const [one, ...others] = sides, against = (a, b) => ['ms', 'cpu'].map((k) => `${middle(a.map((d, r) => d[k] / b[r][k])).toFixed(2)} ${k}`).join(', '), most = (a, b) => ['ms', 'cpu'].map((k) => `${(Math.max(...a.map((d) => d[k])) / Math.max(...b.map((d) => d[k]))).toFixed(2)} ${k}`).join(', ')
  // After a turn: a half picture (the camera follows her again) or one strip of the full picture (the scenery is stored again)?
  for (const s of others) for (const kind of ['half', 'strip']) { const l = [...s.after, ...s.rest].filter((d) => d.kind === kind); if (l.length) console.log(`${s.at}\n  ${l.length} pictures at rest or after a turn are '${kind}': ${show(l)}; the longest against the longest at rest of the first address ${most(l, one.rest)}`) }
  for (const s of others) { console.log(`${s.at} : ${one.at}\n  at rest ${against(s.rest, one.rest)}; longest ${most(s.rest, one.rest)}`); if (turning) console.log(`  turning ${against(s.turned, one.turned)}; longest against the longest at rest ${most(s.turned, one.rest)}\n  the 10 pictures after it ${against(s.after, one.after)}; longest against the longest at rest ${most(s.after, one.rest)}`) }
} catch (e) { process.exitCode = 1; console.log('NOT', e.message.split('\n')[0]) } finally { for (const s of sides) { if (s.errors.length) { process.exitCode = 1; console.log(s.at, 'errors: ' + s.errors.slice(0, 4).join(' | ')) } } for (const b of browsers) await b.close() }
