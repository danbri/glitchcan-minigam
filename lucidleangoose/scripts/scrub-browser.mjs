// Build first, then run node scripts/scrub-browser.mjs. Optional SITE_ROOT,
// CHROMIUM and SCRUB_SHOTS (file prefix for screenshots during real drags).
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || fileURLToPath(new URL('../dist', import.meta.url)))
assert.ok(existsSync(resolve(root, 'index.html')), 'Build dist before running the scrub tests')
const origin = 'https://lg.test'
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
    isMobile: true,
    hasTouch: true,
  })
  const cdp = await page.context().newCDPSession(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 600))
  })
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    const path = resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
    if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) return r.abort()
    return r.fulfill({ path })
  })
  await page.addInitScript(() => {
    // Keep the normal initial WebGPU presentation, then spare SwiftShader the
    // ongoing readback during the gestures. Node preview has its own loop.
    let current
    Object.defineProperty(window, 'player', {
      get: () => current,
      set(p) {
        current = p
        p.paused = true
        const frame = p.frame.bind(p)
        p.frame = (t) => {
          if (!window.drawOnce && document.querySelector('#loading')?.hidden) return
          window.drawOnce = false
          frame(t)
        }
      },
    })
    window.numberFocuses = 0
    document.addEventListener('focusin', (e) => {
      if (e.target.matches('input[type=number]')) window.numberFocuses++
    })
  })
  async function verify() {
    assert.ok(await page.isHidden('#error'), await page.textContent('#error'))
    assert.deepEqual(errors, [])
  }
  async function open(hash) {
    console.log('Testing', hash)
    // A different query gives each fixture a fresh document and undo stack.
    await page.goto(origin + '/?offscreen&quality=lite&case=' + encodeURIComponent(hash) + '#' + hash)
    await page.waitForFunction(
      () =>
        window.ready &&
        (document.querySelector('#loading').hidden || !document.querySelector('#error').hidden),
      null,
      { timeout: 90000 },
    )
    await verify()
  }
  const value = (field) => field.evaluate((el) => el.valueAsNumber ?? Number(el.textContent))
  const hud = page.locator('[data-scrub-hud]:visible')
  const view = () =>
    page.evaluate(() => ({
      graph: document.querySelector('.ne-world')?.style.transform,
      scroll: [scrollX, scrollY, visualViewport.scale],
      focuses: window.numberFocuses,
    }))
  async function capture(name) {
    if (!process.env.SCRUB_SHOTS || !name) return
    if (!(await page.isVisible('#node-editor'))) {
      // The Live edit sheet can resize the output canvas after initial load.
      // Present one fresh frame and wait for its async readback before capturing.
      await page.waitForFunction(() => !player.stage.busy)
      await page.evaluate(() => {
        player.stillFrame = null
        window.drawOnce = true
      })
      await page.waitForFunction(() => !window.drawOnce && !player.stage.busy)
    }
    await page.screenshot({ path: process.env.SCRUB_SHOTS + '-' + name + '.png' })
  }

  // Drive the browser's gesture recognizer, including pointer capture, native
  // scrolling and compatibility clicks. Synthetic DOM events bypass these.
  async function drag(field, { down = false, cancel = false, shot, during, pixels = 42 } = {}) {
    await field.tap({ trial: true })
    const box = await field.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    const touch = (type, delta) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: delta == null ? [] : [{ id: 1, x, y: y + delta }],
      })
    const before = await value(field)
    const initialView = await view()
    const sign = down ? 1 : -1
    await touch('touchStart', 0)
    await touch('touchMove', sign * 14)
    await touch('touchMove', sign * pixels)
    await hud.waitFor({ timeout: 5000 })
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)))
    const preview = await value(hud.locator('strong'))
    assert.ok((before - preview) * sign > 0, `${field} failed to scrub from ${before} to ${preview}`)
    if (during) await during(preview)
    await capture(shot)
    assert.deepEqual(await view(), initialView, 'Drag moved the view or focused a number field')
    await touch(cancel ? 'touchCancel' : 'touchEnd')
    await hud.waitFor({ state: 'hidden', timeout: 5000 })
    assert.deepEqual(await view(), initialView, 'Drag release panned, zoomed or opened text entry')
    const after = await value(field)
    assert.equal(after, cancel ? before : preview, 'Unexpected value after drag')
    await verify()
    return after
  }
  async function undo(selector, field, expected) {
    await page.tap(selector)
    assert.equal(await value(field), expected)
    assert.ok(await page.isDisabled(selector), 'One gesture should create exactly one undo step')
  }

  await open('gull?nodes')
  const path = '/scene/params/wingSpan/value'
  await page.tap('#node-source')
  await page.selectOption('#node-source-jump', 'Parameters/wingSpan')
  const draft = page.locator('#node-code [data-path="' + path + '"]')
  const initial = await value(draft)
  const fromSource = await drag(draft, { shot: 'node-source' })
  await draft.tap()
  const entry = page.locator('.ne-source-entry input[type=number]')
  assert.equal(await value(entry), fromSource)
  assert.equal(await entry.getAttribute('aria-label'), path)
  assert.ok(await entry.evaluate((input) => document.activeElement === input))
  await page.tap('.ne-source-entry [aria-label="Cancel value"]')
  await page.tap('#node-graph')
  await page.tap('#node-parameters')
  await page.tap('.ne-choice[data-target="/params/wingSpan"]')
  const wing = page.locator('[data-node="/params/wingSpan"] [data-port=value] input[type=number]')
  assert.equal(await value(wing), fromSource)
  await undo('#node-undo', wing, initial)
  const changed = await drag(wing, { shot: 'graph' })
  assert.ok(changed <= 1.16, 'Gull wingSpan exceeded its declared maximum')
  await drag(wing, {
    down: true,
    cancel: true,
    pixels: 175,
    during: (n) => assert.equal(n, 0.83, 'Long drag should saturate at the authored minimum'),
  })
  await undo('#node-undo', wing, initial)
  await wing.tap()
  assert.ok(
    await wing.evaluate((input) => document.activeElement === input),
    'Tap should focus the field',
  )
  await page.tap('#node-redo')
  assert.equal(await value(wing), changed)
  await page.tap('#node-apply')
  await page.waitForSelector('#node-editor', { state: 'detached' })
  const wingSpan = () => page.evaluate(() => player.world.character.getGraph().params.wingSpan.value)
  assert.equal(await wingSpan(), changed)

  await open('gull?live')
  const live = page.locator('#live-slots input[aria-label="' + path + '"]')
  await live.waitFor()
  const revision = async () => Number((await page.textContent('#live-revision')).slice(1))
  const start = await revision()
  await drag(live, {
    cancel: true,
    async during(preview) {
      // The visible actor updates, but a concurrent API reader sees the committed model.
      await page.waitForFunction(
        (n) => player.world.character.getGraph().params.wingSpan.value === n,
        preview,
        { timeout: 5000 },
      )
      const slot = await page.evaluate((path) => window.lucidGoose.api.get(path), path)
      assert.equal(slot.value, initial)
      assert.equal(slot.revision, start)
      const status = await page.evaluate(
        ({ path, revision }) => window.lucidGoose.api.put(path, 1.08, revision).catch((e) => e.status),
        { path, revision: start },
      )
      assert.equal(status, 423, 'A concurrent writer must not capture an intermediate pose')
    },
  })
  assert.equal(await revision(), start)
  assert.equal(await wingSpan(), initial)
  const edited = await drag(live, { down: true, shot: 'live' })
  await page.waitForSelector('#live-undo:enabled')
  assert.equal(await revision(), start + 1)
  assert.equal(await wingSpan(), edited)
  await undo('#live-undo', live, initial)
  assert.equal(await wingSpan(), initial)

  await page.tap('#live-source')
  const literal = page.locator('#live-code [data-path="' + path + '"]')
  await literal.waitFor()
  const originalText = await page.textContent('#live-code')
  const rev = await revision()
  const stretched = await drag(literal, {
    shot: 'source',
    async during() {
      assert.equal(await page.textContent('#live-code'), originalText, 'The source moved mid-drag')
    },
  })
  assert.equal(await revision(), rev + 1)
  assert.equal(await wingSpan(), stretched)
  await undo('#live-undo', literal, initial)
  assert.equal(await page.textContent('#live-code'), originalText)
  await literal.tap()
  await live.waitFor()
  assert.equal(await page.locator('#live-slots form').count(), 1)
  assert.equal(await page.inputValue('#live-search'), path)
  assert.equal(await value(live), initial)

  await open('gull?sexpr')
  await literal.waitFor()
  const code = page.locator('#live-code')
  assert.equal(await code.textContent(), originalText)
  const offset = () => code.evaluate((el) => [el.scrollLeft, el.scrollTop])
  await page.selectOption('#live-jump', 'Scene/root')
  assert.equal(await code.locator('.sx-current').textContent(), 'root')
  const body = code.locator('.sx-variable[data-jump="Definitions/Body"]')
  await body.tap({ trial: true })
  const rootPosition = await offset()
  await body.tap()
  assert.equal(await code.locator('.sx-current').textContent(), 'Body')
  assert.ok((await offset())[1] < rootPosition[1], 'Jump should reveal the earlier definition')
  await page.tap('#live-back')
  assert.equal(await code.locator('.sx-current').textContent(), 'root')
  assert.deepEqual(await offset(), rootPosition, 'Back should restore both scroll axes')

  await open('lucid/csg/chunky-parametric?sexpr')
  const instances = page.locator('#live-jump optgroup[label="Instances"] option')
  await page.waitForSelector('#live-code [data-jump="Definitions/quadruped"]')
  assert.equal(await instances.count(), 6)
  assert.match(await instances.nth(2).textContent(), /DOG\/WOLF/)
  await page.selectOption('#live-jump', 'Instances/quadruped · 3')
  const dog = page.locator(
    '#live-code [data-path="/scene/root/children/item[3]/child/params/bodyRadii/item[2]"]',
  )
  assert.equal(await value(dog), 0.45)
  const taller = await drag(dog, { shot: 'quadruped' })
  const heights = await page.evaluate(async () =>
    (
      await window.lucidGoose.api.select('//*[type="ref"][id="quadruped"]/params/bodyRadii/item[2]')
    ).slots.map((s) => s.value),
  )
  assert.deepEqual(heights, [1.1, 0.85, taller, 0.9, 0.6, 0.3])
  await undo('#live-undo', dog, 0.45)
  await code.locator('[data-jump="Definitions/quadruped"]').nth(2).tap()
  assert.equal(await code.locator('.sx-current').textContent(), 'quadruped')
  await open('lucid/physics/chunky-walk')
  if (!(await page.isVisible('#lucid-editor'))) await page.tap('#lucid-toggle')
  const speed = page.locator('[data-param=walkSpeed] input[type=number]')
  const walkSpeed = () =>
    page.evaluate(() => player.world.objects.get('sdf').lucidState.params.walkSpeed)
  const previous = await walkSpeed()
  await drag(speed, { cancel: true })
  assert.equal(await walkSpeed(), previous)
  const pace = await drag(speed, { shot: 'gallery' })
  assert.equal(await walkSpeed(), pace)

  await open('splats')
  if (!(await page.isVisible('#splat-studio'))) await page.tap('#splat-toggle')
  const position = page.locator('#splat-position-X')
  const startX = await value(position)
  const nextX = await drag(position, { shot: 'splats' })
  assert.equal(await page.evaluate(() => player.world.studio.object.position[0]), nextX)
  await undo('#splat-undo', position, startX)
  const opacity = page.locator('#splat-opacity-value')
  const original = await value(opacity)
  await drag(opacity, { down: true, cancel: true })
  assert.equal(await page.evaluate(() => player.world.studio.object.opacity), original)
  const dimmed = await drag(page.locator('#splat-opacity'), { down: true })
  assert.ok(dimmed >= 0)
  assert.equal(await value(opacity), dimmed)
  await undo('#splat-undo', opacity, original)

  // A wider touch viewport also exposes the inspector beside the graph.
  await page.setViewportSize({ width: 1120, height: 760 })
  await open('gull?nodes')
  await page.tap('#node-parameters')
  await page.tap('.ne-choice[data-target="/params/wingSpan"]')
  const adjusted = await drag(page.locator('.ne-inspector .ne-range'), { shot: 'inspector' })
  assert.equal(await value(wing), adjusted)
  await undo('#node-undo', wing, initial)
  await page.tap('#node-root')
  const axes = page.locator('.ne-result [data-port="transform.translate"] input[type=number]')
  const dx = await drag(axes.first())
  assert.deepEqual(await axes.evaluateAll((fields) => fields.map((i) => i.valueAsNumber)), [dx, 0, 0])
  await undo('#node-undo', axes.first(), 0)
  await verify()
  console.log('Touch scrubbing, cancellation, focus, apply and undo passed')
} finally {
  await browser.close()
}
