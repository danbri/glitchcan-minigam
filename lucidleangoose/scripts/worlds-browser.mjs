// Run after building dist, for example `node scripts/worlds-browser.mjs frontier splats`.
// Playwright intercepts requests locally. Keep one player and GPU device alive
// across changes of world to exercise cleanup and invalidate stale frames.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { CRUMBLE_SIZE } from '../src/worlds/crumble-c-body.js'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before running the world tests')
// LITE=1 exercises the phone profile and mode transitions at runtime.
const lite = process.env.LITE === '1'
// SMOKE=1 checks routes, scene controls and one real draw per world.
// Leave unset to exercise the full camera, action and editing sequences.
const smoke = process.env.SMOKE === '1'
// For #patrol, point these at the local checkouts that mirror the two Pages sites.
const moglob = resolve(process.env.MOGLOB_DIR || '/workspace/moglob')
const londat = resolve(process.env.LONDAT_DIR || '/workspace/londat')
const titles = {
  titan: 'Kraken Mare',
  london: 'Docklands',
  patrol: 'Squibb and Crumble on patrol',
  crumble: 'Crumble',
  fox: 'Red fox',
  gull: 'Herring gull',
  rig: 'Pip',
  dragon: 'Squibb',
  donkey: 'Bramble',
  loris: 'Slow loris',
  drift: 'Drift Harbour',
  rookstorm: 'Rookstorm',
  frontier: 'Saffron Reach',
  splats: 'Sunbird',
  'physics.chunky-walk': 'Chunky Walk',
}
const selection = process.argv.slice(2).map((s) => s.replace(/^#/, ''))
const routes = selection.length ? selection : Object.keys(titles)
for (const slug of routes) assert.ok(Object.hasOwn(titles, slug), 'Unknown scene ' + slug)

// Install before app startup. Software Vulkan supports WebGPU without a
// presentable swap chain. The '?offscreen' helper copies finished GPU pixels
// onto a 2D canvas, so the presentation context alone cannot verify WebGPU.
function instrument(shots) {
  const probe = (window.probe = { submissions: 0, errors: [], webgl: [], advance: false })
  for (const type of [HTMLCanvasElement, globalThis.OffscreenCanvas]) {
    if (!type) continue
    const context = type.prototype.getContext
    type.prototype.getContext = function (id, ...options) {
      if (/^(experimental-)?webgl2?$/i.test(id)) {
        probe.webgl.push(id)
        return null
      }
      return context.call(this, id, ...options)
    }
  }
  if (!navigator.gpu) throw Error('Missing WebGPU in Chromium')
  const submit = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function (commands) {
    submit.call(this, commands)
    probe.submissions++
  }
  const acquire = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (...args) {
    const device = await acquire.apply(this, args)
    device.addEventListener('uncapturederror', (e) => probe.errors.push(e.error.message))
    return device
  }
  // Release one normal player frame at a time. This keeps slow software GPU
  // readback deterministic and lets us test paused edits without a timing race.
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(p) {
      current = p
      const low = new URL(location.href).searchParams.get('quality') === 'lite'
      p.paused = !low
      if (!low) p.scale = shots ? 0.5 : 0.2
      const frame = p.frame.bind(p)
      p.frame = (t) => {
        if (!probe.advance) return
        probe.advance = false
        frame(t)
      }
    },
  })
}

function readFrame() {
  const canvas = player.outputCanvas
  const bounds = canvas.getBoundingClientRect()
  const style = getComputedStyle(canvas)
  if (!(bounds.width && bounds.height && Number(style.opacity) > 0 && style.visibility === 'visible'))
    throw Error('Hidden presentation canvas')
  const sample = document.createElement('canvas')
  sample.width = 120
  sample.height = 80
  const ctx = sample.getContext('2d')
  ctx.drawImage(canvas, 0, 0, 120, 80)
  const data = ctx.getImageData(0, 0, 120, 80).data
  let bright = 0,
    low = 255,
    high = 0,
    hash = 2166136261
  const colors = new Set()
  for (let i = 0; i < data.length; i += 4) {
    const rgb = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
    const peak = Math.max(data[i], data[i + 1], data[i + 2])
    if (data[i + 3] > 100 && peak > 28) bright++
    low = Math.min(low, peak)
    high = Math.max(high, peak)
    hash = Math.imul(hash ^ rgb, 16777619)
    colors.add(rgb)
  }
  return { pixels: bright, colors: colors.size, range: high - low, hash: hash >>> 0 }
}

