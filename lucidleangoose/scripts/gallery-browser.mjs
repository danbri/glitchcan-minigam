import { chromium } from 'playwright'
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { strict as assert } from 'node:assert'
import { catalog } from '../src/catalog.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-webgpu',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
  ],
})
const offline = process.env.OFFLINE
const root = fileURLToPath(new URL('../dist', import.meta.url))
const captures = process.env.CAPTURES
if (captures) mkdirSync(captures, { recursive: true })
const failures = []
try {
  const page = await browser.newPage({ viewport: { width: 1040, height: 704 } })
  page.setDefaultTimeout(45000)
  page.on('pageerror', (e) => {
    failures.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      failures.push(m.text().slice(0, 512))
      console.error(m.text().slice(0, 512))
    }
  })
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url())
    if (url.origin !== 'https://meridian.test' || (offline && url.pathname !== '/')) {
      failures.push('Unexpected request ' + url.pathname.slice(0, 120))
      return r.abort()
    }
    return r.fulfill({
      path: offline ? offline : root + (url.pathname === '/' ? '/index.html' : url.pathname),
    })
  })
  const capture = async (name) => {
    if (captures) await page.screenshot({ path: captures + '/' + name + '.png' })
  }
  const waitFor = async (title) => {
    await page.waitForFunction(
      (t) =>
        window.ready &&
        document.querySelector('#loading').hidden &&
        document.querySelector('h1').textContent === t,
      title,
    )
    assert.deepEqual(failures, [])
  }
  const openGallery = async () => {
    await page.click('#lucid')
    await page.fill('#lucid-search', '')
  }
  await page.goto('https://meridian.test/#lucid/physics/chunky-walk?flow=/defs/foot')
  await page.waitForSelector('#lucid-source-dialog[open]')
  assert.equal(await page.inputValue('#lucid-flow-node'), '/defs/foot')
  await page.click('[aria-label="Close source"]')
  await page.waitForFunction(() => location.hash === '#lucid/physics/chunky-walk')
  await page.goto('https://meridian.test/#lucid')
  await page.waitForSelector('#lucid-gallery[open]')
  const cards = page.locator('#lucid-grid button')
  assert.equal(await cards.count(), catalog.length)
  await page.evaluate(() =>
    Promise.all(
      [...document.querySelectorAll('#lucid-grid img')].map((i) => {
        i.loading = 'eager'
        return i.decode()
      }),
    ),
  )
  await capture('library')
  await page.fill('#lucid-search', 'whale')
  assert.equal(await page.locator('#lucid-grid button:visible').count(), 3)
  await page.click('[data-path="ablation/whale-parametric-v3.json"]')
  await waitFor('Humpback Whale')
  await page.click('#play')
  await page.click('#lucid-toggle')
  const number = page.locator('[data-param=bodyLength] input[type=number]')
  await number.fill('15')
  await number.blur()
  const length = () => page.evaluate(() => player.world.objects.get('sdf').lucidState.values.bodyLength)
  assert.equal(await length(), 15)
  await capture('edit')
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#lucid-export')])
  const buffer = readFileSync(await download.path())
  assert.equal(JSON.parse(buffer).params.bodyLength.value, 15)
  await page.click('#lucid-reset')
  assert.equal(await length(), 12)
  await page.setInputFiles('#asset', { name: 'test-whale.json', mimeType: 'application/json', buffer })
  await waitFor('test-whale.json')
  assert.equal(await length(), 15)
  await openGallery()
  await page.click('[data-path="ships/cobra-mk3.json"]')
  await waitFor('Cobra Mk III')
  assert.equal(await page.inputValue('#lucid-variant'), 'fit')
  await capture('ship')
  await page.selectOption('#lucid-variant', 'original')
  await page.waitForFunction(
    () => window.ready && !player.world.objects.get('sdf').lucidDocument.meridianAdjustment,
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await openGallery()
  await capture('mobile')
  await page.selectOption('#lucid-category', { label: 'Physics' })
  await page.click('[data-path="physics/chunky-walk.json"]')
  await waitFor('Chunky Walk')
  await page.click('#lucid-toggle')
  await capture('gait')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.click('#lucid-source')
  const source = page.locator('#lucid-code')
  const text = await source.inputValue()
  assert.ok(text.includes('(rig') && text.includes('(physics'))
  const pre = page.locator('#lucid-source-pre')
  assert.ok(await pre.isVisible())
  assert.ok(await source.isHidden())
  assert.ok((await pre.locator('[data-literal]').count()) > 0)
  const jump = page.locator('#lucid-source-jump')
  await capture('source-mobile')
  await jump.selectOption('Definitions/foot')
  assert.ok(await pre.evaluate((el) => el.scrollTop > 0))
  await page.click('#lucid-source-back')
  assert.equal(await pre.evaluate((el) => el.scrollTop), 0)
  await jump.selectOption('Parameters/walkSpeed')
  const literal = pre.locator('[data-path="/scene/params/walkSpeed/value"]')
  const { x, y, width, height } = await literal.boundingBox()
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2, y + height / 2 - 80, { steps: 4 })
  await page.mouse.up()
  const changed = await literal.textContent()
  assert.ok(+changed > 2 && +changed <= 6)
  assert.equal(await source.inputValue(), await pre.textContent())
  await literal.click()
  assert.equal(
    await source.evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd)),
    changed,
  )
  await page.click('#lucid-source-edit')
  await page.click('[aria-label="Revert source"]')
  assert.equal(await pre.textContent(), text)
  await page.click('#lucid-flow-tab')
  await page.selectOption('#lucid-flow-node', '/defs/foot')
  assert.equal(await page.locator('.outputs .lf-link').count(), 4)
  await capture('flow-mobile')
  await page.locator('.outputs .lf-link').first().click()
  assert.equal(await page.inputValue('#lucid-flow-node'), '/root/children/1/child')
  await page.setViewportSize({ width: 1040, height: 704 })
  await page.selectOption('#lucid-flow-node', '/rig/phase/gait/followers/footFL_lift')
  await capture('flow')
  await page.click('#lucid-sexpr-tab')
  await page.click('#lucid-source-edit')
  await source.fill(text.slice(0, -1))
  await page.click('#lucid-apply')
  assert.ok(await page.textContent('#lucid-source-error'))
  await source.fill(text.replace('(walkSpeed :value 2 ', '(walkSpeed :value 3.5 '))
  await page.click('#lucid-json-tab')
  assert.equal(JSON.parse(await source.inputValue()).params.walkSpeed.value, 3.5)
  await page.click('#lucid-sexpr-tab')
  await capture('source')
  const [sexpr] = await Promise.all([page.waitForEvent('download'), page.click('#lucid-sexpr-download')])
  const saved = readFileSync(await sexpr.path())
  assert.equal(sexpr.suggestedFilename(), 'chunky-walk-edited.sexpr')
  await page.click('#lucid-apply')
  await page.waitForSelector('#lucid-source-dialog', { state: 'hidden' })
  const readSpeed = () =>
    page.evaluate(() => player.world.objects.get('sdf').lucidState.params.walkSpeed)
  assert.equal(await readSpeed(), 3.5)
  await page.setInputFiles('#asset', { name: 'check.sexpr', mimeType: 'text/plain', buffer: saved })
  await waitFor('check.sexpr')
  assert.equal(await readSpeed(), 3.5)
  await openGallery()
  await page.click('[data-path="physics/chunky-walk.json"]')
  await waitFor('Chunky Walk')
  await page.keyboard.press('ArrowRight')
  const index = catalog.findIndex((e) => e.path === 'physics/chunky-walk.json')
  await waitFor(catalog[index + 1].title)
  await page.click('#scene-picker')
  await page.locator('#scene-library #worlds').getByRole('button', { name: 'Pip', exact: true }).click()
  await waitFor('Pip')
  assert.ok(await page.locator('#lucid-toggle').isHidden())
  assert.deepEqual(failures, [])
  console.log(
    'Gallery, 72 thumbnails, sliders, Flow traversal, S-expression edit and round trip, export and reimport, original/adjusted versions, mobile, navigation and exit passed',
  )
} finally {
  await browser.close()
}
