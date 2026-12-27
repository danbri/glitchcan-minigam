// Pictures of the dressed Ana from four sides, for one or more bodies: do the clothes follow the body, does skin come through? Software WebGPU.
//   node scripts/start-body-sheet.mjs <app folder> <out folder> [design|start ...]    WEAR=orchard  TASK=dance  SECONDS=0
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder, out, ...asked] = process.argv.slice(2), root = resolve(folder), { WEAR = '', TASK = 'push', SECONDS = '0' } = process.env; mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  for (const shape of asked.length ? asked : ['start']) {
    const page = await browser.newPage({ viewport: { width: 420, height: 800 }, serviceWorkers: 'block' }); page.setDefaultTimeout(110000); page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_|Failed to load|powerPreference|willReadFrequently/.test(m.text()) && console.log(m.text().slice(0, 300)))
    await page.context().route('**/*', (r) => { const p = resolve(root, decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) || 'index.html'); return p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
    await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
    await page.goto('https://soft.test/index.html?offscreen&renderer=webgpu#ana?do=' + TASK + '&view=whole' + (WEAR ? '&wear=' + WEAR : '') + (shape === 'start' ? '' : '&shape=' + shape)); await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor)
    await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' })
    await page.evaluate(() => { window.draw = async () => { player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 2)); await player.stage.device.queue.onSubmittedWorkDone(); await player.world.atlas.layersReady() } })
    await page.evaluate(async (s) => { await draw(); const ana = player.world.atlas.ana; await ana.layers.softly; const run = async (n) => { for (let i = 0; i < n; i++) { ana.advance(1 / 60); await draw() } }; await run(3); await new Promise((r) => setTimeout(r, 1500)); await run(3); for (let i = 0; i < 60 * s; i++) ana.advance(1 / 60); await run(2) }, +SECONDS)
    for (let k = 0; k < 4; k++) {
      await page.evaluate(async (k) => { const w = player.world, c = player.camera ?? w.camera, t = w.atlas.ana.pivot('body'), v = Array.isArray(t) ? t : [t.x, t.y, t.z]; window.eye ??= [c.position.x - v[0], c.position.y - v[1], c.position.z - v[2]]; const a = (k * Math.PI) / 2, [x, y, z] = eye; c.position.set(v[0] + x * Math.cos(a) + z * Math.sin(a), v[1] + y, v[2] - x * Math.sin(a) + z * Math.cos(a)); c.lookAt(...v); c.updateMatrixWorld(); await draw() }, k)
      await page.screenshot({ path: `${out}/${WEAR || 'plain'}-${shape.slice(0, 12)}-${k}.png` })
    }
    await page.close(); console.log(shape, 'done')
  }
} finally { await browser.close() }
