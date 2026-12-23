// Taps through the list of layers and into the node editor while pictures go on, and checks that no picture fails, that the page does not stop its drawing and that the head keeps its form.
// Then it taps every row of the list in order, two times, without waiting for the layers, and the quick views between the two rounds.
//   node scripts/ana-editor-taps.mjs app        TIERS=phone: one tier only. ONLY=rows or ONLY=ways: one half only.
// The order matters: the picture by layers is on the screen while the shaders of the head from distance functions are still made. Skill: ana-tree.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
const site = resolve(process.argv[2] ?? 'app'), KIND = { js: 'text/javascript', html: 'text/html', css: 'text/css', wasm: 'application/wasm', json: 'application/json', jpg: 'image/jpeg', svg: 'image/svg+xml' }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0; const check = (name, ok, seen = '') => { console.log((ok ? 'ok  ' : 'FAIL'), name, seen); bad += !ok }
for (const tier of (process.env.TIERS ?? 'phone,desktop').split(',')) for (const [before, tap] of [['Dressed', 'Edit the distance functions of the head'], ['Suit body: distance field', 'Show: Head: distance functions'], ['rows', '']].filter(([k]) => !process.env.ONLY || (k === 'rows') === (process.env.ONLY === 'rows'))) {
console.log('--- ' + tier + ': ' + (tap ? before + ', then ' + tap : 'every row in order'))
const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), wrong = []
page.setDefaultTimeout(240000); page.on('pageerror', (e) => wrong.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) wrong.push(m.text().slice(0, 300)) })
await page.route('**/*', async (route) => {
  const url = new URL(route.request().url()), path = resolve(site, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)))
  if (url.host !== 'taps.test') return route.abort()
  if (!path.startsWith(site) || !existsSync(path)) return route.fulfill({ status: 404, body: '' })
  return route.fulfill({ body: await readFile(path), contentType: KIND[path.split('.').pop()] ?? 'application/octet-stream' })
})
await page.addInitScript(() => { let p; Object.defineProperty(window, 'player', { get: () => p, set(q) { p = q; q.scale = 0.2; q.paused = true; cancelAnimationFrame(q.loop) } }) })
// Slow shaders of the head, as on a slow phone.
await page.addInitScript(() => { const make = GPUDevice.prototype.createRenderPipelineAsync; GPUDevice.prototype.createRenderPipelineAsync = async function (d) { if (/analytic, layers/.test(d.label ?? '')) { window.slow = (window.slow ?? 0) + 1; await new Promise((r) => setTimeout(r, 6000)) } return make.call(this, d) } })
await page.goto(`https://taps.test/index.html?offscreen&renderer=webgpu&tier=${tier}#ana?do=push&view=whole`); await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor)
/** Pictures for some time, without waiting for the layers, as the loop of the page does. */
const frames = (ms) => page.evaluate(async (ms) => { const end = performance.now() + ms; let n = 0; if (!window.failed) { window.failed = []; const old = player.onError; player.onError = (e) => { failed.push(e.message.slice(0, 120)); old?.(e) } } const from = failed.length; while (performance.now() < end && failed.length === from) { player.last = null; player.stillFrame = null; player.frame(performance.now()); n++; while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 10)); await new Promise((r) => setTimeout(r, 30)) } return { n, fail: failed[from] ?? null, stopped: !!player.suspended } }, ms)
const settled = async () => { const f = await frames(300); await page.evaluate(() => player.world.atlas.layersReady()); return f.fail ?? (await frames(300)).fail }
const form = () => page.evaluate(() => player.world.atlas.ana.skinForm), sheet = page.locator('#person-layers')
await settled(); await page.getByRole('button', { name: 'Layers', exact: true }).tap()
if (!tap) {
  const names = () => sheet.locator('button').evaluateAll((all) => all.filter((b) => /^(Show|Take away): /.test(b.getAttribute('aria-label') ?? b.title) && !b.disabled).map((b) => (b.getAttribute('aria-label') ?? b.title).replace(/^(Show|Take away): /, '')))
  let count = 0; const faults = [], look = async (what) => { const f = await frames(700), more = await page.evaluate(() => ({ stopped: !!player.suspended, error: player.world.atlas.stats.layersError ?? null })); count++; if (f.fail || more.stopped || more.error) { faults.push(what + ': ' + (f.fail ?? more.error ?? 'stopped')); await page.evaluate(() => { player.suspended = false }) } }
  for (const round of [1, 2]) {
    const rows = await names(); console.log('     round', round, rows.length, 'rows:', rows.join(', '))
    for (const name of rows) { const b = sheet.getByRole('button', { name: new RegExp('^(Show|Take away): ' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first(); if (!(await b.count()) || (await b.isDisabled())) { console.log('     not there now:', name); continue } await b.tap(); await look(round + ' ' + name) }
    faults.push(...[await settled()].filter(Boolean).map((e) => 'end of round ' + round + ': ' + e))
    for (const k of round === 1 ? ['Bones', 'Organs', 'Muscles', 'Dressed'] : ['Dressed']) { await sheet.getByRole('button', { name: 'Show from: ' + k }).tap(); await look(k) }
  }
  check('every tap gives a picture', count > 20 && !faults.length, count + ' taps ' + faults.join(' | ')); check('dressed at the end', !(await settled())); check('no error on the page', !wrong.length, wrong.join(' | ')); await page.close(); continue
}
for (const k of ['Muscles', before]) { await sheet.getByRole('button', { name: (k.startsWith('Suit') ? 'Show: ' : 'Show from: ') + k }).tap(); check(k, !(await settled())) }
await page.getByRole('button', { name: tap }).tap()
const during = await frames(20000); check('pictures go on while the head changes', !during.fail && !during.stopped && during.n > 1, JSON.stringify(during))
check('the shaders were really slow in this run', (await page.evaluate(() => window.slow)) > 0)
check('the page did not stop itself', !(await page.evaluate(() => player.suspended)))
check('then the head comes from distance functions', !(await settled()) && (await form()) === 'analytic', await form())
if (tap.startsWith('Edit')) check('the editor is open on her', await page.evaluate(() => !!document.querySelector('#node-editor[open]') && player.world.character?.editKey === 'ana'))
await page.evaluate(() => player.world.warmLayers(true)); check('opening the list again keeps the form of the head', !(await settled()) && (await form()) === 'analytic', await form())
check('no error on the page', !wrong.length, wrong.join(' | ')); await page.close()
}
await browser.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exitCode = +!!bad
