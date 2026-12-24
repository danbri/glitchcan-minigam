// The panel "Design the body" of #ana on a phone and on a wide screen: opens it by touch from the layers, moves controls, presets, undo, compare, link; checks that the picture changes and that the underwear stays on.
//   node scripts/body-design-browser.mjs <app folder> [out folder]    TIERS=phone: one size only. SHOTS="Slim,soft.300": pictures of these body types or designs for the out folder, front, side and back.
// Software WebGPU. Record: docs/people-body/body-design.md.
import { existsSync, mkdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const [folder = 'app', out] = process.argv.slice(2), root = resolve(folder); if (out) mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
let bad = 0; const check = (name, ok, seen = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, seen); bad += !ok }, SHOTS = (process.env.SHOTS ?? '').split(',').filter(Boolean)
async function open(size, hash, scale = 0.35) {
  const errors = [], page = await browser.newPage({ viewport: size, isMobile: size.width < 700, hasTouch: true, serviceWorkers: 'block' }); page.setDefaultTimeout(150000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errors.push(m.text().slice(0, 300)))
  await page.context().route('**/*', (r) => { const p = resolve(root, decodeURIComponent(new URL(r.request().url()).pathname.slice(1)) || 'index.html'); return p.startsWith(root + sep) && existsSync(p) ? r.fulfill({ path: p }) : r.abort() })
  await page.addInitScript((scale) => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } }) }, scale)
  await page.goto('https://design.test/index.html?offscreen&renderer=webgpu' + hash); await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor)
  const draw = () => page.evaluate(async () => { for (let i = 0; i < 2; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); await player.stage.device.queue.onSubmittedWorkDone(); await player.world.atlas.layersReady() } return player.world.atlas.stats.layersError ?? null })
  return { page, errors, draw }
}
const state = (page) => page.evaluate(() => ({ hash: location.hash, value: player.world.bodyDesign?.value, layers: Object.fromEntries(lucidGoose.compositor.person('ana').map((l) => [l.id, l.clear])) }))
async function use(name, size) {
  console.log('--- ' + name); const { page, errors, draw } = await open(size, '#ana?do=push&view=whole'), sheet = page.locator('#person-layers')
  await draw(); await page.getByRole('button', { name: 'Layers', exact: true }).tap().catch(() => page.click('#layers')); await page.evaluate(() => lucidGoose.compositor.setPart('ana', 'belt', 'show', { clear: 0 })); const dress = JSON.stringify((await state(page)).layers), same = async () => JSON.stringify((await state(page)).layers) === dress; await sheet.getByRole('button', { name: /^Design the body/ }).tap(); await sheet.getByText('Body fat', { exact: true }).waitFor()
  check('no fault in the picture', !(await draw())); let s = await state(page); check('outer clothes away, underwear on', !s.layers.shirt && !s.layers.trousers && s.layers.underwear === 1, JSON.stringify(s.layers).slice(0, 160))
  const pixels = async () => { const e = await draw(); if (e) throw Error(e); return page.evaluate(() => { const c = player.outputCanvas; return Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data) }) }, differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12; return n / (a.length / 4) }
  const first = await pixels(), again = differ(first, await pixels()), slide = (label, v) => sheet.locator('label', { hasText: label }).locator('input').first().evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })) }, v)
  await slide('Body fat', 80); const fuller = differ(first, await pixels()); s = await state(page); check('body fat changes the picture and the address', fuller > again + 0.002 && /shape=soft\.80/.test(s.hash), JSON.stringify({ again, fuller }))
  check('the figures follow', /\+/.test(await sheet.locator('.design-fact').first().textContent()), await sheet.locator('.design-facts').textContent())
  await slide('Waist', 40); await sheet.locator('label', { hasText: 'Hips' }).locator('input').last().evaluate((e) => { e.value = 1100; e.dispatchEvent(new Event('change')) }); check('hips on the tape', /110 cm/.test(await sheet.locator('label', { hasText: 'Hips' }).locator('output').last().textContent()), JSON.stringify((await state(page)).value))
  const mine = await pixels(); await sheet.getByRole('button', { name: /^Compare/ }).tap(); check('compare shows the first body', differ(first, await pixels()) <= again + 0.0005); await sheet.getByRole('button', { name: /^Compare/ }).tap(); check('and the design again', differ(mine, await pixels()) <= again + 0.0005)
  for (let i = 0; i < 3; i++) await sheet.getByRole('button', { name: 'Undo' }).tap(); check('undo leads back to the first body', differ(first, await pixels()) <= again + 0.0005 && !/shape=/.test((await state(page)).hash), (await state(page)).hash)
  await sheet.getByRole('button', { name: 'Body type: Athletic' }).tap(); await draw(); const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); check('nothing is wider than the screen', wide <= 0, wide)
  const time = await page.evaluate(() => { const d = player.world.bodyDesign, t = performance.now(); for (let i = 1; i <= 20; i++) d.change('soft', -45 + i, true); return (performance.now() - t) / 20 }); console.log('     one step of a slider: ' + time.toFixed(1) + ' ms without the picture'); await page.evaluate(() => player.world.bodyDesign.change('soft', -45))
  if (out) await page.screenshot({ path: `${out}/panel-${name}.png` })
  await sheet.getByRole('button', { name: 'Back to the layers' }).tap(); check('the clothes are as before the design, the belt still away', await same(), JSON.stringify((await state(page)).layers).slice(0, 0)); check('back to the layers', await sheet.getByRole('button', { name: 'Show from: Dressed' }).isVisible())
  const edit = sheet.getByRole('button', { name: /^Edit .*body|Edit the shapes of the body/ }).first(); if (!(await edit.isVisible())) await sheet.getByRole('button', { name: /^SDF/ }).tap(); await edit.tap(); await page.waitForFunction(() => document.querySelector('#node-editor[open]')); check('the tree of the shapes opens on the designed body', !(await draw())); check('outer clothes away in the tree', !(await state(page)).layers.shirt); await page.locator('#node-editor').getByRole('button', { name: 'Close node editor' }).tap(); await page.waitForFunction(() => !document.querySelector('#node-editor[open]')); await page.waitForTimeout(300); check('the clothes are as before after the tree too', await same()); check('the design is kept', /shape=/.test((await state(page)).hash)); check('no error on the page', !errors.length, errors.join(' | ')); await page.close()
}
async function shots(types) {
  const { page, errors, draw } = await open({ width: 520, height: 900 }, '#ana?do=push&view=whole&panel=design', 1), t0 = Date.now(); await page.getByRole('button', { name: 'Body type: Slim' }).waitFor(); await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important} #person-layers{display:none!important}' }); await draw()
  const at = await page.evaluate(() => { const e = player.world.atlas.ana.eyesAt(), p = player.camera.position, t = [e[0], 0.9, e[2]], k = 3.1 / Math.hypot(p.x - t[0], p.z - t[2]); return { t, v: [(p.x - t[0]) * k, 0.15, (p.z - t[2]) * k] } })
  for (const type of types) {
    await page.evaluate((type) => { const d = player.world.bodyDesign; if (type.includes('.')) d.text(type); else d.replace(d.presets[type] ?? {}) }, type)
    for (const [n, a] of [['front', 0.35], ['side', Math.PI / 2], ['back', Math.PI - 0.3]]) { await page.evaluate(([{ t, v }, a]) => { const c = Math.cos(a), s = Math.sin(a); player.controls.target.set(...t); player.camera.position.set(t[0] + v[0] * c + v[2] * s, t[1] + v[1], t[2] - v[0] * s + v[2] * c); player.camera.lookAt(...t); player.camera.updateMatrixWorld() }, [at, a]); await draw(); await page.screenshot({ path: `${out}/${type}-${n}.png` }) }
    console.log(type, Date.now() - t0, 'ms')
  }
  check('pictures', !errors.length, errors.join(' | ')); await page.close()
}
try {
  if (SHOTS.length) await shots(SHOTS); else await Promise.all([['phone', { width: 390, height: 780 }], ['desktop', { width: 1100, height: 760 }]].filter(([n]) => (process.env.TIERS ?? 'phone,desktop').includes(n)).map((a) => use(...a)))
} catch (e) { check('the script ran to its end', false, e.stack) } finally { await browser.close() }
process.exit(bad ? 1 : 0)
