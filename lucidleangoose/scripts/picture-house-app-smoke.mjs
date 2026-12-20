// CHROMIUM=/usr/bin/chromium MOGLOB_DIR=/workspace/moglob LONDAT_DIR=/workspace/londat \
//   node scripts/picture-house-app-smoke.mjs --dist /path/to/bundle [--out /path/to/screenshots] [--pick] [--packed] [--close [--show descent]]
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'
import { films, studies } from './picture-house/programme.mjs'

const { values } = parseArgs({
  options: {
    dist: { type: 'string' },
    out: { type: 'string' },
    pick: { type: 'boolean' },
    packed: { type: 'boolean' },
    close: { type: 'boolean' },
    show: { type: 'string', default: 'strike' },
  },
})
const root = fileURLToPath(new URL('../', import.meta.url))
const buildDir = values.dist ?? process.env.DIST_DIR
assert.ok(buildDir, 'Give the production bundle with --dist or DIST_DIR')
const dist = resolve(buildDir)
const out = values.out ? resolve(values.out) : mkdtempSync(join(tmpdir(), 'picture-house-app-'))
const moglob = resolve(process.env.MOGLOB_DIR ?? '/workspace/moglob')
const londat = resolve(process.env.LONDAT_DIR ?? '/workspace/londat')
assert.ok(existsSync(join(dist, values.packed ? 'Lucid-Goose.html' : 'index.html')), 'No entry point in the production bundle')
assert.ok(existsSync(join(moglob, 'moglob-1.1')), 'MOGLOB_DIR should contain the moglob-1.1 repository')
assert.ok(existsSync(join(londat, 'cwplans')), 'LONDAT_DIR should contain the londat repository')
mkdirSync(out, { recursive: true })

const origin = 'https://goose.test'
const app = origin + (values.packed ? '/Lucid-Goose.html' : '/app/') + (values.close ? '?renderer=webgl2' : '?offscreen')
const theaterPath = '/docs/studies/picture-house/'
const publicSite = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose'
const theaterUrl = (values.packed ? publicSite : origin) + theaterPath
const house = PLACED.find((entry) => entry.id === 'picture-house')
const exterior = app + placedLink(house)
const startFilm = films.findIndex(f => f.id === values.show)
assert.ok(startFilm >= 0, 'Unknown film ' + values.show)
const closeView = app + placedLink({ ...house, view: { ...house.view, range: 34, heading: 14, pitch: 7 } }) + '&show=' + values.show
const originalEarth = app + placedLink(house, { body: 'earth' })
const timeout = 180_000
const polling = 250

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})

