// Run after npm run build with node scripts/spar-browser.mjs.
// Optional SITE_ROOT points at a packaged site and CHROMIUM overrides the executable.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before testing Rivals')
const origin = 'https://lg.test'
const path = '/scene/params/mass/value'
const models = ['sparring', 'sparringSilver']
const light = [3, 0.4, 0, 0]
const heavy = [12, 2, 2, 2]
const matches = {
  red: [heavy, light],
  silver: [light, heavy],
  wild: [
    [9.5, 1.47, 1.18, 1.07],
    [4.2, 0.81, 0.85, 1.14],
  ],
  stock: [
    [6, 1, 1, 1],
    [7.8, 1.08, 1.23, 1.14],
  ],
}

// Step the real world at a fixed interval independently of SwiftShader readback.
// Each call to draw still goes through the normal player, camera and GPU queue.
function instrument() {
  window.submissions = 0
  const recordings = new WeakSet()
  window.recorded = []
  window.decoded = 0
  const decode = AudioContext.prototype.decodeAudioData
  AudioContext.prototype.decodeAudioData = async function (data) {
    const clip = await decode.call(this, data)
    recordings.add(clip)
    window.decoded++
    return clip
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (recordings.has(this.buffer)) window.recorded.push(this.buffer.duration)
    return start.apply(this, args)
  }
  const submit = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function (commands) {
    submit.call(this, commands)
    window.submissions++
  }
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(player) {
      current = player
      const frame = player.frame.bind(player)
      player.frame = () => {}
      window.draw = () => {
        player.stillFrame = player.last = null
        frame(performance.now())
      }
    },
  })
}

function readFrame() {
  const canvas = player.outputCanvas
  const box = canvas.getBoundingClientRect()
  if (!box.width || !box.height || !canvas.checkVisibility({ opacityProperty: true }))
    throw Error('Hidden presentation canvas')
  const sample = document.createElement('canvas')
  sample.width = 96
  sample.height = 128
  const ctx = sample.getContext('2d')
  ctx.drawImage(canvas, 0, 0, 96, 128)
  const pixels = new Uint32Array(ctx.getImageData(0, 0, 96, 128).data.buffer)
  return {
    colors: new Set(pixels).size,
    hash: pixels.reduce((h, p) => Math.imul(h ^ p, 16777619), 2166136261),
  }
}

