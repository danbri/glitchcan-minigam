// The task Balance in the built app with each solver: she stands, gets a push of 30 and of 70 N s, falls and stands up.   node scripts/muscle-body-app.mjs dist
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const root = resolve(process.argv[2] ?? 'dist'), browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0
try {
  for (const solver of ['', '&solver=gpu']) {
    const page = await browser.newPage({ viewport: { width: 200, height: 300 } }); page.setDefaultTimeout(100000); page.on('pageerror', (e) => { bad++; console.log('FAIL', e.message) })
    await page.route('**/*', (r) => { const p = resolve(root, decodeURIComponent(new URL(r.request().url()).pathname.slice(1))); return p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
    await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
    await page.goto('https://ana.test/index.html?offscreen&renderer=webgpu#ana?do=push&view=whole' + solver); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden, null, { polling: 250 })
    const rows = await page.evaluate(async () => {
      const ana = player.world.atlas.ana, wait = () => new Promise((r) => setTimeout(r, 25)), run = async (s) => { for (let i = 0; i < s * 30; i++) { ana.advance(1 / 30); await wait() } await new Promise((r) => setTimeout(r, 200)); return [ana.state.says, ana.state.fallen] }, out = {}
      out.stands = await run(1); ana.push(30, [1, 0]); out['push of 30'] = await run(1); ana.state.again(); out['stands again'] = await run(0.5); ana.push(70, [0.8, 0.6]); out['push of 70'] = await run(2.5); return out })
    const ok = !rows.stands[1] && !rows['push of 30'][1] && !rows['stands again'][1]; bad += !ok; console.log(ok ? 'ok  ' : 'FAIL', solver || '(old)', JSON.stringify(rows)); await page.close()
  }
} catch (e) { bad++; console.log('FAIL', e.message.slice(0, 500)) } finally { await browser.close() }
process.exit(bad ? 1 : 0)
