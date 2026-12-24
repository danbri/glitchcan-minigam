// The tissue volume in the built app: the muscles are shown, she moves and takes a push; the solver runs in shaders, its shape comes back, and no cell turns over. Software WebGPU.
//   node scripts/tissue-app-browser.mjs <app folder> <out folder>    TASK=push
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder, out] = process.argv.slice(2), root = resolve(folder), { TASK = 'push' } = process.env; mkdirSync(out, { recursive: true })
let bad = 0; const say = (ok, name, more = '') => { bad += !ok; console.log(ok ? 'ok  ' : 'FAIL', name, more) }
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  {
    const page = await browser.newPage({ viewport: { width: 200, height: 380 }, serviceWorkers: 'block' }); page.setDefaultTimeout(110000); page.on('pageerror', (e) => say(false, 'error on the page', e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_|Failed to load|powerPreference|willReadFrequently/.test(m.text()) && say(false, 'message of the page', m.text().slice(0, 300)))
    await page.context().route('**/*', (r) => { const p = resolve(root, decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) || 'index.html'); return p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
    await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
    await page.goto('https://soft.test/index.html?offscreen&renderer=webgpu#ana?do=' + TASK + '&view=whole' + '&comp=P.ana.shirt:c0.trousers:c0.belt:c0.shoes:c0.jewellery:c0.underwear:c0.skin:c0.fat:c0~main@person.finish'); await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor)
    await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' })
    await page.evaluate(() => { window.draw = async () => { player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 2)); await player.stage.device.queue.onSubmittedWorkDone(); await player.world.atlas.layersReady() } })
    const r = await page.evaluate(async () => {
      await draw(); const ana = player.world.atlas.ana, rows = [], took = []; for (let i = 0; i < 100 && !ana.layers.bodyMuscles; i++) { await new Promise((r) => setTimeout(r, 200)); await draw() } const run = ana.layers.bodyMuscles?.tissue; if (!run) return { none: Object.keys(ana.layers) }
      const go = async (n) => { for (let i = 0; i < n; i++) { ana.advance(1 / 20); const t = performance.now(); await draw(); took.push(Math.round(performance.now() - t)) } }
      for (let i = 0; i < 20 && !run.stats; i++) await go(1); await go(3); rows.push({ name: 'standing', ...run.stats, ...(await run.check()) }); ana.shove?.(30); await go(8); rows.push({ name: 'after a push', ...run.stats, ...(await run.check()) }); return { rows, took }
    })
    if (r.none) say(false, 'the muscles did not load', r.none.join(' '))
    for (const q of r.rows ?? []) say(!q.error && q.turned === 0 && q.volume > 0.95 && q.volume < 1.05 && q.off < 0.02 && (q.name === 'standing' || q.trust > 0.5), q.name, `volume ${q.volume?.toFixed(3)}, smallest cell ${q.least?.toFixed(3)}, turned ${q.turned}, held nodes off ${(1000 * q.off).toFixed(1)} mm, trust ${q.trust?.toFixed(2)}, read back in ${q.ms?.toFixed(0)} ms ${q.error ?? ''}`)
    console.log('     ms for each picture', r.took?.join(' '))
    await page.screenshot({ path: `${out}/muscles.png` })
    await page.close()
  }
} finally { await browser.close() }
process.exit(bad ? 1 : 0)