async function flight(page) {
  const follow = page.locator('#frontier-flight button').first()
  assert.equal(await follow.getAttribute('aria-pressed'), 'true')
  const travel = await page.evaluate(() => {
    const {
      camera,
      controls,
      world: { stream },
    } = player
    const start = camera.position.z + stream.origin.z
    for (let i = 0; i < 70; i++) stream.update(camera, controls, 0.1)
    return {
      metres: start - camera.position.z - stream.origin.z,
      origin: stream.origin.z,
      budget: stream.tiles.tileBudget + stream.tiles.cacheSize,
      ...stream.stats,
    }
  })
  assert.ok(
    travel.metres > 128 && travel.origin !== 0,
    'River flight must cross a floating-origin boundary',
  )
  assert.ok(travel.resident <= travel.budget && travel.errors === 0)
  assert.ok(travel.depth >= 4 && travel.visible > 4, 'Expected multiple terrain detail levels')
  await page.keyboard.down('w')
  const manual = await page.evaluate(() => {
    const {
      camera,
      controls,
      world: { stream },
    } = player
    const start = camera.position.clone()
    stream.update(camera, controls, 0.1)
    return camera.position.distanceTo(start)
  })
  await page.keyboard.up('w')
  assert.ok(manual > 1, 'W did not move the camera')
  assert.equal(await follow.getAttribute('aria-pressed'), 'false')
  await follow.click()
}