try {
  const context = await browser.newContext({ viewport: { width: 1180, height: 760 }, deviceScaleFactor: 1 })
  await context.addInitScript(() => {
    const paint = CanvasRenderingContext2D.prototype.putImageData
    CanvasRenderingContext2D.prototype.putImageData = function (image, ...args) {
      paint.call(this, image, ...args)
      if (this.canvas.id === 'viewport') {
        window.pictureHousePaint = { width: image.width, height: image.height, frame: window.player?.last }
      }
    }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(timeout)
  const errors = []
  const globeVideos = []
  const packedExternalThumbnails = []
  const appPath = new URL(app).pathname
  page.on('request', (request) => {
    if (request.isNavigationRequest()) return
    const url = new URL(request.url())
    const video = /\.(mp4|m4v|webm|mov|ogv)$/i.test(url.pathname)
    const externalThumbnail = values.packed && url.origin !== origin && url.pathname.includes(theaterPath + 'thumbs/')
    if (!video && !externalThumbnail) return
    const frame = new URL(request.frame().url())
    if (frame.origin !== origin || frame.pathname !== appPath) return
    if (video) globeVideos.push(url.href)
    if (externalThumbnail) packedExternalThumbnails.push(url.href)
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'warning' && msg.text().includes('placed: picture-house failed')) errors.push(msg.text())
    if (msg.type() === 'error' && /shader error|shader failed|validate_status/i.test(msg.text())) errors.push(msg.text())
  })

  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const pathname = decodeURIComponent(url.pathname)

    let file
    if (url.hostname === 'moglob.github.io') file = join(moglob, pathname)
    else if ((url.origin === origin || url.hostname === 'danbri.github.io') && pathname.startsWith('/londat/'))
      file = join(londat, pathname.slice('/londat/'.length))
    else if (values.packed && url.href === app) file = join(dist, 'Lucid-Goose.html')
    else if (values.packed && url.href.startsWith(publicSite + '/docs/')) file = join(root, pathname.slice(new URL(publicSite).pathname.length))
    else if (!values.packed && url.origin === origin && pathname.startsWith('/app/')) file = join(dist, pathname.slice('/app/'.length))
    else if (url.origin === origin && pathname.startsWith('/docs/')) file = join(root, pathname)
    if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (file && existsSync(file)) return route.fulfill({ path: file })
    return route.fulfill({ status: 404, body: 'Missing smoke fixture' })
  })

  const button = page.getByRole('button', { name: 'Enter Picture House', exact: true })
  const previews = page.locator('#dock-films')
  async function waitForExterior() {
    await page.waitForFunction((id) => {
      const world = window.player?.world
      const placed = world?.moglob?.placed
      return window.ready && world?.body === 'earth-1' && world.mirror?.on
        && placed?.states.get(id)?.state === 'active' && placed.instances.get(id)?.group.visible
        && placed.focus()?.id === id
    }, house.id, { polling, timeout })
    await button.waitFor({ state: 'visible' })
  }

  async function screenshot(name) {
    const viewport = page.viewportSize()
    await page.waitForFunction(({ width, height }) => {
      const { canvas, camera } = window.player
      return canvas.clientWidth === width && canvas.clientHeight === height && camera.aspect === width / height
    }, viewport, { polling, timeout })
    const stamp = await page.evaluate(() => ({ time: performance.now(), last: window.player.last }))
    await page.waitForFunction(({ time, last }) => {
      const { canvas, stage, workMs, last: frame } = window.player
      if (!stage?.readback) return frame > last && workMs > 0
      // Software WebGPU presents asynchronously, including old jobs queued before a resize.
      const paint = window.pictureHousePaint
      return paint?.frame > time && paint.width === canvas.width && paint.height === canvas.height
    }, stamp, { polling, timeout })
    const file = join(out, name + '.png')
    await page.screenshot({ path: file })
    console.log('Saved ' + file)
  }

  async function verifyTheaterAndBack() {
    await page.waitForURL(theaterUrl, { waitUntil: 'domcontentloaded' })
    assert.ok((await page.title()).match(/picture house/i), 'The theater loads its own HTML')
    await page.locator('#enter').waitFor({state: 'visible'})
    await page.goBack({ waitUntil: 'domcontentloaded' })
    assert.equal(new URL(page.url()).href, exterior, 'Back returns to the Earth -1 exterior without panel=cinema')
    await waitForExterior()
  }

  if (values.close) {
    // A second camera on the same house. Use browser motion preferences so
    // the colour shift ends after six seconds on the software renderer.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(closeView, { waitUntil: 'domcontentloaded' })
    await waitForExterior()
    await page.locator('#dock-films[data-ready="' + values.show + '"]').waitFor()
    assert.equal(await page.locator('#dock-play strong').textContent(), films[startFilm].title)
    await page.waitForFunction(() => performance.now() - window.player.world.earth1Since > 6100)
    await screenshot('picture-house-close')
    const water = await page.evaluate(() => {
      const { world, stage } = window.player
      const surface = world.objects.get('water').children.find(child => child.userData.glFallback)
      const gl = stage.renderer.getContext()
      const pixel = new Uint8Array(4)
      gl.readPixels(Math.floor(gl.drawingBufferWidth / 2), Math.floor(gl.drawingBufferHeight * .31),
        1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return {
        rgb: Array.from(pixel.slice(0, 3)), triangles: surface.geometry.index.count / 3,
        lit: surface.material.uniforms.lit.value,
        projected: surface.material.uniforms.panel.value === world.waterPanel.map,
      }
    })
    assert.ok(water.lit && water.projected && water.triangles === 288)
    assert.ok(water.rgb[2] > water.rgb[0], 'Water below the screen must cover the grey lower sky')
    console.log('Dock water', water)
    for (const size of [{ width: 320, height: 568 }, { width: 740, height: 360 }]) {
      await page.setViewportSize(size)
      await screenshot('picture-house-' + size.width)
      const usable = await previews.locator('button').evaluateAll(buttons => buttons.every(button => {
        const r = button.getBoundingClientRect()
        return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth
          && r.top >= 0 && r.bottom <= innerHeight && button.scrollWidth <= button.clientWidth
          && button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }))
      assert.ok(usable, 'Dock controls fit at ' + size.width)
      assert.ok(await page.locator('#scene-header .tools').evaluate(row => row.getBoundingClientRect().right <= innerWidth),
        'Scene tools fit at ' + size.width)
    }
    for (let step = 1; step <= films.length; step++) {
      const film = films[(startFilm + step) % films.length]
      await previews.getByRole('button', { name: 'Next film' }).click()
      await page.locator('#dock-films[data-ready="' + film.id + '"]').waitFor()
      assert.equal(await page.locator('#dock-play strong').textContent(), film.title)
    }
    await page.locator('[data-programme="studies"]').click()
    await page.waitForURL(theaterUrl + '?programme=studies', { waitUntil: 'domcontentloaded' })
    await page.locator('#filters [data-filter="studies"][aria-pressed="true"]').waitFor()
    assert.equal(await page.locator('#programme .row').count(), studies.filter(s => s.id).length)
    assert.deepEqual(errors, [])
    console.log('The close view opened all film previews and the studies programme.')
  } else if (values.packed) {
    // No neighbouring app assets. The local manifest is required even if all
    // the optional remote map layers are absent.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(closeView, { waitUntil: 'domcontentloaded' })
    await waitForExterior()
    await page.locator('#dock-films[data-ready="strike"]').waitFor()
    await page.waitForFunction(() => performance.now() - window.player.world.earth1Since > 6100)
    await screenshot('picture-house-packed')
    assert.equal(await page.evaluate(() => typeof window.meridianResource), 'function')
    await page.locator('[data-programme="films"]').click()
    await page.waitForURL(theaterUrl + '?programme=films', { waitUntil: 'domcontentloaded' })
    await page.locator('#filters [data-filter="films"][aria-pressed="true"]').waitFor()
    assert.equal(await page.locator('#programme .row').count(), films.length)
    assert.deepEqual(packedExternalThumbnails, [], 'The packed globe should use bundled preview thumbnails')
    assert.deepEqual(errors, [])
    console.log('The standalone opened the hosted screen from Earth -1.')
  } else {
    await page.goto(exterior, { waitUntil: 'domcontentloaded' })
    await waitForExterior()
    await page.locator('#dock-films[data-ready="reply"]').waitFor()
    await screenshot('picture-house-exterior-desktop')
    await page.setViewportSize({ width: 390, height: 844 })
    await screenshot('picture-house-exterior-narrow')

    const strikeExterior = exterior + '&show=strike'
    const previous = previews.getByRole('button', { name: 'Previous film', exact: true })
    await previous.click()
    await page.locator('#dock-films[data-ready="inertia"]').waitFor()
    assert.equal(page.url(), exterior + '&show=inertia')
    let resume
    const delayed = new Promise(resolve => { resume = resolve })
    const late = '**/thumbs/weight.webp'
    await page.route(late, async route => {
      await delayed
      await route.fallback()
    }, { times: 1 })
    const requested = page.waitForRequest(late)
    await previous.click()
    await requested
    await previous.click()
    await page.locator('#dock-films[data-ready="strike"]').waitFor()
    const finished = page.waitForEvent('requestfinished', req => req.url().endsWith('weight.webp'))
    resume()
    await finished
    assert.equal(page.url(), strikeExterior)
    await screenshot('picture-house-strike')
    assert.equal(await previews.getAttribute('data-ready'), 'strike', 'An older poster must never replace the selection')
    await page.locator('#dock-play').click()
    await page.waitForURL(theaterUrl + '?film=strike', { waitUntil: 'domcontentloaded' })
    await page.locator('#title:text-is("Eleven milliseconds"), #viewer-title:text-is("Eleven milliseconds")').filter({ visible: true }).waitFor()
    await page.goBack({ waitUntil: 'domcontentloaded' })
    await waitForExterior()
    await page.locator('#dock-films[data-ready="strike"]').waitFor()
    assert.equal(page.url(), strikeExterior)
    const next = previews.getByRole('button', { name: 'Next film', exact: true })
    await next.click()
    await next.click()
    await next.click()
    await page.locator('#dock-films[data-ready="reply"]').waitFor()
    assert.equal(page.url(), exterior)

    await page.setViewportSize({ width: 1180, height: 760 })

    // Space activates the native button without a separate keyboard handler.
    await button.focus()
    await button.press('Space')
    await verifyTheaterAndBack()
    console.log('Keyboard entrance opened the theater in the same tab and Back restored the exterior.')

    if (values.pick) {
      await screenshot('picture-house-back')
      const point = await page.evaluate((id) => {
        const { camera, canvas, world } = window.player
        const group = world.moglob.placed.instances.get(id).group
        const rect = canvas.getBoundingClientRect()
        const marked = (hit) => {
          for (const root of [hit?.object, hit?.owner])
            for (let object = root; object; object = object.parent)
              if (object.userData?.pictureHouse) return true
          return false
        }
        let found = null
        group.updateWorldMatrix(true, true)
        group.traverseVisible((object) => {
          if (found || !object.isMesh) return
          object.geometry.computeBoundingBox()
          const center = object.geometry.boundingBox.getCenter(object.position.clone()).applyMatrix4(object.matrixWorld).project(camera)
          if (center.z < -1 || center.z > 1) return
          for (const [dx, dy] of [[0, 0], [0, -22], [0, 22], [-22, 0], [22, 0], [0, 64], [0, -64]]) {
            const x = (center.x + 1) * rect.width / 2 + dx
            const y = (1 - center.y) * rect.height / 2 + dy
            if (document.elementFromPoint(rect.left + x, rect.top + y) !== canvas) continue
            if (marked(window.lucidGoose.navigation.pickAt(x, y))) {
              found = { x: rect.left + x, y: rect.top + y }
              return
            }
          }
        })
        return found
      }, house.id)
      assert.ok(point, 'No unobstructed canvas pixel picked the actual Picture House')
      await page.mouse.click(point.x, point.y)
      await verifyTheaterAndBack()
      console.log('A camera ray picked the Picture House entrance and the canvas click opened the theater.')
    }

    await page.goto(exterior + '&panel=cinema', { waitUntil: 'commit' })
    await verifyTheaterAndBack()
    console.log('The direct cinema link opened the theater and removed the redirect on Back.')

    await page.goto(originalEarth, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction((id) => {
      const { world, controls } = window.player ?? {}
      const placed = world?.moglob?.placed
      const anchor = placed?.anchorOf(id)
      if (!window.ready || world?.body !== 'earth' || world.mirror?.on || !anchor) return false
      const target = controls.target
      const scale = world.globe.scale
      return Math.hypot(target.x / scale - anchor[0], target.z / scale - anchor[2]) < 6
    }, house.id, { polling, timeout })
    assert.equal(await button.count(), 0, 'The entrance button must stay hidden on Earth')
    await previews.waitFor({ state: 'hidden' })
    const earthPlacement = await page.evaluate((id) => {
      const { instances, states } = window.player.world.moglob.placed
      return { exists: instances.has(id), state: states.get(id)?.state }
    }, house.id)
    assert.deepEqual(earthPlacement, { exists: false, state: 'away' }, 'The Picture House must stay off Earth')
    assert.deepEqual(errors, [], 'The app and theater should produce no page errors')
    console.log('The Picture House stayed away at the same South Dock anchor on Earth.')
  }
  assert.deepEqual(globeVideos, [], 'The globe should not request video files')
} finally {
  await browser.close()
}
