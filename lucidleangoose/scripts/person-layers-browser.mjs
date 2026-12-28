// Headless check of the layers of a person (src/person-panel.js, src/engine/person-layers.js) at 390 x 780 with touch:
// the list opens, a layer goes away and comes back by touch, an operation is added, the link carries the state, the
// node board draws the same graph, and nothing is wider than the screen. In a world that has no person the layer
// states are put in by this check (say so when you quote it: the list is tested, not the picture).
//   node scripts/person-layers-browser.mjs --dist <built app> [--out <folder>] [--route '#ana?do=push'] [--plain]
// --plain: the world without its start look, as on phones and headsets.
import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d }
const root = resolve(arg('dist', 'app')), out = resolve(arg('out', '.')), route = arg('route', '#lab'), origin = 'https://goose.test'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true })
let failed = 0
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail === '' ? '' : ' ' + JSON.stringify(detail))) }
page.on('pageerror', (e) => check('page error', false, e.message))
page.on('console', (m) => { if (/GPUValidation|WGSL|Invalid/.test(m.text())) check('WebGPU', false, m.text().slice(0, 300)) })
await page.route('**/*', (r) => { const u = new URL(r.request().url()), p = resolve(root, decodeURIComponent(u.pathname.slice(1)) || 'index.html'); return u.origin === origin && p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 0.5; p.paused = true; cancelAnimationFrame(p.loop) } }) })
await page.goto(origin + '/index.html?offscreen&renderer=webgpu' + route)
await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor, null, { timeout: 240000 })
const real = await page.evaluate(() => { const w = player.world; if (w.personLayers) return true; w.personLayers = () => ({ ana: { skin: 'live', hair: 'live', eyes: 'live', underwear: 'live', shirt: 'live', trousers: 'live', shoes: 'part', muscles: 'live', bones: 'live' } }); return false })
console.log(real ? 'The world supplies the layer states.' : 'This world has no person: the check supplies the layer states.')
if (process.argv.includes('--plain')) await page.evaluate(() => Object.defineProperty(player.world.atlas, 'plain', { get: () => true, set() {} }))
const layers = () => page.evaluate(() => Object.fromEntries(lucidGoose.compositor.person('ana').map((l) => [l.id, { clear: l.clear, state: l.state, ops: Object.keys(l.ops) }])))
const sheet = page.locator('#person-layers')
const wide = () => page.evaluate(() => { const s = document.querySelector('#person-layers'); return { page: document.documentElement.scrollWidth, sheet: s.scrollWidth - s.clientWidth, small: [...s.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 40).map((b) => b.getAttribute('aria-label') || b.textContent) } })