function bout(stopAtImpact = false) {
  const { world } = player
  const { sim, actors } = world.sparring
  const start = sim.actors.map((a) => a.position.clone())
  const movement = [0, 0]
  const phases = new Set([sim.label])
  let peak = 0
  let impact = null
  if (sim.impact !== null) throw Error('Fresh bout started with stale contact')
  const first = sim.round
  for (let tick = 0; tick < 360; tick++) {
    world.step(1 / 30)
    phases.add(sim.label)
    peak = Math.max(peak, sim.peakContact)
    if (sim.impact && !impact) {
      const { id, time, impulse } = sim.impact
      if (
        peak <= 0 ||
        id == null ||
        !Number.isFinite(time) ||
        time <= 0 ||
        !Number.isFinite(impulse) ||
        impulse <= 0
      )
        throw Error('Invalid impact ' + JSON.stringify(sim.impact))
      impact = { id, time, impulse }
    }
    for (const [i, a] of sim.actors.entries()) {
      const { parent, anatomy, channels } = actors[i]
      if (![...a.position.toArray(), a.yaw, channels.flex, ...channels.tissue].every(Number.isFinite))
        throw Error('Invalid body or SDF pose at tick ' + tick)
      if (
        !parent.position.equals(a.position) ||
        parent.rotation.y !== a.yaw ||
        !anatomy.program.visibleGroups.length
      )
        throw Error('SDF actor detached from its simulated body')
      movement[i] = Math.max(movement[i], start[i].distanceTo(a.position))
    }
    if (impact && (stopAtImpact || sim.round > first)) break
  }
  return { phases: [...phases], peak, impact, movement, rounds: sim.round - first }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-webgpu',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
  ],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 664 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
  })
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    const file = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !file.startsWith(root + sep) || !existsSync(file)) return r.abort()
    return r.fulfill({ path: file })
  })
  await page.addInitScript(instrument)

  async function verify() {
    assert.deepEqual(errors, [])
    assert.ok(await page.isHidden('#error'), await page.textContent('#error'))
    assert.ok(await page.isHidden('#spar-error'), await page.textContent('#spar-error'))
  }
  async function route(query) {
    await page.evaluate((query) => {
      window.ready = false
      location.hash = 'sparring?' + query
    }, query)
    // #sparring is now a redirect to the placed fox fight on Hampstead Heath
    // (docs/multiverse-20261215.md, section 0c); the arena is lent on focus.
    await page.waitForFunction(() => window.ready && player.world?.sparring, null, { timeout: 180000 })
    await verify()
  }
  async function draw() {
    await verify()
    const before = await page.evaluate(() => {
      const count = window.submissions
      window.draw()
      return count
    })
    await page.waitForFunction(() => !player.stage.busy, null, { timeout: 90000 })
    await verify()
    assert.ok(await page.evaluate((n) => window.submissions > n, before), 'No WebGPU submission')
    const frame = await page.evaluate(readFrame)
    assert.ok(frame.colors > 64, 'Empty forest frame')
    return frame.hash
  }
  const request = (method, route, body) =>
    page.evaluate(
      ([method, route, body]) => window.lucidGoose.api.request(method, route, body),
      [method, route, body],
    )
  const mass = page.locator('#spar-mass')
  async function subject(i) {
    const model = await request('GET', '/model')
    assert.equal(model.id, models[i])
    const slot = await request('GET', '/slot', { path })
    const state = await page.evaluate(() => {
      const { actors, sim, selected } = player.world.sparring
      return {
        selected,
        masses: actors.map((fox, index) => [
          fox.getGraph().params.mass.value,
          sim.actors[index].mass,
          player.world.controls.sense(fox.id).signals.mass,
        ]),
      }
    })
    assert.equal(state.selected, i)
    assert.deepEqual(
      state.masses[i],
      Array(3).fill(slot.value),
      'Authored, simulated and reported mass must agree',
    )
    if (await mass.isVisible()) assert.equal(Number(await mass.inputValue()), slot.value)
    return slot
  }

  await page.goto(origin + '/?offscreen&quality=lite#sparring')
  await page.waitForFunction(() => window.ready && player.world?.sparring, null, { timeout: 180000 })
  const initial = await draw()
  assert.ok(await page.isHidden('#loading'))
  assert.ok(await page.isHidden('#spar-panel'))
  assert.deepEqual(
    await page.evaluate(() =>
      player.world.sparring.actors.map((f) => f.coat.root.children[0].splatCount),
    ),
    [1411, 1411],
  )
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const catalog = await request('GET', '/models')
  for (const id of models)
    assert.ok(
      catalog.models.some((m) => m.id === id),
      'Missing ' + id,
    )
  const phase = () => page.evaluate(() => player.world.sparring.sim.label)
  const idle = await phase()
  await page.tap('#spar-cue')
  assert.notEqual(await phase(), idle, 'Cue failed to start a bout')
  const result = await page.evaluate(bout)
  console.log('Rivals', result)
  assert.ok(result.rounds > 0 && result.impact, 'Expected a full bout with at least one impact')
  assert.ok(result.peak > 0 && result.phases.length > 1)
  assert.ok(result.movement.every((m) => m > 0.05))
  assert.notEqual(await draw(), initial, 'The bout left the rendered frame unchanged')

  await page.tap('#spar-edit')
  await page.waitForSelector('#spar-panel')
  const red = await subject(0)
  await page.tap('#spar-silver')
  const silver = await subject(1)
  assert.deepEqual([red.value, silver.value], [6, 7.8])
  await page.tap('#spar-red')
  await mass.tap({ trial: true })
  const box = await mass.boundingBox()
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, up) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        up == null ? [] : [{ id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 - up }],
    })
  await touch('touchStart', 0)
  await touch('touchMove', 16)
  await touch('touchMove', 52)
  const hud = page.locator('[data-scrub-hud] strong')
  await hud.waitFor()
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)))
  const kg = Number(await hud.textContent())
  assert.ok(kg > red.value && kg <= red.max, 'Vertical touch did not increase red mass within bounds')
  await touch('touchEnd')
  await hud.waitFor({ state: 'hidden' })
  assert.equal((await subject(0)).value, kg)
  await page.tap('#spar-silver')
  const selected = await subject(1)
  assert.equal(selected.value, silver.value, 'Red mass edit leaked into Silver')
  const lighter = silver.value - 0.5
  await request('PUT', '/slot', { path, value: lighter, revision: selected.revision })
  assert.equal((await subject(1)).value, lighter)
  await page.tap('#spar-red')
  assert.equal((await subject(0)).value, kg, 'Silver mass edit leaked into Red')
  await page.tap('#spar-silver')
  await page.tap('#spar-code')
  await page.waitForSelector('#live-code')
  await page.selectOption('#live-jump', 'Parameters/mass')
  const token = ' [data-path="' + path + '"]'
  assert.equal(Number(await page.textContent('#live-code' + token)), lighter)
  await page.tap('#live-close')
  await page.tap('#nodes')
  await page.waitForSelector('#node-editor[open]')
  await page.tap('#node-source')
  await page.selectOption('#node-source-jump', 'Parameters/mass')
  const number = page.locator('#node-code' + token)
  assert.equal(Number(await number.textContent()), lighter)
  await number.tap()
  const entry = page.locator('.ne-source-entry input[type=number]')
  const adjusted = lighter - 0.25
  await entry.fill(String(adjusted))
  await entry.press('Enter')
  assert.equal(Number(await number.textContent()), adjusted)
  await page.tap('#node-apply')
  await page.waitForSelector('#node-editor', { state: 'detached' })
  assert.equal((await subject(1)).value, adjusted)

  // Both foxes share the same field template. Opening either through the
  // remote API should restore that fox's own edits and choose the right body.
  for (const [i, expected] of [kg, adjusted].entries()) {
    const { revision } = await request('GET', '/model')
    await request('POST', '/models/open', { id: models[i], revision })
    assert.equal((await subject(i)).value, expected)
  }
  await draw()
  for (const [i, suffix] of ['', 'view=silver&'].entries()) {
    await route(suffix.replace(/&$/, ''))
    await page.tap('#spar-code')
    await page.waitForSelector('#live-code')
    await page.selectOption('#live-jump', 'Parameters/mass')
    assert.equal(Number(await page.textContent('#live-code' + token)), [kg, adjusted][i])
    await verify()
  }
  console.log('Mobile WebGPU bout, touch adjustment, independent models, Live and Nodes passed')

  async function checkMatch(name) {
    const state = await page.evaluate(() => {
      const { actors, selected, sim } = player.world.sparring
      const fields = ['mass', 'strength', 'fat', 'furLength']
      return {
        selected,
        authored: actors.map((fox) => {
          const { params } = fox.getGraph()
          return fields.map((key) => params[key].value)
        }),
        uniforms: actors.map((fox) => fields.map((key) => fox.anatomy.lucidState.params[key])),
        panel: fields.map((key) => document.querySelector('#spar-' + key).valueAsNumber),
        bodies: sim.actors.map((a) => [a.mass, a.strength]),
        time: sim.actors.map((a) => a.time),
        round: sim.round,
        impact: sim.impact,
        peak: sim.peakContact,
      }
    })
    const expected = matches[name]
    assert.deepEqual(state.authored, expected, name + ' document parameters')
    assert.deepEqual(state.uniforms, expected, name + ' field parameters')
    assert.deepEqual(
      state.bodies,
      expected.map(([m, s]) => [m, s]),
      name + ' simulated mass and strength',
    )
    assert.deepEqual(state.panel, expected[state.selected], name + ' inspector values')
    assert.equal(await page.inputValue('#spar-match'), name)
    assert.deepEqual(state.time, [0, 0])
    assert.equal(state.round, 0)
    assert.equal(state.peak, 0)
    assert.equal(state.impact, null)
    await subject(state.selected)
    await verify()
  }

  // Deep links must override earlier local edits to either fox. Switch
  // through the same three presets in the running world after an impact.
  for (const name of Object.keys(matches)) {
    await route('match=' + name)
    await checkMatch(name)
  }
  await draw()
  assert.ok(await page.isHidden('#spar-sound'))
  const sound = page.locator('#scene-sound')
  assert.equal(await sound.getAttribute('aria-pressed'), 'false')
  await sound.tap()
  await page.waitForSelector('#scene-sound[aria-pressed="true"]')
  const collision = await page.evaluate(bout, true)
  assert.ok(collision.impact, 'Expected an impact with sound enabled')
  await draw()
  await sound.tap()
  await page.waitForSelector('#scene-sound[aria-pressed="false"]')
  await page.tap('#spar-edit')
  for (const name of Object.keys(matches)) {
    await page.selectOption('#spar-match', name)
    await checkMatch(name)
    await page.evaluate(() => player.world.step(1 / 30))
  }
  console.log('Match links, body presets, simulation resets and sound toggling passed')

  await route('match=wild')
  await checkMatch('wild')
  await draw()
  const decodedBefore = await page.evaluate(() => window.decoded)
  await sound.tap()
  await page.waitForSelector('#scene-sound[aria-pressed="true"]')
  await page.waitForFunction((n) => window.decoded >= n + 4, decodedBefore)
  await page.tap('#spar-grab')
  async function advance(n) {
    return page.evaluate((n) => {
      const { world } = player
      for (let i = 0; i < n; i++) world.step(1 / 30)
      const { sim } = world.sparring
      return {
        phase: sim.label,
        caught: sim.actors[1].caught,
        grip: sim.actors[0].grip,
        moving: sim.release?.flung,
        fallen: sim.actors[1].tumble,
        debris: world.scene.getObjectByName('Glade · moss and soil').count,
        loose: world.scene.getObjectByName('Glade · loose fur').visible,
      }
    }, n)
  }
  const bite = await advance(24)
  assert.ok(bite.grip > 0.99 && bite.caught === bite.grip && bite.loose)
  const pinFrame = await draw()
  const thrown = await advance(30)
  assert.equal(thrown.phase, 'Thrown')
  assert.ok(thrown.moving && thrown.fallen > 0.8 && thrown.loose)
  assert.notEqual(pinFrame, await draw())
  const skid = await advance(8)
  assert.equal(skid.phase, 'Slide')
  assert.ok(skid.debris > 0)
  await draw()
  const played = await page.evaluate(() => window.recorded)
  assert.ok(
    played.some((t) => t < 0.55) && played.some((t) => t > 1.4),
    'Expected decoded short and long calls',
  )
  await route('match=silver&view=red')
  await page.tap('#spar-grab')
  assert.equal((await advance(30)).phase, 'Break free')
  await route('match=wild')
  await page.tap('#spar-grab')
  assert.equal((await advance(54)).phase, 'Thrown')
  await verify()
  console.log(
    'Grapple button, release, slide, debris, field recording playback and reversal links passed',
  )
} finally {
  await browser.close()
}
