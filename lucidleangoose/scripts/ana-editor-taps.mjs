// Taps through the list of layers and into the node editor while pictures go on, and checks that no picture fails, that the page does not stop its drawing and that the head keeps its form.
// Then it taps every row of the list in order, two times, without waiting for the layers, and the quick views between the two rounds.
//   node scripts/ana-editor-taps.mjs app        TIERS=phone: one tier only. ONLY=rows, ONLY=ways, ONLY=toes or ONLY=body: one part only.
// The order matters: the picture by layers is on the screen while the shaders of the head from distance functions are still made. Skill: ana-tree.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
const site = resolve(process.argv[2] ?? 'app'), KIND = { js: 'text/javascript', html: 'text/html', css: 'text/css', wasm: 'application/wasm', json: 'application/json', jpg: 'image/jpeg', svg: 'image/svg+xml' }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0; const check = (name, ok, seen = '') => { console.log((ok ? 'ok  ' : 'FAIL'), name, seen); bad += !ok }
for (const tier of (process.env.TIERS ?? 'phone,desktop').split(',')) for (const [before, tap] of [['Dressed', 'Edit the distance functions of the head'], ['Body: distance field', 'Show: Head: distance functions'], ['rows', ''], ['toes', 'Edit the shapes of the toes'], ['body', 'Edit the shapes of the body: belly, hips, breasts, thighs, arms']].filter(([k]) => !process.env.ONLY || (process.env.ONLY === 'ways' ? !['rows', 'toes', 'body'].includes(k) : k === process.env.ONLY))) {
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
if (before === 'body') {
  // Her body: the editor opens at the whole of her with the outer clothes away; a larger girth and a larger mass change the picture, undo gives the first one back. Numbers only, no picture is kept.
  await page.getByRole('button', { name: tap }).tap(); check('pictures while the editor opens', !(await settled())); await page.waitForFunction(() => document.querySelector('#node-editor[open]') && player.world.character?.editKey === 'ana'); check('layers for the body', !(await settled()))
  check('the outer clothes are away, the underwear is on', await page.evaluate(() => { const l = Object.fromEntries(lucidGoose.compositor.person('ana').map((x) => [x.id, x.clear])); return !l.shirt && !l.trousers && !l.belt && !l.shoes && l.underwear === 1 && !!player.world.atlas.ana.nodes.drawn.skin }))
  check('the view is the whole body', await page.evaluate(() => /view=whole/.test(location.hash)), await page.evaluate(() => location.hash))
  const name = () => page.textContent('.ne-inspector .ne-name'); check('the outline of the trunk is open', /trunk/.test(await name()), await name())
  const picture = async () => { await settled(); return page.evaluate(() => { const c = player.outputCanvas; return Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data) }) }
  const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12; return n / (a.length / 4) }
  check('the tree gives the names of the parts on both sides', (await page.locator('.ne-map-row', { hasText: 'Mirror Breast' }).count()) > 0)
  page.setDefaultTimeout(20000); const undo = page.locator('#node-editor').getByRole('button', { name: 'Undo' })
  for (const [node, port, factor] of [['trunk', 'params.girth3', 1.2], ['breast', 'params.radii', 1.4], ['gluteus maximus', 'params.radii', 1.4]]) {
    if (/gluteus/.test(node)) await page.evaluate(() => { const p = player.camera.position, t = player.controls.target; p.set(2 * t.x - p.x, p.y, 2 * t.z - p.z); player.controls.update() }) // from behind
    if (node === 'trunk') await page.locator('.ne-map-row[aria-current] .ne-map-open').tap() // its row is chosen at the start; the search finds the group with the same name first
    else { if (await page.locator('.ne-map').isHidden()) await page.click('#node-map'); await page.fill('#node-map-search', node); await page.press('#node-map-search', 'Enter') }
    await picture()
    const field = page.locator(`#node-editor .ne-node.ne-selected [data-port="${port}"] input`).first(); await field.scrollIntoViewIfNeeded()
    const was = await picture(), still = differ(was, await picture()), old = +(await field.inputValue()); await field.fill(String(old * factor)); await field.press('Enter')
    const now = differ(was, await picture()); await undo.tap(); const back = differ(was, await picture())
    check(node + ' ' + port + ' x ' + factor + ' changes the picture, undo gives it back', now > still + 0.0005 && back <= still + 0.0005, JSON.stringify({ old, still, now, back }))
  }
  check('no error on the page', !wrong.length, wrong.join(' | ')); await page.close(); continue
}
if (before === 'toes') {
  // Her toes: the editor opens at bare feet, a number from the card changes the bricks, and the way back gives the first ones.
  await page.getByRole('button', { name: tap }).tap(); check('pictures while the editor opens', !(await settled())); await page.waitForFunction(() => document.querySelector('#node-editor[open]') && player.world.character?.editKey === 'ana'); check('layers for the bare feet', !(await settled()))
  check('her feet are bare', await page.evaluate(() => /P\.ana\.shoes/.test(decodeURIComponent(location.hash)) && /view=feet/.test(location.hash) && !!player.world.atlas.ana.nodes.drawn.skin), await page.evaluate(() => location.hash))
  const number = () => page.evaluate(() => player.world.character.getGraph().defs.toes.children[0].child.params.r2), first = await number(), stats = () => page.evaluate(async () => ({ ...(await (await player.world.atlas.ana.toes()).settled()) }))
  await page.fill('#node-map-search', 'big toe'); await page.press('#node-map-search', 'Enter'); await frames(500)
  page.setDefaultTimeout(20000); const field = page.locator('#node-editor .ne-node.ne-selected [data-port="params.r2"] input').first(); await field.scrollIntoViewIfNeeded(); const old = await field.inputValue(); await field.fill(String(first + 1.5)); await field.press('Enter')
  const now = await stats(); check('one number changes one toe', (await number()) === first + 1.5 && now.shown >= 1 && now.bricks > 50, JSON.stringify([old, await number(), now])); check('a picture with the new toe', !(await settled()))
  await field.fill('60'); await field.press('Enter'); check('a wrong number is refused with a message', (await number()) === first + 1.5, await page.evaluate(() => document.querySelector('#node-editor')?.textContent.match(/big toe · r2: 60 is outside[^!]{0,12}/)?.[0] ?? 'no message'))
  const undo = page.locator('#node-editor').getByRole('button', { name: 'Undo' }); await undo.tap(); await stats(); check('undo takes the refused number away', (await number()) === first + 1.5, await field.inputValue()); await undo.tap(); await stats(); check('one more gives the first toe', (await number()) === first, await field.inputValue()); check('a picture at the end', !(await settled()))
  check('no error on the page', !wrong.length, wrong.join(' | ')); await page.close(); continue
}
for (const k of ['Muscles', before]) { await sheet.getByRole('button', { name: (k.startsWith('Body') ? 'Show: ' : 'Show from: ') + k }).tap(); check(k, !(await settled())) }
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
