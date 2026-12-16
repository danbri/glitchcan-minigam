// Paused means frozen, in the page: open a link, let it run, pause, take two screenshots GAP ms apart and count the
// changed pixels (0 expected). Headless Chromium, deviceScaleFactor 1, 390 x 844; GPU=1 for WebGPU on SwiftShader
// (software), else the page's own choice. Docs: docs/squibb-anatomy-20261215.md section 11.1.
//   npx vite build --outDir <dist> && node scripts/pause-check.mjs <dist> '<hash>' [outdir]
//   env: GPU=1, WARM=ms before the pause, GAP=ms between the shots, ECON=1 (economy on before the pause),
//        PAUSE=play (the toolbar's pause, default) | panel (the anatomy panel's clock of the flight studio) |
//        pop (the panel's clock first, then the toolbar: what the toolbar's pause alone changes) |
//        stand (the rooftop stand's own pause, placed.control)
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
const dist = process.argv[2]
const hash = process.argv[3] ?? '#dragon'
const out = process.argv[4] ?? '/tmp/claude-0/s/614765913608/scratchpad/shots'
const gpu = process.env.GPU === '1'
fs.mkdirSync(out, { recursive: true })
const exe = fs.readdirSync('/opt/pw-browsers').filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse().map(d => '/opt/pw-browsers/' + d + '/chrome-headless-shell-linux64/chrome-headless-shell').find(f => fs.existsSync(f))
const browser = await chromium.launch(gpu ? { executablePath: exe, args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] } : { executablePath: exe })
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) })
await page.route('**/*', (r) => {
  const u = new URL(r.request().url())
  const p = decodeURIComponent(u.pathname)
  const file = u.hostname === 'goose.test' ? path.join(dist, p === '/' ? 'index.html' : p) : null
  if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
  return r.fulfill({ path: file })
})
const t0 = Date.now()
await page.goto('https://goose.test/' + hash)
await page.waitForFunction(() => window.ready && window.player?.world, null, { timeout: 400000, polling: 500 })
await page.waitForTimeout(Number(process.env.WARM ?? 8000))
const state = () => page.evaluate(() => {
  const w = window.player.world
  return { time: w.time, paused: window.player.paused, frames: window.player.missedFrames }
})
if (process.env.ECON === '1') await page.evaluate(() => { const q = window.player.quality; q.economy = true; q.scale = 0.52; q.sample = () => {}; window.player.resize() })
if (process.env.PAUSE === 'pop') { await page.evaluate(() => { window.player.world.dragon.flight.clock.paused = true }); await page.waitForTimeout(3000) }
const q = () => page.evaluate(() => ({ economy: window.player.economy, qe: window.player.quality.economy, forced: window.player.quality.forced, scale: window.player.quality.scale, w: window.player.canvas.width, h: window.player.canvas.height }))
console.log('before', JSON.stringify(await q()))
if (process.env.PAUSE === 'pop') { const a0 = await page.screenshot({ path: path.join(out, 'a0.png') }) }
if (process.env.PAUSE === 'stand') console.log('stand', JSON.stringify(await page.evaluate(() => { const pl = window.player.world.moglob.placed; const id = [...pl.states.records.keys()].find((k) => /^rooftop/.test(k)); return { id, r: pl.control(id, { paused: true })?.now?.paused } })))
else if (process.env.PAUSE === 'panel') await page.evaluate(() => { window.player.world.dragon.flight.clock.paused = true })
else await page.click('#play')
await page.waitForTimeout(3000)
const s1 = await state()
console.log('after', JSON.stringify(await q()))
const a = await page.screenshot({ path: path.join(out, 'a.png') })
await page.waitForTimeout(Number(process.env.GAP ?? 2000))
const s2 = await state()
s2.placed = await page.evaluate(() => { const pl = window.player.world.moglob?.placed; return pl ? [...pl.states.records.values()].filter((r) => /rooftop|patrol/.test(r.id)).map((r) => r.id + ':' + r.state + ':' + Math.round(r.distance) + ':' + r.loads + ':' + JSON.stringify(r.armed)) : null })
s2.dragon = await page.evaluate(() => { const w = window.player.world; const d = w.dragon; return d ? { wings: !!d.wings, wingTime: d.wings?.wings.sim.time ?? d.flight?.wings.sim.time ?? null } : null })
if (process.env.PAUSE === 'stand') s2.stand = await page.evaluate(() => { const pl = window.player.world.moglob.placed; return pl.controls('rooftop-stand')?.now })
const b = await page.screenshot({ path: path.join(out, 'b.png') })
const diff = await page.evaluate(async ([a, b]) => {
  const load = (u) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = u })
  const [ia, ib] = await Promise.all([load(a), load(b)])
  const c = new OffscreenCanvas(ia.width, ia.height), g = c.getContext('2d')
  g.drawImage(ia, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data
  g.drawImage(ib, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data
  let n = 0, sum = 0
  for (let i = 0; i < da.length; i += 4) { const d = Math.abs(da[i]-db[i])+Math.abs(da[i+1]-db[i+1])+Math.abs(da[i+2]-db[i+2]); sum += d; if (d > 24) n++ }
  return { changed: n, total: da.length / 4, meanAbs: sum / (da.length / 4) }
}, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64')])
console.log(JSON.stringify({ hash, gpu, s1, s2, diff, errors: errors.slice(0, 5), secs: (Date.now() - t0) / 1000 }))
await browser.close()
