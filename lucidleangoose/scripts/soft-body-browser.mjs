// The swing of the soft body in the page: does the skin, and do the clothes, move behind the bones? Software WebGPU, the time goes in steps of 1/60 s.
//   node scripts/soft-body-browser.mjs <app folder> [out folder]    TASK=dance|push  SHAPE=soft.200 (a design)  LAYERS=dressed|underwear|muscles  N=pictures  SHOT=1: a picture with and one without the swing at the moment of the largest one.
// Record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder = 'app', out] = process.argv.slice(2), root = resolve(folder), { TASK = 'push', SHAPE = '', LAYERS = 'dressed', N = 90, PUSH = 50, SHOT } = process.env; if (out) mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0; const check = (name, ok, seen = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, seen); bad += !ok }
try {
  const errors = [], page = await browser.newPage({ viewport: { width: 460, height: 760 }, serviceWorkers: 'block' }); page.setDefaultTimeout(110000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_|Failed to load|powerPreference|willReadFrequently/.test(m.text()) && errors.push(m.text().slice(0, 300)))
  await page.context().route('**/*', (r) => { const p = resolve(root, decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) || 'index.html'); return p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
  await page.addInitScript((scale) => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } }) }, SHOT ? 1 : 0.3)
  await page.goto('https://soft.test/index.html?offscreen&renderer=webgpu#ana?do=' + TASK + '&view=whole' + (LAYERS === 'underwear' || SHAPE ? '&panel=design' + (SHAPE ? '&shape=' + SHAPE : '') : '')); await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor)
  await page.evaluate(() => { window.draw = async () => { player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 2)); await player.stage.device.queue.onSubmittedWorkDone(); await player.world.atlas.layersReady(); return player.world.atlas.stats.layersError ?? null }
    window.pixels = () => { const c = player.outputCanvas; return c.getContext('2d').getImageData(0, 0, c.width, c.height).data } })
  check('no fault in the picture', !(await page.evaluate(() => draw()))); check('the soft body loads', await page.evaluate(async () => !!(await player.world.atlas.ana.layers.softly)))
  if (SHAPE && LAYERS === 'dressed') await page.getByRole('button', { name: 'Close', exact: true }).first().click().catch(() => {})
  // Muscles: the same thread also gives the shape of the volume.
  if (LAYERS === 'muscles') check('the muscles are drawn', !(await page.evaluate(async () => { for (const id of ['shirt', 'trousers', 'shoes', 'belt', 'underwear', 'skin', 'fat']) lucidGoose.compositor.setPart('ana', id, 'show', { clear: 0 }); const e = await draw(); return e ?? (player.world.atlas.ana.layers.bodyMuscles ? null : 'no muscles') })))
  const r = await page.evaluate(async ({ N, TASK, PUSH }) => {
    const ana = player.world.atlas.ana, soft = ana.layers.soft, most = [], times = []; let top = 0, keep = null
    for (let i = 0; i < N; i++) {
      if (TASK === 'push' && i === 12) ana.push(+PUSH, [1, 0.3]); ana.advance(1 / 60); const before = soft.stats?.count; ana.pose({ eye: [2.5, 1.1, 0.6], rt: [0, 0, -1], up: [0, 1, 0], fw: [-1, 0, 0], f: 0.3 }, 100, 160)
      for (let k = 0; k < 200; k++) { await new Promise((r) => setTimeout(r, 1)); if (soft.stats && !soft.busy) break }
      let m = 0; for (let j = 0; j < soft.count; j++) m = Math.max(m, Math.hypot(soft.ways[4 * j], soft.ways[4 * j + 1], soft.ways[4 * j + 2])); most.push(+(1000 * m).toFixed(1)); times.push(soft.stats.ms); if (m > top) { top = m; keep = soft.ways.slice() }
    }
    const sorted = times.slice().sort((a, b) => a - b); return { most, ms: sorted[sorted.length >> 1], error: soft.stats.error ?? null }
  }, { N: +N, TASK, PUSH })
  console.log('     largest swing of a point of the skin in each picture, mm:', r.most.join(' ')); check('the skin swings', Math.max(...r.most) > 2 && Math.max(...r.most) < 80, Math.max(...r.most) + ' mm; one step ' + r.ms.toFixed(1) + ' ms on its thread'); check('no fault in the thread', !r.error, r.error ?? '')
  if (out && SHOT) { await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important} #person-layers{display:none!important}' }); await page.evaluate(() => draw()); await page.screenshot({ path: `${out}/${TASK}-${LAYERS}${SHAPE}-now.png` }); await page.evaluate(async () => { const soft = player.world.atlas.ana.layers.soft, to = soft.ways.slice(); soft.ways.fill(0); player.world.atlas.ana.sway(); await draw(); soft.ways.set(to) }); await page.screenshot({ path: `${out}/${TASK}-${LAYERS}${SHAPE}-none.png` }); await page.evaluate(() => player.world.atlas.ana.sway()) }
  // The same pose with and without the swing: the picture must differ, so the swing reaches the skin or the cloth.
  const d = await page.evaluate(async () => { const soft = player.world.atlas.ana.layers.soft, w = soft.ways, to = w.slice(); for (let i = 0; i < w.length; i++) w[i] = 0; player.world.atlas.ana.sway(); await draw(); const a = pixels().slice(); await draw(); const again = pixels().slice(); for (let i = 0; i < w.length; i += 4) { w[i + 1] = -0.02 } player.world.atlas.ana.sway(); await draw(); const b = pixels(), n = (p, q) => { let s = 0; for (let i = 0; i < p.length; i += 4) s += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 12; return s / (p.length / 4) }; w.set(to); player.world.atlas.ana.sway(); return { still: n(a, again), moved: n(a, b), wear: JSON.stringify(player.world.atlas.ana.wearing), drawn: player.world.atlas.ana.nodes.drawn } })
  if (out && SHOT) { await page.evaluate(async () => { const soft = player.world.atlas.ana.layers.soft, to = soft.ways.slice(); for (let i = 0; i < to.length; i += 4) soft.ways[i + 1] = -0.02; player.world.atlas.ana.sway(); await draw(); soft.ways.set(to) }); await page.screenshot({ path: `${out}/${TASK}-${LAYERS}${SHAPE}-forced.png` }) }
  if (LAYERS !== 'muscles') check('a swing changes the picture', d.moved > d.still + 0.005, JSON.stringify(d)); check('no messages', !errors.length, errors.join(' | '))
} catch (e) { check('the script ran to its end', false, e.stack) } finally { await browser.close() }
process.exit(bad ? 1 : 0)