const press = (id) => page.locator(id).evaluate((b) => b.click()) // the button can be in the menu of the page
const lit = () => page.locator('#layers').getAttribute('aria-expanded')
await press('#comp-open')
check('the compositor button opens the board, not the list', (await page.locator('#comp-editor').evaluate((d) => d.open)) && !(await sheet.isVisible()))
await press('#comp-open')
await press('#layers')
check('the Layers button opens the list', (await sheet.isVisible()) && (await lit()) === 'true')
await sheet.getByRole('button', { name: /^Scene layers/ }).tap()
check('Scene opens the layers of the scene', (await page.locator('#layerPanel').isVisible()) && (await sheet.evaluate((s) => s.hidden)) && (await lit()) === 'true') // the closed list can stay in sight until the next picture (.leaving)
await press('#layers')
check('the Layers button closes them', !(await page.locator('#layerPanel').isVisible()) && (await lit()) === 'false')
await press('#layers')
check('the list opens again', await sheet.isVisible())
await page.screenshot({ path: resolve(out, 'person-list.png') })
const groups = await sheet.locator('.person-group span').allTextContents()
check('clothes are one group and the body another', groups.filter((g) => g !== 'Carried' && g !== 'SDF').join() === 'Worn,Body', groups)
check('no row and no text for layers without data', !/no data/i.test(await sheet.textContent()))
let w = await wide()
check('nothing is wider than 390', w.page <= 390 && w.sheet <= 0, w)
check('touch targets of 40 pixels or more', w.small.length === 0, w.small)
await sheet.getByRole('button', { name: /^(Take away|Show): Shirt/ }).tap()
let l = await layers()
check('shirt goes away by touch', l.shirt.clear === 0, l.shirt)
check('shirt toggle leaves other garments alone', l.underwear.clear === 1, l.underwear)
for (const clear of [0, 1]) {
  await sheet.getByRole('button', { name: /^(Take away|Show): Underwear/ }).tap()
  l = await layers()
  check('underwear toggles independently', l.underwear.clear === clear && l.skin.clear === 1 && l.shirt.clear === 0, l.underwear)
}
await sheet.getByRole('button', { name: 'Change Skin' }).tap()
await sheet.getByRole('button', { name: /outline/i }).first().tap()
l = await layers()
check('an outline is added to skin', l.skin.ops.includes('outline'), l.skin)
await sheet.getByRole('button', { name: 'Change Skin' }).scrollIntoViewIfNeeded()
await page.screenshot({ path: resolve(out, 'person-skin.png') })
const link = await page.evaluate(() => location.hash)
check('the link carries the layers', /P\.ana\./.test(decodeURIComponent(link)), link)
const bones = sheet.getByRole('button', { name: 'Show from: Bones' })
if (['live', 'part'].includes(l.bones.state)) {
  if (real) check('the bones are not loaded before a person asks', (await page.evaluate(() => { const a = player.world.atlas.ana.layers; return !a.bodyBones && !a.field })))
  await bones.tap()
  l = await layers()
  // A layer with no data draws nothing, and the quick view does not change its number.
  check('quick view Bones leaves the bones', l.bones.clear === 1 && (l.muscles.clear === 0 || l.muscles.state === 'none') && l.skin.clear === 0, { name: (await bones.textContent()).trim(), bones: l.bones.clear, skin: l.skin.clear, muscles: l.muscles })
  if (l.bones.state === 'live') check('all the bones: the clothes are away', ['shirt', 'trousers', 'shoes', 'belt'].every((k) => l[k].clear === 0) && !/of the head/.test(await bones.textContent()))
  if (l.bones.state === 'part') check('only the head has bones: the clothes stay on', ['trousers', 'shoes', 'belt'].every((k) => l[k].clear === 1) && /of the head/.test(await bones.textContent()))
  if (real) {
    // The world takes the layers from the compositor when a picture is drawn, and this check has stopped the loop.
    const draw = () => page.evaluate(async () => { for (let i = 0; i < 4; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); await new Promise((r) => setTimeout(r, 800)); await player.world.atlas.layersReady(); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 100)) } })
    await draw()
    const field = await page.evaluate(() => { const a = player.world.atlas.ana.layers; return { on: a.shows.field, bones: !!a.field?.bones, error: player.world.atlas.stats?.layersError ?? null } })
    check('the bones of the head are loaded and drawn', field.on === 1 && field.bones && !field.error, field)
    if (l.bones.state === 'live') check('the bones of the body are loaded and drawn', await page.evaluate(() => !!player.world.atlas.ana.layers.bodyBones?.painted))
    const note = sheet.getByText('not her own bones')
    await note.scrollIntoViewIfNeeded()
    check('the list says whose bones they are, with the credit', /BodyParts3D/.test(await note.textContent()) && (await note.locator('a').count()) === 2, await note.textContent())
    w = await wide()
    check('nothing is wider than 390 with the note', w.page <= 390 && w.sheet <= 0, w)
    await page.screenshot({ path: resolve(out, 'person-bones.png') })
    const flesh = sheet.getByRole('button', { name: 'Show from: Muscles' })
    if (['live', 'part'].includes(l.muscles.state)) {
      await sheet.getByRole('button', { name: 'As at the start' }).tap()
      await flesh.tap()
      l = await layers()
      check('quick view Muscles leaves muscles, tendons and bones', l.muscles.clear === 1 && l.sinew.clear === 1 && l.bones.clear === 1 && ['skin', 'shirt', 'trousers', 'shoes'].every((k) => l[k].clear === 0), { muscles: l.muscles, skin: l.skin.clear })
      await draw()
      check('the muscles are loaded and drawn', await page.evaluate(() => !!player.world.atlas.ana.layers.bodyMuscles?.renderLayered && !player.world.atlas.stats?.layersError))
      check('the row Muscles is in the list, with whose muscles they are', (await sheet.getByText('not her own muscles').count()) > 0)
      await page.screenshot({ path: resolve(out, 'person-muscles.png') })
    }
    await sheet.getByRole('button', { name: 'As at the start' }).tap()
    await draw()
    check('as at the start: the mesh of the head is back', (await page.evaluate(() => player.world.atlas.ana.layers.shows.field)) === 0)
  }
} else check('a quick view with no data is not offered', !(await bones.isVisible()))
await sheet.getByRole('button', { name: 'Node board' }).tap()
await page.waitForTimeout(300)
await page.screenshot({ path: resolve(out, 'person-board.png') })
check('the node board opens', await page.locator('dialog[open]').count() === 1)
check('the board has the nodes of her layers at once', await page.locator('dialog[open] .ne-node').count() > 12)
await browser.close()
console.log(failed ? failed + ' failed' : 'all passed')
process.exit(failed ? 1 : 0)