async function splatEdits(page) {
  const panel = page.locator('#splat-studio')
  if (!(await panel.isVisible())) await page.click('#splat-toggle')
  await panel.waitFor({ state: 'visible' })
  const objects = page.locator('#splat-object option')
  const n = await objects.count()
  assert.ok(n > 0)
  await page.click('#splat-duplicate')
  assert.equal(await objects.count(), n + 1)
  await page.click('#splat-undo')
  assert.equal(await objects.count(), n)
  await page.click('#splat-redo')
  assert.equal(await objects.count(), n + 1)
  await page.fill('#splat-scale-value', '0.75')
  await page.press('#splat-scale-value', 'Enter')
  assert.equal(await page.evaluate(() => player.world.studio.object.scale), 0.75)
  await page.click('#splat-close')
  assert.ok(!(await panel.isVisible()))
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
  const page = await browser.newPage(
    lite
      ? { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
      : { viewport: { width: 800, height: 540 } },
  )
  page.setDefaultTimeout(180000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
  })
  await page.addInitScript(instrument, !!process.env.PATROL_SHOTS)
  const origin = 'https://lg.test'
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const name = decodeURIComponent(u.pathname.slice(1))
    const data =
      (u.origin === origin || u.origin === 'https://danbri.github.io') && name.startsWith('londat/')
    const dir = data
      ? londat
      : u.origin === 'https://moglob.github.io'
        ? moglob
        : u.origin === origin
          ? root
          : null
    if (!dir) {
      errors.push('Unexpected request ' + u.href)
      return r.abort()
    }
    const path = resolve(dir, data ? name.slice('londat/'.length) : name || 'index.html')
    if (!path.startsWith(dir + sep)) return r.abort()
    if (!existsSync(path)) {
      errors.push('Missing asset ' + u.pathname)
      return r.fulfill({ status: 404, body: '' })
    }
    return r.fulfill({ path, headers: { 'Access-Control-Allow-Origin': origin } })
  })
  async function verify() {
    const state = await page.evaluate(() => ({
      webgl: probe.webgl,
      errors: probe.errors,
      gl: !!window.player?.gl,
      alert: document.querySelector('#error')?.hidden
        ? ''
        : document.querySelector('#error')?.textContent,
    }))
    assert.deepEqual(state.webgl, [], 'Unexpected WebGL context request')
    assert.ok(!state.gl)
    assert.deepEqual([...errors, ...state.errors, ...(state.alert ? [state.alert] : [])], [])
  }
  async function draw() {
    const before = await page.evaluate(() => {
      const { stream } = player.world
      // Drain only procedural work here, without advancing simulation time.
      if (stream)
        for (let i = 0; i < 200 && stream.stats?.queued; i++)
          stream.update(player.camera, player.controls, 0)
      player.stillFrame = null
      probe.advance = true
      return { submissions: probe.submissions, frames: player.stage.atlas?.stats.frames }
    })
    await page.waitForFunction(() => !probe.advance || !document.querySelector('#error').hidden)
    await verify()
    await page.waitForFunction(
      () => !player.stage?.pending || !document.querySelector('#error').hidden,
      null,
      { timeout: 180000 },
    )
    await verify()
    assert.ok(
      await page.evaluate(
        (n) =>
          probe.submissions > n.submissions &&
          player.renderer.state.active === 'webgpu' &&
          (n.frames == null || player.stage.atlas.stats.frames > n.frames) &&
          document.querySelector('#loading').hidden,
        before,
      ),
      'Player did not submit a WebGPU frame',
    )
    const frame = await page.evaluate(readFrame)
    assert.ok(
      frame.pixels > 200 && frame.colors > 64 && frame.range > 22,
      'Empty frame ' + JSON.stringify(frame),
    )
    return frame
  }
  async function wildlifeChecks(slug, first) {
    const fox = slug === 'fox'
    assert.equal(await page.textContent('#wild-cue span'), fox ? 'Rustle' : 'Swoop')
    assert.equal(await page.textContent('#patrol-view span'), 'Wide')
    await page.click('#wild-cue')
    const after = await page.evaluate(() => {
      player.paused = true
      for (let i = 0; i < 42; i++) player.world.step(1 / 30)
      const actor = player.world.wildlife.subject
      return { id: actor.anatomy.lucidDocument.meridianWorld, action: actor.motion.label }
    })
    assert.deepEqual(after, { id: slug, action: fox ? 'Bounding' : 'Swooping' })
    await page.click('#patrol-view')
    assert.equal(await page.textContent('#patrol-view span'), 'Close')
    assert.notEqual((await draw()).hash, first.hash)
    if (process.env.PATROL_SHOTS)
      await page.screenshot({ path: process.env.PATROL_SHOTS + '-' + slug + '-wide.png' })
    await animalLayers(slug)
  }
  async function animalLayers(slug) {
    await page.click('#layers')
    const parts = page.locator('.sl-row[data-layer="' + slug + '"][data-definition]')
    assert.ok((await parts.count()) > 1)
    const count = () => page.evaluate(() => player.world.character.anatomy.program.visibleGroups.length)
    const original = await count()
    await parts.first().locator('.sl-solo').click()
    assert.ok((await count()) < original)
    await page.click('#layer-restore')
    assert.equal(await count(), original)
    await page.click('#layerPanel [data-close]')
  }
  async function watch(button) {
    await page.click('#wharf-explore')
    const menu = page.locator('#wharf-menu')
    await menu.locator(button).click()
    await menu.waitFor({ state: 'hidden' })
  }
  async function crumbleChecks(first) {
    const capture = async (name) => {
      const prefix = lite ? process.env.LITE_SHOTS : process.env.PATROL_SHOTS
      if (prefix) await page.screenshot({ path: prefix + '-crumble-' + name + '.png', scale: 'css' })
    }
    assert.equal(await page.textContent('#wild-cue span'), 'Stomp')
    assert.equal(await page.textContent('#patrol-view span'), 'Wide')
    const id = await page.evaluate(() => player.world.character.anatomy.lucidDocument.meridianWorld)
    assert.equal(id, 'crumble')
    if (!lite) await capture('street')
    assert.ok(
      await page.evaluate(() =>
        player.world.controls.sense('crumble').signals.nearby.some((a) => a.agent === 'bramble'),
      ),
    )
    await watch('#watch-bramble')
    assert.equal(await page.textContent('h1'), 'Bramble')
    assert.equal(await page.inputValue('#agent-id'), 'bramble')
    assert.notEqual((await draw()).hash, first.hash)
    await capture('bramble')
    await watch('#watch-bramble')
    assert.equal(await page.textContent('h1'), 'Crumble')
    await draw()

    // Instrumentation gates animation callbacks. Sample the same wind-up
    // and impact on fast hardware and during software WebGPU readback.
    await page.click('#wild-cue')
    const raised = await page.evaluate(() => {
      player.paused = true
      const { world } = player
      for (let i = 0; i < 30; i++) world.step(1 / 30)
      // the muscle-driven body (crumble-c-body.js): the fore hands leave the ground
      const { sim } = world.crumble
      return {
        speed: world.crumble.speed,
        alert: world.crumble.alert,
        hand: Math.max(sim.limb('foreL').end[1], sim.limb('foreR').end[1]),
        trunk: sim.trunk.y,
        eye: player.camera.position.y,
      }
    })
    assert.ok(
      raised.speed === 0 && raised.alert > 0.95 && raised.hand > 1 && raised.trunk > 11 * CRUMBLE_SIZE,
      'No wind-up ' + JSON.stringify(raised),
    )
    const challenge = await draw()
    assert.notEqual(challenge.hash, first.hash, 'Stomp left the street view unchanged')
    await capture('raised')

    await page.click('#patrol-view')
    assert.equal(await page.textContent('#patrol-view span'), 'Close')
    const wide = await draw()
    assert.ok(
      await page.evaluate(
        (y) => player.world.crumble.camera.wide && player.camera.position.y > y + 2,
        raised.eye,
      ),
    )
    assert.notEqual(wide.hash, challenge.hash, 'The elevated camera did not change the frozen pose view')
    await capture('wide')
    await page.click('#patrol-view')
    assert.equal(await page.textContent('#patrol-view span'), 'Wide')
    const strike = await page.evaluate(() => {
      const { world } = player
      for (let i = 0; i < 18; i++) world.step(1 / 30)
      // The challenge starts before contact. Dust waits for the hand that
      // takes the load, as in tests/crumble-world.test.js.
      const actor = world.crumble
      const dust = world.objects.get('crumble').getObjectByName('Crumble · dust')
      const cue = actor.label === 'Stomp' && actor.impact > 0.4
      for (let i = 0; i < 90 && !dust.count; i++) world.step(1 / 60)
      const hit = actor.landing
      return { cue, crumbs: dust.count, loaded: hit.heavy && actor.sim.limb(hit.hand).force[1] > 0 }
    })
    assert.ok(
      strike.cue && strike.loaded && strike.crumbs === 64,
      'Missing impact ' + JSON.stringify(strike),
    )
    assert.notEqual((await draw()).hash, challenge.hash, 'Raised foot stayed on screen')
    assert.ok(
      await page.evaluate(
        (y) => !player.world.crumble.camera.wide && Math.abs(player.camera.position.y - y) < 0.1,
        raised.eye,
      ),
    )
    await capture('stomp')
    const travel = await page.evaluate(() => {
      const { world } = player
      const p = world.crumble.position.clone()
      for (let i = 0; i < 90; i++) world.step(1 / 30)
      return p.distanceTo(world.crumble.position)
    })
    assert.ok(travel > 7, 'Crumble did not resume walking')
    await animalLayers('crumble')

    for (const [button, slug] of [
      ['#wharf-toggle', 'london'],
      ['#watch-crumble', 'crumble'],
    ]) {
      if (button === '#wharf-toggle') await page.click(button)
      else await watch(button)
      await page.waitForFunction(
        (s) =>
          !document.querySelector('#error').hidden ||
          (window.ready && location.hash === '#' + s && !!player.world.crumble === (s === 'crumble')),
        slug,
      )
      await verify()
      assert.equal(await page.textContent('h1'), titles[slug])
      await draw()
    }
    await page.evaluate((low) => (player.paused = !low), lite)
    console.log('Crumble stomp, recovery, both tracking views, layer controls and skyline links passed')
  }
  async function patrolChecks() {
    const capture = async (name) => {
      if (process.env.PATROL_SHOTS)
        await page.screenshot({ path: process.env.PATROL_SHOTS + '-' + name + '.png' })
    }
    await page.setViewportSize({ width: 390, height: 664 })
    await page.evaluate((shots) => {
      player.scale = shots ? 1 : 0.27
      player.resize()
    }, !!process.env.PATROL_SHOTS)
    const street = await draw()
    await capture('street')
    await page.click('#flight-jump')
    await capture('menu')
    await page.click('#flightMenu [data-act="trees"]')
    async function advance(n) {
      await page.evaluate((dt) => {
        player.paused = true
        const steps = Math.ceil(dt * 16)
        for (let i = 0; i < steps; i++) player.world.step(dt / steps)
      }, n)
    }
    async function visit(id, n) {
      await page.click('#flight-jump')
      await page.click('#flightMenu [data-act="' + id + '"]')
      await advance(n)
      assert.notEqual((await draw()).hash, street.hash)
      await capture(id)
      console.log(id, await page.textContent('#place'))
    }
    await advance(3.35)
    await draw()
    await capture('trees')
    await page.click('#scene-sound')
    await page.waitForSelector('#scene-sound[aria-pressed=true]', { timeout: 8000 })
    await page.click('#scene-sound')
    await page.waitForSelector('#scene-sound[aria-pressed=false]', { timeout: 8000 })
    await visit('summit', 5.65)
    const pose = await page.evaluate(() => player.world.fieldView().pose)
    assert.ok(pose.fire > 0.9)
    await visit('climb', 5.5)
    await visit('leap', 0.95)
    await visit('dive', 6.25)
    await page.click('#patrol-lure')
    await advance(0.66)
    assert.ok(await page.evaluate(() => player.world.fieldView().pose.fire > 0.8))
    await visit('walk', 0)
    await page.evaluate(() => {
      for (let i = 0; i < 125; i++) player.world.step(0.2)
    })
    assert.notEqual((await draw()).hash, street.hash)
    await capture('turn')
    for (const view of ['Chase', 'Above', 'Street']) {
      await page.click('#patrol-view')
      assert.equal(await page.textContent('#patrol-view span'), view)
      if (view === 'Street')
        await page.evaluate(() => {
          document.querySelector('#patrol-lure').click()
          player.paused = true
          for (let i = 0; i < 12; i++) player.world.step(0.15)
          if (!player.world.dragon.mind.lure.visible) throw Error('no lure')
        })
      assert.notEqual((await draw()).hash, street.hash)
      await capture(view === 'Street' ? 'lure' : view)
    }
    await page.evaluate((shots) => {
      player.scale = shots ? 0.5 : 0.2
    }, !!process.env.PATROL_SHOTS)
    await page.setViewportSize({ width: 800, height: 540 })
    // The patrol is now a placed scene. Leave and resume the ride in the same world.
    for (const riding of [false, true]) {
      await page.click('#wharf-toggle')
      assert.equal(await page.getAttribute('#wharf-toggle', 'aria-pressed'), String(riding))
      assert.equal(await page.isVisible('#patrol-view'), riding)
      assert.equal(await page.evaluate(() => player.world.patrol.riding), riding)
      await draw()
    }
    console.log('Mobile patrol cameras, lure, ride and return passed')
  }
  // The full layer tree is available in Squibb's standalone world.
  async function dragonLayers() {
    const capture = async (name) => {
      if (process.env.PATROL_SHOTS)
        await page.screenshot({ path: process.env.PATROL_SHOTS + '-' + name + '.png' })
    }
    await page.click('#layers')
    const row = (path) => page.locator('.sl-row[data-layer="dragon"][data-definition="' + path + '"]')
    await row('/Skull').locator('.sl-expand').click()
    await capture('tree')
    const groups = () => page.evaluate(() => player.world.character.anatomy.program.visibleGroups.length)
    const all = await groups()
    await page.fill('#layer-search', 'Great Horn')
    await row('/Skull/Crown/GreatHorn').locator('.sl-solo').click()
    assert.equal(await groups(), 2)
    await capture('search')
    await page.click('#layer-restore')
    assert.equal(await groups(), all)
    await page.fill('#layer-search', 'Wings')
    await row('/Wings').locator('.sl-toggle').click()
    assert.ok((await groups()) < all)
    await page.click('#layer-restore')
    assert.equal(await groups(), all)
    await page.click('#layerPanel [data-close]')
    console.log('Dragon definition tree, solo and restore passed')
  }
  const seen = new Set()
  for (const [i, slug] of routes.entries()) {
    console.log('Checking #' + slug)
    if (!i) await page.goto(origin + (lite ? '/?offscreen&quality=lite#' : '/?offscreen#') + slug)
    else
      await page.evaluate((s) => {
        probe.previous = player.world
        location.hash = s
      }, slug)
    await page.waitForFunction(
      () =>
        !document.querySelector('#error').hidden ||
        (window.ready && window.player?.world && player.world !== probe.previous),
    )
    await verify()
    if (slug === 'patrol') {
      assert.match(await page.evaluate(() => location.hash), /^#moglob\?view=squibb\b/)
      // The player loop is gated. Drive streaming until the placed actors
      // arrive and lend the world their controls, without advancing time.
      await page.waitForFunction(
        () => {
          player.world.stream.update(player.camera, player.controls, 0)
          return (
            player.world.moglob.placed.focus()?.id === 'squibb-patrol' && player.world.patrol?.riding
          )
        },
        null,
        { polling: 100, timeout: 45000 },
      )
      await verify()
    }
    assert.equal(await page.textContent('h1'), titles[slug])
    assert.equal(
      await page.isVisible('#scene-sound'),
      ['patrol', 'dragon', 'donkey', 'rookstorm'].includes(slug),
      'Shared sound control on #' + slug,
    )
    const extra = await page
      .locator('button[id$="-sound"]:visible:not(#scene-sound)')
      .evaluateAll((nodes) => nodes.map((n) => n.id))
    assert.deepEqual(extra, [], 'Duplicate sound control on #' + slug)
    const frame = await draw()
    assert.ok(!seen.has(frame.hash), 'Identical frame after world switch')
    seen.add(frame.hash)
    if (smoke) {
      console.log(titles[slug], frame)
      continue
    }
    if (lite) {
      const capture = async (name) => {
        if (process.env.LITE_SHOTS)
          await page.screenshot({ path: process.env.LITE_SHOTS + '-' + name + '.png', scale: 'css' })
      }
      assert.ok(await page.evaluate(() => player.economy && player.outputCanvas.width <= 250))
      assert.equal(await page.inputValue('#resolution'), 'lite')
      await capture(slug)
      if (slug === 'crumble') await crumbleChecks(frame)
      if (slug === 'dragon' || slug === 'patrol') {
        if (slug === 'patrol')
          await page.evaluate(() => {
            player.world.patrol.seek('summit')
            for (let i = 0; i < 57; i++) player.world.step(0.1)
          })
        else
          await page.evaluate(() => {
            document.querySelector('#cast').click()
            for (let i = 0; i < 32; i++) player.world.step(0.05)
          })
        assert.notEqual((await draw()).hash, frame.hash)
        await capture(slug + '-action')
        await page.click('#settings')
        await page.click('#copy-stats')
        await page.waitForFunction(
          () => document.querySelector('#copy-stats').textContent !== 'Copy performance report',
        )
        await capture(slug + '-stats')
        await page.selectOption('#resolution', '0.5')
        assert.ok(
          await page.evaluate(() => !player.economy && !location.search.includes('quality=lite')),
        )
        await draw()
        await page.selectOption('#resolution', 'lite')
        await draw()
        assert.ok(await page.evaluate(() => player.economy))
        await page.click('#settingsPanel [data-close]')
      }
      console.log(titles[slug], frame)
      continue
    }
    if (slug === 'london') {
      assert.equal(await page.textContent('#patrol-view span'), 'Aerial')
      await page.click('#patrol-view')
      assert.notEqual((await draw()).hash, frame.hash)
      if (process.env.PATROL_SHOTS)
        await page.screenshot({ path: process.env.PATROL_SHOTS + '-aerial.png' })
    }
    if (slug === 'dragon') await dragonLayers()
    if (slug === 'patrol') await patrolChecks()
    if (slug === 'crumble') await crumbleChecks(frame)
    if (slug === 'fox' || slug === 'gull') await wildlifeChecks(slug, frame)
    if (slug === 'frontier' || slug === 'splats') {
      if (slug === 'frontier') await flight(page)
      else await splatEdits(page)
      const changed = await draw()
      assert.notEqual(changed.hash, frame.hash, 'Interaction left stale scene pixels')
      if (slug === 'frontier')
        assert.equal(
          await page.locator('#frontier-flight button').first().getAttribute('aria-pressed'),
          'true',
        )
    } else assert.equal(await page.locator('#frontier-flight').count(), 0)
    console.log(titles[slug], frame)
  }
  await verify()
  console.log(routes.length + ' WebGPU worlds passed without WebGL contexts' + (smoke ? ' (smoke)' : ''))
} finally {
  await browser.close()
}
