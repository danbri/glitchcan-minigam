// Ana in the shared editors on the built app, WebGPU in software: SITE_ROOT=<dist> CAPTURE=<folder> WIDTH=390 node scripts/ana-tree-browser.mjs
// Checks: the address opens the editor, a number changes the live picture without a new pipeline, undo and redo, a refused number, marks, a tap on the head, close.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || 'dist'), origin = 'https://ana.test', width = +(process.env.WIDTH || 390)
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f))
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width, height: width < 600 ? 780 : 800 }, isMobile: width < 600, hasTouch: true }), errors = []
  page.setDefaultTimeout(240000)
  page.on('pageerror', (e) => errors.push(e.stack || e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 900)) })
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) { errors.push('missing ' + url.href.slice(0, 180)); return route.abort() } return route.fulfill({ path }) })
  await page.addInitScript((scale) => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } }) }, +(process.env.SCALE || 0.8))
  const check = () => assert.deepEqual(errors, [])
  /** One picture without time; returns its colours as numbers. */
  const draw = async (name) => {
    await page.evaluate(async () => { player.last = null; player.stillFrame = null; player.frame(performance.now()); await player.world.atlas.layersReady() })
    for (let i = 0; i < 2; i++) { await page.waitForFunction(() => !player.stage.busy && !player.stage.pending); await page.evaluate(() => { player.last = null; player.stillFrame = null; player.frame(performance.now()) }) }
    await page.waitForFunction(() => !player.stage.busy && !player.stage.pending); check()
    if (name && process.env.CAPTURE) await page.screenshot({ path: resolve(process.env.CAPTURE, name + '.png') })
    return page.evaluate(() => { const c = player.outputCanvas; return Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data) })
  }
  const change = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++; return n / (a.length / 4) }
  await page.goto(origin + '/index.html?offscreen&renderer=webgpu#ana?do=push&view=face&nodes=map')
  await page.waitForFunction(() => document.querySelector('#node-editor[open]') || !document.querySelector('#error').hidden)
  assert.ok(await page.locator('#error').evaluate((e) => e.hidden), await page.textContent('#error') + errors.join('\n'))
  await page.evaluate(() => { player.stage.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)); const d = player.stage.device, was = d.createRenderPipelineAsync; window.pipes = 0; d.createRenderPipelineAsync = function (...a) { window.pipes++; return was.apply(this, a) } })
  if (await page.locator('#node-preview').isHidden()) await page.click('#node-preview-toggle')
  await draw(); const first = await draw('map')
  assert.ok(await page.evaluate(() => player.canvas.closest('#node-preview') && player.world.atlas.ana.skinForm === 'analytic'))
  // A tap on the nose chooses a shape of the nose.
  const spot = await page.evaluate(() => { const at = player.world.atlas.ana.pivot('face'), v = player.camera.position.clone().set(...at).project(player.camera), r = player.canvas.getBoundingClientRect(); return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (0.5 - v.y * 0.5) * r.height] })
  await page.touchscreen.tap(...spot); const chosen = await page.textContent('.ne-inspector .ne-name'); console.log('tap at the middle of the face:', chosen)
  const marked = await draw('tap'); console.log('marked share', change(first, marked)); assert.ok(change(first, marked) > 0.001)
  // The search of the map opens the tip of the nose in the graph; a number of it changes the picture.
  const graph = async (name) => { if (await page.locator('.ne-map').isHidden()) await page.click('#node-map'); await page.fill('#node-map-search', name); await page.press('#node-map-search', 'Enter') }
  await graph('nose tip'); const nose = await draw('node'), field = page.locator('.ne-node.ne-selected [data-port="params.radii"] input').first(); const pipes = await page.evaluate(() => window.pipes)
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.ne-node.ne-selected .ne-values input[type=number]')].filter((i) => i.scrollWidth > i.clientWidth + 1 || i.getBoundingClientRect().right > i.closest('.ne-node').getBoundingClientRect().right).map((i) => i.getAttribute('aria-label') + ' ' + i.value)), [], 'a number is cut')
  const set = async (v) => { await field.fill(String(v)); await field.press('Enter') }
  await set(24); const big = await draw('edited'); console.log('changed share', change(nose, big)); assert.ok(change(nose, big) > 0.001)
  await set(-5); assert.match(await page.textContent('.ne-report'), /outside/); const refused = await draw('refused'); assert.ok(change(big, refused) < 0.0005, 'a refused number: ' + change(big, refused))
  while (await page.locator('#node-undo').isEnabled()) await page.click('#node-undo')
  const undone = await draw(); console.log('after undo', change(nose, undone)); assert.ok(change(nose, undone) < 0.0005)
  await page.click('#node-redo'); const again = await draw(); console.log('after redo', change(big, again)); assert.ok(change(big, again) < 0.0005)
  assert.equal(await page.evaluate(() => window.pipes), pipes, 'no new pipeline')
  // Apply keeps the number; the live panel then shows and changes the same document.
  await page.click('#node-apply'); await page.waitForFunction(() => !document.querySelector('#node-editor'))
  assert.ok(await page.evaluate(() => player.canvas.parentNode.id !== 'node-preview' && !player.suspended)); console.log('address', await page.evaluate(() => location.hash))
  await draw('applied')
  const api = (m, r, b) => page.evaluate(([m, r, b]) => window.lucidGoose.api.request(m, r, b), [m, r, b])
  const { slots: [slot], revision } = await api('GET', '/slots', { search: 'nose/children/item[2]/params/radii/item[1]' }); assert.equal(slot.value, 24)
  await api('PUT', '/slot', { path: slot.path, value: 14, revision }); const live = await draw('live'); await assert.rejects(api('PUT', '/slot', { path: slot.path, value: 5000, revision: revision + 1 }), /outside/)
  assert.ok(change(live, await draw()) < 0.0005); await api('POST', '/undo', { revision: revision + 1 })
  await page.evaluate(() => { document.querySelector('#live-edit').click() }); await page.waitForSelector('#live-panel:not([hidden])'); await draw('panel'); await page.evaluate(() => { document.querySelector('#live-panel').hidden = true })
  // The Anatomy panel: lines over the picture, a muscle with its force, pause.
  await page.evaluate(() => { window.lucidGoose.anatomy.open(null, { look: true }) }); await page.evaluate(() => { for (let i = 0; i < 20; i++) player.world.atlas.ana.advance(1 / 30) }); await draw()
  const told = await page.evaluate(() => window.lucidGoose.anatomy.tools.call('get_anatomy', {})); assert.equal(told.muscles.length, 62); assert.ok(told.muscles.some((m) => m.force_n > 20 || m.force > 20))
  await page.evaluate(() => { window.lucidGoose.anatomy.select('muscle' + 2 * 20) }); await page.waitForTimeout(400); await draw('anatomy'); console.log(await page.textContent('.anat-readout'))
  // The button in the list of layers opens the same editor.
  await page.evaluate(() => window.lucidGoose.anatomy.close()); await page.evaluate(() => [...document.querySelectorAll('#ana-actions button')].find((b) => b.textContent.trim() === 'Layers').click())
  await page.waitForSelector('#person-layers:not([hidden])'); const edit = page.locator('#person-layers button[aria-label="Edit the distance functions of the head"]'); if (!(await edit.isVisible())) await page.locator('#person-layers button', { hasText: 'SDF' }).first().click()
  await edit.scrollIntoViewIfNeeded(); await draw('list'); await edit.click(); await page.waitForSelector('#node-editor[open]'); await draw('button')
  check(); console.log('ok')
} catch (e) { console.error(e); process.exitCode = 1 } finally { await browser.close() }
