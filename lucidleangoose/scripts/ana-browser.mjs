// The world #ana on the built app at phone size, with WebGPU in software: node scripts/ana-browser.mjs
// SITE_ROOT=<dist>, CHROMIUM=<path>, CAPTURE=<folder for pictures>. The clock is stepped by hand, so the slow software GPU changes nothing.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || 'dist'), origin = 'https://ana.test'
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f))
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(180000)
  const errors = [], sent = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 900)) })
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1)))
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) { errors.push('missing ' + url.href.slice(0, 180)); return route.abort() }
    sent.push(url.pathname)
    return route.fulfill({ path })
  })
  await page.addInitScript((scale) => {
    let current
    Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } })
  }, +(process.env.SCALE || 0.5))
  await page.goto(origin + '/index.html?offscreen&renderer=webgpu#ana?do=push' + (process.env.VIEW ? '&view=' + process.env.VIEW : ''))
  const check = async () => {
    const err = await page.locator('#error').evaluate((el) => (el.hidden ? null : el.textContent))
    assert.ok(!err, err + '\n' + errors.join('\n'))
    assert.deepEqual(errors, [])
  }
  await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  await check()
  await page.evaluate(() => player.stage.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)))
  const draw = async (seconds, name) => {
    await page.evaluate((s) => { for (let t = s; t > 0; t -= 1 / 30) player.world.step(Math.min(t, 1 / 30)); player.last = null; player.stillFrame = null; player.frame(performance.now()) }, seconds)
    await page.waitForFunction(() => !player.stage.busy && !player.stage.pending)
    await check()
    if (name && process.env.CAPTURE) await page.screenshot({ path: resolve(process.env.CAPTURE, name + '.png') })
    return page.evaluate(() => { const { ana, stats } = player.world.atlas, c = player.outputCanvas, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; if (new Set(new Uint32Array(d.buffer)).size < 500) throw Error('Empty picture'); return { ...stats, face: ana.pivot('face'), hands: ana.pivot('hands'), body: ana.pivot('body'), eye: player.camera.position.toArray(), target: player.controls.target.toArray(), feet: ana.state.contacts.reduce((s, x) => s + x[3], 0) } })
  }
  const seen = (s) => page.evaluate((p) => { const v = player.camera.position.clone().set(...p).project(player.camera), r = player.canvas.getBoundingClientRect(); return [r.left + (v.x * 0.5 + 0.5) * r.width, r.top + (0.5 - v.y * 0.5) * r.height] }, s)
  const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]))
  const start = await draw(1.5, 'whole')
  assert.equal(await page.evaluate(() => player.world.renderedBy), 'webgpu')
  assert.match(await page.textContent('#place'), /Standing/)
  assert.ok(Math.abs(start.feet - 726) < 60, 'weight on the feet: ' + start.feet)
  const skin = await page.evaluate(() => player.world.atlas.ana.measure())
  assert.ok(skin.most < 0.05, JSON.stringify(skin))
  // Her face: the button, then the middle of the picture is the middle of the face.
  await page.tap('#ana-face')
  await draw(0); const face = await draw(0.8, 'face')
  assert.ok(far(face.target, face.face) < 0.01 && far(face.eye, face.face) < 1.8)
  if (!process.env.SHORT) { // SHORT=1: only the two pictures
    assert.equal(await page.getAttribute('#ana-face', 'aria-pressed'), 'true')
    await page.tap('#ana-face')
    const whole = await draw(0)
    assert.ok(Math.hypot(whole.target[0] - whole.body[0], whole.target[2] - whole.body[2]) < 0.01)
    // The whole body stands between the bar at the top and the buttons.
    const [topOf, floorOf, bar, buttons] = [(await seen([whole.body[0], 1.8, whole.body[2]]))[1], (await seen([whole.body[0], 0, whole.body[2]]))[1], await page.evaluate(() => document.querySelector('header .tools').getBoundingClientRect().bottom), await page.evaluate(() => document.querySelector('#ana-actions').getBoundingClientRect().top)]
    assert.ok(topOf > bar - 8 && floorOf < buttons + 8, JSON.stringify({ topOf, floorOf, bar, buttons }))
    // Double tap on the head.
    const [x, y] = await seen(whole.face)
    // On a busy machine the second tap can come after the limit of the app (320 ms, nav-rules.js): then tap again.
    await page.evaluate(() => { window.downs = []; addEventListener('pointerdown', (e) => downs.push(e.timeStamp), true) })
    for (let i = 0; i < 6; i++) { await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y); if (await page.evaluate(() => downs.at(-1) - downs.at(-2) < 300)) break; await page.waitForTimeout(500) }
    for (let i = 0; i < 8; i++) { await draw(0); await page.waitForTimeout(150) } // the flight goes by the clock of the page
    const tapped = await draw(0, 'double-tap')
    assert.ok(far(tapped.target, tapped.face) < 0.03, 'double tap: ' + far(tapped.target, tapped.face))
    assert.equal(await page.getAttribute('#ana-face', 'aria-pressed'), 'true')
    await page.tap('#ana-face'); await draw(0)
    await page.tap('#ana-push')
    assert.equal(await page.evaluate(() => player.paused), false)
    await page.evaluate(() => { player.paused = true })
    const hit = await draw(0.35, 'pushed')
    assert.match(hit.says, /Catching|Stepping/)
    const after = await draw(5, 'after')
    assert.ok(!after.fallen && far(after.target, after.body) < 0.05, JSON.stringify(after))
    assert.ok(far(after.body, start.body) > 0.02)
    await page.evaluate(() => { document.querySelector('#ana-limp').click(); player.paused = true }); const down = await draw(3, 'down')
    assert.ok(down.fallen); await page.tap('#ana-again'); await page.evaluate(() => { player.paused = true }); const up = await draw(1); assert.ok(!up.fallen)
  }
  if (!process.env.SHORT || process.env.SHORT === 'dance') {
    // Dance: the band goes to her ears without a loudspeaker; she finds the beat and stays on her feet.
    await page.tap('[data-task=dance]'); await page.waitForFunction(() => player.world.atlas.ana.state.name === 'dance' && document.querySelector('#ana-play'))
    assert.match(await page.evaluate(() => location.hash), /do=dance/)
    if (!process.env.SHORT) assert.match(await page.evaluate(() => { player.world.step(0.03); return player.world.atlas.ana.state.says }), /Waits/)
    const heard = await page.evaluate(() => player.world.atlas.ana.state.feed(14)), dances = await draw(0.1, 'dance')
    console.log('Dance', heard); assert.ok(!heard.fell && heard.sure > 0.35 && Math.abs(heard.speed * 60 - heard.bpm) < 6); assert.match(dances.says, /Dances/)
  }
  if (!process.env.SHORT || process.env.SHORT === 'hands') {
    // Hands: the mesh gets the real hands; a fist closes the fingers; the ball is in the picture.
    await page.tap('[data-task=hands]'); await page.waitForFunction(() => player.world.atlas.ana.state.name === 'hands' && document.querySelector('#ana-pose'))
    const calm = await draw(0.4, 'hands'), real = await page.evaluate(() => player.world.atlas.ana.measure())
    const reach = () => page.evaluate(() => { const f = player.world.atlas.ana.state.fingers[0], p = (m) => m.elements.slice(12, 15); return Math.hypot(...p(f[6]).map((v, i) => v - p(f[0])[i])) }), open = await reach()
    const hold = (value) => page.evaluate(async (v) => { const s = document.querySelector('#ana-pose'); s.value = v; s.onchange(); player.paused = true; for (let i = 0; i < 90; i++) player.world.atlas.ana.advance(1 / 60) }, value)
    await hold('1'); await draw(0, 'fist'); const shut = await reach(); await hold('5'); await draw(0, 'ball')
    console.log('Hands', { skinError_mm: real.most, tipOpen: open, tipFist: shut, things: await page.evaluate(() => player.world.atlas.ana.state.things.length) })
    assert.ok(real.most < 0.05 && shut < 0.75 * open && far(calm.target, calm.hands) < 0.02)
  }
  if (!process.env.SHORT || process.env.SHORT === 'face') {
    // Moods: a smile pulls the corners of the mouth; the rest of the body goes on.
    await page.tap('[data-task=face]'); await page.waitForFunction(() => player.world.atlas.ana.state.name === 'face' && document.querySelector('#ana-expression')); await page.evaluate(() => { player.paused = true })
    const mood = async (v) => { await page.evaluate((v) => { const s = document.querySelector('#ana-expression'); s.value = v; s.onchange(); player.paused = true }, v); return draw(1, 'mood-' + v.toLowerCase().replaceAll(' ', '-')) }
    await mood('Smile'); const pull = await page.evaluate(() => player.world.atlas.ana.face.reflex.drives.zygomaticusMajor)
    await mood('Puzzled'); assert.ok(Math.max(...[pull].flat()) > 0.6, 'smile ' + pull)
  }
  if (!process.env.SHORT || process.env.SHORT === 'bin') {
    // Bin: with her practised network she lifts the core within 12 s.
    await page.tap('[data-task=bin]'); await page.waitForFunction(() => player.world.atlas.ana.state.name === 'bin' && document.querySelector('#ana-next')); await page.evaluate(() => { player.paused = true })
    await draw(0.1, 'bin'); await draw(2, 'reach'); const time = await page.evaluate(() => { const a = player.world.atlas.ana; let t = 2.1; while (t < 12 && !a.state.lifted && !a.state.fallen) { a.advance(1 / 30); t += 1 / 30 } return t }), held = await draw(0.5, 'lifted')
    console.log('Bin', { seconds: time, says: held.says }); assert.ok(!held.fallen && /has it|Holds/.test(held.says), held.says)
  }
  const files = [...new Set(sent)].filter((f) => /\.(bin|wasm|jpg)$/.test(f))
  console.log('Ana', { skinError_mm: skin.most, points: skin.points, triangles: start.triangles, strands: [start.strands, face.strands], files: files.length })
} finally { await browser.close() }
