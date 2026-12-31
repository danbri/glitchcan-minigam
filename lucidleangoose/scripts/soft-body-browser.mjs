// The swing of the soft body in the page: does the skin, and do the clothes, move behind the bones? Software WebGPU, the time goes in steps of 1/60 s.
//   node scripts/soft-body-browser.mjs <app folder> [out folder]    TASK=dance|push  SHAPE=soft.200 (a design)  LAYERS=dressed|underwear|muscles  N=pictures  SHOT=1: a picture with and one without the swing at the final step.
// Record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder = 'app', out] = process.argv.slice(2), root = resolve(folder), { TASK = 'push', SHAPE = '', LAYERS = 'dressed', N = 90, PUSH = 50, SHOT } = process.env; if (out) mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0; const check = (name, ok, seen = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, seen); bad += !ok }
try {
  const errors = [], page = await browser.newPage({ viewport: { width: 460, height: 760 }, serviceWorkers: 'block' }); page.setDefaultTimeout(420000); page.on('pageerror', (e) => { errors.push(e.message); console.error(e.message) }); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/ERR_|Failed to load|powerPreference|willReadFrequently/.test(m.text()) && errors.push(m.text().slice(0, 300)))
  await page.context().route('**/*', (r) => { const p = resolve(root, decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) || 'index.html'); return p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
  await page.addInitScript((scale) => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } }) }, SHOT ? 1 : 0.3)
  await page.goto('https://soft.test/index.html?offscreen&renderer=webgpu#ana?do=' + TASK + '&view=whole' + (LAYERS === 'underwear' || SHAPE ? '&panel=design' + (SHAPE ? '&shape=' + SHAPE : '') : '')); await page.waitForFunction(() => window.ready && window.player?.world.atlas?.ana || document.querySelector('#error')?.hidden === false)
  await page.evaluate(() => { window.draw = async () => { player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 2)); await player.stage.device.queue.onSubmittedWorkDone(); await player.world.atlas.layersReady(); return player.world.atlas.stats.layersError ?? null }
    window.pixels = () => { const c = player.outputCanvas; return c.getContext('2d').getImageData(0, 0, c.width, c.height).data } })
  // Toggle only the measured surface offset, leaving the pose and solver state intact.
  await page.evaluate(() => { window.force = async (d) => { const g = player.world.atlas.ana.layers.soft.gpu; player.stage.device.queue.writeBuffer(g.way, 0, d); g.again(); await draw() }; window.withoutSwing = (d) => { const o = d.slice(); for (let i = 0; i < o.length; i += 4) { o[i] = o[i + 2] = 0; o[i + 1] = 0 } return o } })
  check('no fault in the picture', !(await page.evaluate(() => draw()))); check('the soft body loads', await page.evaluate(async () => !!(await player.world.atlas.ana.layers.softly)))
  if (SHAPE && LAYERS === 'dressed') await page.getByRole('button', { name: 'Close', exact: true }).first().click().catch(() => {})
  // Muscles: the same thread also gives the shape of the volume.
  if (LAYERS === 'muscles') check('the muscles are drawn', !(await page.evaluate(async () => { for (const id of ['shirt', 'trousers', 'shoes', 'belt', 'underwear', 'skin', 'fat']) lucidGoose.compositor.setPart('ana', id, 'show', { clear: 0 }); const e = await draw(); return e ?? (player.world.atlas.ana.layers.bodyMuscles ? null : 'no muscles') })))
  const r = await page.evaluate(async ({ N, TASK, PUSH }) => {
    const ana = player.world.atlas.ana, soft = ana.layers.soft, most = [], rms = []
    const start = ana.state.physicsTick
    for (let i = 0; i < N; i++) {
      if (TASK === 'push' && i === 12) ana.push(+PUSH, [1, 0.3])
      await ana.state.advance(1 / 60)
      ana.advance(0)
      if (!ana.state.gpu || ana.state.physicsTick !== start + 4 * (i+1)) throw Error('Incomplete mechanics step')
      ana.pose({ eye: [2.5, 1.1, 0.6], rt: [0, 0, -1], up: [0, 1, 0], fw: [-1, 0, 0], f: 0.3 }, 100, 160)
      const w = await soft.gpu.read(); let m = 0; for (let j = 0; j < soft.count; j++) m = Math.max(m, Math.hypot(w[4 * j], w[4 * j + 1], w[4 * j + 2]) || (w[4 * j] === 0 ? 0 : NaN)); most.push(+(1000 * m).toFixed(1))
      let total = 0
      for (let j = 0; j < soft.count; j++) for (let k = 0; k < 3; k++) total += w[4*j+k] ** 2
      rms.push(1000 * Math.sqrt(total/soft.count))
    }
    return { most, rms, ticks: ana.state.physicsTick - start }
  }, { N: +N, TASK, PUSH })
  console.log('     largest swing of a point of the skin in each picture, mm:', r.most.join(' ')); check('the skin swings', Math.max(...r.most) > 2 && Math.max(...r.most) < 80, Math.max(...r.most) + ' mm')
  if (out && SHOT) { await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important} #person-layers{display:none!important}' }); await page.evaluate(() => draw()); await page.screenshot({ path: `${out}/${TASK}-${LAYERS}${SHAPE}-now.png` }); await page.evaluate(async () => { const d = await player.world.atlas.ana.layers.soft.gpu.read(); window.kept = d; await force(withoutSwing(d)) }); await page.screenshot({ path: `${out}/${TASK}-${LAYERS}${SHAPE}-none.png` }); await page.evaluate(() => force(kept)) }
  console.log('physics ticks', r.ticks, 'peak surface RMS mm', Math.max(...r.rms).toFixed(2))
  if (!process.env.PHYSICAL_ONLY) {
    const d = await page.evaluate(async () => {
      const ana = player.world.atlas.ana, tick = ana.state.physicsTick
      const actual = await ana.layers.soft.gpu.read()
      await force(withoutSwing(actual))
      const a = pixels().slice()
      await draw()
      const again = pixels().slice()
      await force(actual)
      if (ana.state.physicsTick !== tick) throw Error('Pose changed during render comparison')
      function changed(b) {
        let count = 0
        for (let i = 0; i < a.length; i += 4) {
          if (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2]) > 12) count++
        }
        return count
      }
      return { still: changed(again), moved: changed(pixels()), pixels: a.length / 4 }
    })
    if (LAYERS !== 'muscles') check('computed displacement reaches the picture', d.moved > d.still, JSON.stringify(d))
  }
  check('no messages', !errors.length, errors.join(' | '))
} catch (e) { check('the script ran to its end', false, e.stack) } finally { await browser.close() }
process.exit(bad ? 1 : 0)
