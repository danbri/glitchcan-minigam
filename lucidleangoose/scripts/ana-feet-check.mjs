// Are Ana's bare feet in the picture of the built app? node scripts/ana-feet-check.mjs <app folder> [picture.png]  (about 1 minute, software WebGPU).
// At the places where a line of sight meets a toe, the picture must have the colour of skin, not of the floor. Why: skill person-bodies, "Judge a form in the app".
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder = 'app', out] = process.argv.slice(2), root = resolve(folder), types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 } }), errors = []; page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
  await page.route('**/*', (r) => { const u = new URL(r.request().url()), p = resolve(root, decodeURIComponent(u.pathname.slice(1))); return u.hostname === 'localhost' && p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ body: readFileSync(p), contentType: types[extname(p)] ?? 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }) })
  await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
  await page.goto('http://localhost:1/index.html?offscreen&renderer=webgpu#ana?do=push&view=feet&comp=P.ana.shoes:c0~main@person.finish'); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  const fault = await page.evaluate(() => (document.querySelector('#error').hidden ? '' : document.querySelector('#error').textContent)); if (fault) throw Error(fault)
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' })
  for (let i = 0; i < 3; i++) await page.evaluate(async () => { player.world.step(1 / 60); player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); await player.stage.device.queue.onSubmittedWorkDone() })
  const shot = await page.screenshot(); if (out) writeFileSync(out, shot)
  const seen = await page.evaluate(async (data) => {
    const picture = await createImageBitmap(await (await fetch(data)).blob()), g = Object.assign(document.createElement('canvas'), { width: picture.width, height: picture.height }).getContext('2d'); g.drawImage(picture, 0, 0)
    const w = player.world; await w.makeEditable(); const c = player.camera, box = player.canvas.getBoundingClientRect(), toes = {}; c.updateMatrixWorld()
    for (let y = -0.98; y < 0.98; y += 0.01) for (let x = -0.98; x < 0.98; x += 0.02) { const id = w.character.pick(c.position, c.position.clone().set(x, y, 0.5).unproject(c)), n = /toes\/children\/(\d)/.exec(id ?? '')?.[1]; if (n == null) continue
      const [r, gr, b] = g.getImageData(Math.round(box.x + (x + 1) / 2 * box.width), Math.round(box.y + (1 - y) / 2 * box.height), 1, 1).data; (toes[n] ??= [0, 0])[0]++; if (r > b + 25 && r > gr) toes[n][1]++ }
    return toes
  }, 'data:image/png;base64,' + shot.toString('base64'))
  const share = [0, 1, 2, 3, 4].map((n) => (seen[n] ? seen[n][1] / seen[n][0] : 0)), good = share.every((v) => v > 0.7) && !errors.length
  console.log(`${good ? 'Good' : 'FAULT'}: share of each toe with the colour of skin, big toe first: ${share.map((v) => v.toFixed(2)).join(' ')}${errors.length ? ' · ' + errors.join(' | ') : ''}`); process.exitCode = +!good
} finally { await browser.close() }
