// CHROMIUM=/usr/bin/chromium node scripts/picture-house-smoke.mjs [--out /workspace/venue-shots]
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { films, studies } from './study-downloads.mjs'
import { studies as programmeStudies } from './picture-house/programme.mjs'

const { values: { out } } = parseArgs({ options: { out: { type: 'string' } } })
const root = fileURLToPath(new URL('../', import.meta.url))
if (out) mkdirSync(out, { recursive: true })
const theater = '/docs/studies/picture-house/'
const zip = 'lucid-goose-films.zip'
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const files = new Map(films.map(({ page, file, name }) => [name, new URL(file, new URL(page, studies))]))
files.set(zip, new URL(`picture-house/${zip}`, studies))
const tour = 'South-Dock-Picture-House.mp4'
files.set(tour, new URL('picture-house/south-dock.mp4', studies))
files.set('plate-both-4.jpg', new URL('05-figures/plate-both-4.jpg', studies))

const server = await createServer({
  configFile: false, root, optimizeDeps: { noDiscovery: true },
  server: { host: '127.0.0.1', port: 0 },
})
let browser
try {
  await server.listen()
  const origin = new URL(server.resolvedUrls.local[0]).origin
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
  })
  const context = await browser.newContext({ viewport: { width: 1180, height: 760 }, acceptDownloads: true, reducedMotion: 'reduce' })
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.fulfill({ status: 404, body: 'Missing smoke fixture' })
    // Send media through HTTP for native range requests and browser downloads.
    if (/\.(mp4|zip)$/.test(url.pathname)) return route.continue()
    let file = join(root, decodeURIComponent(url.pathname))
    if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) file = join(file, 'index.html')
    if (existsSync(file)) return route.fulfill({ path: file })
    return route.fulfill({ status: 404, body: 'Missing smoke fixture' })
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => {
    if (/shader error|GL_INVALID|failed to compile/i.test(msg.text())) errors.push(msg.text())
  })
  const el = selector => page.locator(selector)
  const visible = selector => el(selector).waitFor({ state: 'visible' })
  const hidden = selector => el(selector).waitFor({ state: 'hidden' })
  const shot = name => out && page.screenshot({ path: join(out, `picture-house-${name}.png`) })

  async function download(link, expectedNames) {
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
    const name = download.suggestedFilename()
    assert.ok(expectedNames.includes(name), `Unexpected download ${name}`)
    assert.equal(sha256(await readFile(await download.path())), sha256(await readFile(files.get(name))), name)
    return name
  }

  async function filter(name) {
    await el(`#filters [data-filter="${name}"]`).click()
    await visible(`#filters [data-filter="${name}"][aria-pressed="true"]`)
    assert.equal(await el('#filters [aria-pressed="true"]').count(), 1)
  }

  await page.goto(origin + theater, { waitUntil: 'domcontentloaded' })
  await visible('#enter')
  await visible('#view[data-projection="poster"]')
  await shot('arrival')
  if (out) {
    const clean = await page.addStyleTag({ content: '#house > :not(canvas){visibility:hidden}' })
    await page.screenshot({ type: 'jpeg', quality: 92, path: join(out, 'pier.jpg') })
    await clean.evaluate(node => node.remove())
  }
  await el('#enter').click()
  await visible('#onstage')
  await visible('#view[data-projection="film"]')
  await visible('#toggle:text-is("Pause")')
  await page.waitForTimeout(500)
  const seatedFilm = await el('#mp4').getAttribute('download')
  assert.equal(seatedFilm, 'figures-reply.mp4')
  assert.match(await el('#billing').textContent(), /^Film 01 \/ 10 ·/)
  await shot('seated')
  await el('#toggle').click()
  await visible('#toggle:text-is("Play")')
  await el('#toggle').click()
  await visible('#toggle:text-is("Pause")')
  await el('#screen').click()
  await visible('#viewer[open] #project > video[controls]')
  await download(el('#source'), [seatedFilm])
  await el('#back').click()
  await hidden('#viewer')
  await visible('#programme')

  await filter('films')
  const saves = el('#programme .row .save')
  assert.equal(await saves.count(), films.length)
  const names = films.map(({ name }) => name)
  const downloaded = []
  for (const link of await saves.all()) downloaded.push(await download(link, names))
  assert.deepEqual(downloaded.sort(), names.sort())
  await download(el('#programme .zip'), [zip])
  console.log('Verified all programme downloads and the viewer film against local SHA-256 hashes.')

  await filter('lab')
  await el('#list .row').first().waitFor({ state: 'visible' })
  await download(el('#list .save'), [tour])
  console.log('The lab notes download the walkthrough with the original bytes.')
  await filter('studies')
  const firstStudy = el('#list .row').first()
  assert.match(await firstStudy.innerText(), /Taking turns/)
  await firstStudy.getByRole('button', { name: /Taking turns/ }).click()
  await visible('#viewer[open] #project > iframe')
  await page.frameLocator('#project > iframe').getByRole('heading', { name: 'Taking turns', exact: true }).waitFor()
  await el('#exit').click()
  await hidden('#viewer')
  await visible('#onstage')
  const projected = new Set([seatedFilm])
  for (let n = 1; n < films.length; ++n) {
    await el('#next').click()
    await visible('#view[data-projection="film"]')
    await visible('#toggle:text-is("Pause")')
    projected.add(await el('#mp4').getAttribute('download'))
  }
  assert.deepEqual([...projected].sort(), names)
  assert.match(await el('#billing').textContent(), /^Film 10 \/ 10 ·/)
  console.log('All', films.length, 'films reached the WebGL screen.')
  await el('#leave').click()
  await visible('#arrival')
  await hidden('#onstage')

  await page.setViewportSize({ width: 390, height: 844 })
  await shot('pier-narrow')
  await el('#enter').click()
  await visible('#view[data-projection="film"]')
  await shot('seat-narrow')
  await el('#leave').click()
  await el('#explore').click()
  await visible('#programme')
  const bounds = await el('#programme').boundingBox()
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 391, 'Programme fits the narrow viewport')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await shot('programme-narrow')
  await el('#list .row').getByRole('button', { name: /Night delivery/ }).click()
  const delivery = page.frameLocator('#project > iframe')
  await delivery.locator('canvas[data-view=quay]').waitFor()
  await delivery.locator('#throw:enabled').waitFor()
  await page.keyboard.press('Space')
  await delivery.locator('#pips .hit,#pips .miss').first().waitFor()
  await shot('delivery-3d')
  await el('#back').click()
  await visible('#programme')
  await page.keyboard.press('Escape')
  await hidden('#programme')
  await page.addInitScript(() => {
    const create = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : create.call(this, type, ...args)
    }
  })
  await page.reload()
  await hidden('#view')
  await el('#enter').click()
  await visible('#project video')
  await el('#back').click()
  await el('#list .row').getByRole('button', { name: /The other hand/ }).click()
  await visible('#project video')
  await visible('#study')
  assert.ok(await page.evaluate(() => document.querySelector('#viewer').scrollWidth <= innerWidth))
  await el('#study').click()
  await hidden('#study')
  const replay = page.frameLocator('#project > iframe')
  await replay.locator('#frame:enabled').waitFor()
  assert.equal(await replay.locator('#pressure').textContent(), '0 N')
  await replay.locator('[data-key=refit]').click()
  assert.equal(await replay.locator('#pressure').textContent(), '1601 N')
  await download(replay.locator('#film'), ['Crumb-the-other-hand.mp4'])
  await shot('study-narrow')
  await el('#back').click()
  await visible('#programme')
  await el('#list .row').getByRole('button', { name: /The last step/ }).click()
  await visible('#project video')
  await el('#study').click()
  await replay.locator('#frame:enabled').waitFor()
  assert.equal(await replay.locator('#firstValue').textContent(), '68 cm · 0 N')
  await download(replay.locator('#film'), ['Crumb-the-last-step.mp4'])
  await shot('swing-narrow')
  await el('#back').click()
  await visible('#programme')
  await el('#list .row').getByRole('button', { name: /Forty-six millimetres/ }).click()
  await visible('#project video')
  await el('#study').click()
  await replay.locator('#frame:enabled').waitFor()
  assert.match(await replay.locator('#desc').textContent(), /46.2 mm.*2.0 mm/)
  await download(replay.locator('#film'), ['Crumb-forty-six-millimetres.mp4'])
  await shot('grip-narrow')
  await el('#back').click()
  await visible('#programme')
  await el('#list .row').getByRole('button', { name: /The weight of a hand/ }).click()
  await visible('#project video[src="../05-figures/shift.mp4"]')
  await download(el('#source'), ['Crumb-the-weight-of-a-hand.mp4'])
  await el('#study').click()
  await visible('#project iframe[src="../05-figures/plate.html"]')
  await replay.getByRole('heading', { name: 'Taking the weight', exact: true }).waitFor()
  await download(replay.locator('#shiftFilm'), ['Crumb-the-weight-of-a-hand.mp4'])
  await el('#back').click()
  await visible('#programme')
  await el('#list .row').getByRole('button', { name: /Through the floor/ }).click()
  await visible('#project video[src="../05-figures/press.mp4"]')
  await download(el('#source'), ['Crumb-through-the-floor.mp4'])
  await el('#study').click()
  await visible('#project iframe[src="../05-figures/press.html"]')
  await replay.getByRole('heading', { name: 'Through the floor', exact: true }).waitFor()
  await download(replay.locator('#pressFilm'), ['Crumb-through-the-floor.mp4'])
  await el('#back').click()
  await visible('#programme')
  await filter('studies')
  assert.equal(await el('#list .row').count(), programmeStudies.filter(s => s.id).length)
  await el('#list .row').getByRole('button', { name: /Night delivery/ }).click()
  await visible('#project iframe[src="../05-figures/delivery.html"]')
  await replay.getByRole('heading', { name: 'Night delivery', exact: true }).waitFor()
  await replay.locator('canvas[data-view=silhouette]').waitFor()
  await replay.locator('#throw').click()
  await replay.locator('#pips .hit,#pips .miss').first().waitFor()
  await shot('delivery-narrow')
  await el('#back').click()
  await hidden('#viewer')
  await visible('#programme')
  await el('#list .row').getByRole('button', { name: /Through the floor/ }).click()
  await visible('#project iframe[src="../05-figures/press.html"]')
  await el('#back').click()
  await visible('#programme')
  await el('#list .row').getByRole('button', { name: /Taking the weight/ }).click()
  await replay.locator('#results tr').first().waitFor()
  assert.equal(await replay.locator('#loaded').textContent(), '3 loaded pads')
  await shot('plate-narrow')
  await download(replay.locator('#download'), ['plate-both-4.jpg'])
  await replay.locator('.steps button').nth(1).click()
  assert.equal(await replay.locator('#total').textContent(), '2,972 N')
  await replay.locator('[data-take=original]').click()
  assert.equal(await replay.locator('#total').textContent(), '0 N')
  assert.deepEqual(errors, [], 'Uncaught errors in the Picture House')
  console.log('Verified playback, programme filters, the first study, and the 390 px layout.')
} finally {
  await browser?.close()
  await server.close()
}
