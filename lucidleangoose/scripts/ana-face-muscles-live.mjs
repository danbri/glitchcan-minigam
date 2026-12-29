// Pictures and times of the face muscles in a built app or a snapshot, 390 x 844, software WebGPU: front, three-quarter and side; rest, wide open, M, UW and smile; Lite.
//   node scripts/ana-face-muscles-live.mjs <folder of the site> <folder for pictures> [--times]      SCALE=0.67 LITE=1 ONLY=front,M
// The faces are held by the signal that speech uses, so the true face physics makes them. The times say nothing about a phone; only the difference with and without the layer counts.
import { createReadStream, mkdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { chromium } from 'playwright'
const site = resolve(process.argv[2]), out = resolve(process.argv[3]), only = process.env.ONLY?.split(','), HIDE = 'P.ana.fat:c0.skin:c0.mouth:c0.facehair:c0.hair:c0.jewellery:c0.underwear:c0.shirt:c0.trousers:c0.belt:c0.shoes:c0~main@person.finish'; mkdirSync(out, { recursive: true })
const KIND = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }
const server = createServer((q, r) => { let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html'; try { const f = join(site, p); if (!statSync(f).isFile()) throw 0; r.setHeader('Content-Type', KIND[extname(f)] ?? 'application/octet-stream'); createReadStream(f).pipe(r) } catch { r.statusCode = 404; r.end() } })
await new Promise((d) => server.listen(0, '127.0.0.1', d))
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), errors = []; page.setDefaultTimeout(600000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.addInitScript((scale) => {
  let now; Object.defineProperty(window, 'player', { get: () => now, set(p) { now = p; if (scale) p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } })
  window.draw = async (n = 1) => { for (let i = 0; i < n; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); await player.stage.device.queue.onSubmittedWorkDone(); while (player.stage.busy || player.stage.pending) await new Promise((d) => setTimeout(d, 30)) } }
  window.settle = async (n = 5) => { for (let i = 0; i < n; i++) { await draw(1); await player.world.atlas.layersReady?.(); await new Promise((d) => setTimeout(d, 200)) } }
  // Hold her face and look at it from an angle in degrees: 0 front, 90 her left side.
  window.hold = (mouth, extra, yaw, far = 0.8) => { const { ana } = player.world.atlas, live = ana.face, face = live.head.face, reflex = live.reflex; reflex.signal.mouth = mouth; reflex.extra = extra ?? {}; for (let i = 0; i < 120; i++) { reflex.step(1 / 60); face.step(1 / 60) } face.pose(); live.head.update?.()
    const e = ana.eyesAt(), t = (yaw * Math.PI) / 180, T = [e[0] - 0.05, e[1] - 0.045, e[2]]; player.camera.position.set(T[0] + far * Math.cos(t), T[1], T[2] - far * Math.sin(t)); player.controls?.target?.set(...T); player.camera.lookAt(...T); return { jaw: +face.jaw.open.toFixed(3) } }
}, process.env.LITE ? 0 : +(process.env.SCALE || 0.67))
const { STARTS } = await import('../docs/studies/faces/expressions.js'), quiet = { jaw: 0, shut: 0, open: 0, round: 0 }
const JOBS = [['front', quiet, null, 0], ['three-quarter', quiet, null, 45], ['side', quiet, null, 90], ['other-side', quiet, null, -60], ['wide', { jaw: 0.3, shut: 0, open: 1, round: 0 }, null, 25], ['M', { jaw: 0, shut: 1, open: 0, round: 0 }, null, 25], ['UW', { jaw: 0.06, shut: 0, open: 0.25, round: 1 }, null, 25], ['smile', null, STARTS.Smile, 25]]
try {
  await page.goto(`http://127.0.0.1:${server.address().port}/?offscreen&renderer=webgpu${process.env.LITE ? '&quality=lite' : ''}#ana?do=face&view=face&comp=${HIDE}`); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden); await page.evaluate(() => settle(6)); await page.screenshot({ path: join(out, 'page.png') })
  if (process.argv.includes('--times')) {
    // The processor time of a picture and the time until the software GPU has drawn it, in turns with and without the bodies of the face.
    const times = await page.evaluate(async () => { const { ana } = player.world.atlas, f = ana.layers.faceMuscles, own = { render: f.renderLayered, shadow: f.shadow, update: f.update }, sum = { on: [], off: [] }; for (let i = 0; i < 24; i++) { const on = i % 2 === 0; f.renderLayered = on ? own.render : () => {}; f.shadow = on ? own.shadow : () => {}; f.update = on ? own.update : () => {}; player.last = null; player.stillFrame = null; const a = performance.now(); player.frame(a); const b = performance.now(); await player.stage.device.queue.onSubmittedWorkDone(); while (player.stage.busy || player.stage.pending) await new Promise((d) => setTimeout(d, 5)); if (i > 3) sum[on ? 'on' : 'off'].push([b - a, performance.now() - a]) } Object.assign(f, { renderLayered: own.render, shadow: own.shadow, update: own.update }); const mid = (l, k) => +l.map((v) => v[k]).sort((x, y) => x - y)[l.length >> 1].toFixed(2); let own2 = performance.now(); for (let i = 0; i < 2000; i++) f.update(); own2 = (performance.now() - own2) / 2000; return { size: [player.stage.canvas?.width, player.stage.canvas?.height], with: { page: mid(sum.on, 0), drawn: mid(sum.on, 1) }, without: { page: mid(sum.off, 0), drawn: mid(sum.off, 1) }, update: +own2.toFixed(4), triangles: f.triangles } }); console.log('times, ms', JSON.stringify(times))
  }
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' })
  for (const [name, mouth, extra, yaw] of JOBS) { if (only && !only.includes(name)) continue; const at = await page.evaluate(async ([m, e, y]) => { const r = hold(m, e, y); await draw(2); return r }, [mouth, extra, yaw]); await page.screenshot({ path: join(out, name + '.png') }); console.log(name, JSON.stringify(at)) }
  console.log('layers', await page.evaluate(() => (player.world.atlas.ana.layers.faceMuscles?.painted ? 'the muscles of the face are drawn' : 'NOT DRAWN') + ' ' + (player.world.atlas.stats.layersError ?? '')))
} catch (e) { errors.push(e.message) } finally { await browser.close(); server.close() }
console.log(errors.length ? 'errors: ' + [...new Set(errors)].join(' | ') : 'no error in the page'); process.exitCode = errors.length ? 1 : 0
