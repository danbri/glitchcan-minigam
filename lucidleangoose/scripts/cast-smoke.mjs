// Check both studies with the local Pages files. No network or WebGPU.
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (!/^\/[a-zIV-]+\.(html|png|svg|json|js)$/.test(path)) return route.abort()
    return route.fulfill({
      path: fileURLToPath(new URL('../docs/studies/05-figures' + path, import.meta.url)),
    })
  })
  for (const width of [390, 1160]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('https://lucid.test/ape-bones.html')
    await page.click('#reference')
    assert.equal(await page.locator('#support tbody tr').count(), 4)
    assert.equal(await page.locator('#support tbody tr:last-child td:last-child').textContent(), '46.4%')
    assert.equal(await page.textContent('#rise'), '24.5 cm')
    assert.equal(await page.textContent('#index-value'), '116.00')
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: '/tmp/ape-bones-' + width + '.png', fullPage: true })
    await page.click('#current')
    assert.equal(await page.textContent('#rise'), '0.0 cm')
    await page.locator('#index').press('Home')
    assert.equal(await page.textContent('#rise'), '28.7 cm')
    await page.goto('https://lucid.test/ape-bones.html#balance')
    await page.waitForSelector('#balance button:enabled')
    assert.equal(await page.textContent('#before'), '0.0 N')
    assert.equal(await page.textContent('#after'), '83.6 N')
    assert.match(await page.textContent('#diagnosis'), /139 steps.*96 ms/)
    await page.locator('#balance').screenshot({ path: '/tmp/balance-' + width + '.png' })
    for (const hz of [60, 72, 90])
      for (const side of [1, -1]) {
        await page.click('[data-hz="' + hz + '"]')
        await page.click('[data-side="' + side + '"]')
        const note = await page.textContent('#diagnosis')
        assert.ok(note.includes(side === 1 ? 'right hand' : 'left hand'))
        assert.ok(
          note.includes(hz === 90 ? (side === 1 ? '139 steps' : '103 steps') : 'above the cutoff'),
        )
        assert.ok(parseFloat(await page.textContent('#after')) > 80)
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    await page.goto('https://lucid.test/ape-bones.html#braking')
    await page.waitForSelector('#grid button')
    await page.locator('#braking').screenshot({ path: '/tmp/braking-' + width + '.png' })
    for (const [speed, count] of [
      [1.1, 17],
      [1.5, 20],
      [1.9, 15],
    ]) {
      await page.click('[data-speed="' + speed + '"]')
      for (const rule of ['fixed', 'short']) {
        await page.click('[data-rule="' + rule + '"]')
        assert.equal(await page.locator('#grid button').count(), 24)
        assert.equal(await page.locator('#grid [data-ok="true"]').count(), rule === 'fixed' ? 0 : count)
        await page.locator('#grid button').first().click()
        const first = await page.getAttribute('#feet', 'aria-label')
        await page.locator('#grid button').last().click()
        assert.notEqual(await page.getAttribute('#feet', 'aria-label'), first)
        assert.match(await page.textContent('#outcome'), /90 Hz · left hand/)
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    }
    await page.goto('https://lucid.test/ape-bones.html#hip')
    const hips = page.locator('#hip img')
    assert.equal(await hips.count(), 2)
    await hips.evaluateAll((images) => Promise.all(images.map((image) => image.decode())))
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.locator('#hip').screenshot({ path: '/tmp/hip-' + width + '.png' })
    await page.goto('https://lucid.test/shadows.html')
    await page.waitForFunction(() => document.querySelector('main').style.getPropertyValue('--cast'))
    await page.screenshot({ path: '/tmp/shadows-' + width + '.png', fullPage: true })
    await page.click('#trace')
    for (const light of ['front', 'side', 'turn']) {
      await page.click('[data-light="' + light + '"]')
      for (const layer of ['skeleton', 'muscle', 'fat', 'surface']) {
        await page.click('[data-layer="' + layer + '"]')
        await page.waitForFunction(
          (file) =>
            document.querySelector('main').classList.contains('lit') === !file.includes('skeleton') &&
            document.querySelector('#sheet').href.endsWith(file),
          'shadow-' + layer + '-' + light + '.png',
        )
        assert.equal(await page.isDisabled('#trace'), layer === 'skeleton')
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    }
    await page.screenshot({ path: '/tmp/shadows-trace-' + width + '.png', fullPage: true })
    await page.reload()
    await page.waitForSelector('main.lit')
    assert.equal(await page.getAttribute('#sheet', 'href'), 'shadow-surface-turn.png')
    await page.goto('https://lucid.test/shadows.html#reply')
    const stage = page.locator('#stage')
    const ready = (ids) => page.waitForSelector('#stage[data-cast="' + ids + '"]')
    await ready('VII,V')
    await page.locator('#reply').screenshot({ path: '/tmp/duet-' + width + '.png' })
    assert.equal(await stage.getAttribute('data-poses'), '48,0')
    await page.click('#swap')
    assert.equal(await stage.getAttribute('data-poses'), '0,48')
    const link = await page.locator('#still').evaluate((a) => a.href)
    await page.goto(link)
    await ready('VII,V')
    assert.equal(await stage.getAttribute('data-poses'), '0,48')
    assert.equal(await page.inputValue('#clock'), '140')
    await page.click('#sync')
    const [a, b] = (await stage.getAttribute('data-poses')).split(',')
    assert.equal(a, b)
    assert.ok(+a > 0 && +a < 48)
    await page.click('#play')
    await page.waitForFunction(
      () =>
        document.querySelector('#clock').valueAsNumber > 155 &&
        document.querySelector('#play').textContent === 'Pause',
    )
    assert.equal(await page.locator('#still').isVisible(), false)
    await page.locator('#clock').press('Home')
    assert.equal(await page.textContent('#play'), 'Play')
    assert.equal(await stage.getAttribute('data-poses'), '0,0')
    await page.locator('#clock').press('End')
    assert.equal(await stage.getAttribute('data-poses'), '0,0')
    await page.selectOption('#right', 'I')
    await ready('VII,I')
    for (const id of ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']) {
      await page.selectOption('#left', id)
      await ready(id + ',I')
    }
    await page.evaluate(() => {
      const target = document.querySelector('#right')
      for (const value of ['II', 'IV', 'VII']) {
        target.value = value
        target.dispatchEvent(new Event('change'))
      }
    })
    await ready('VIII,VII')
    await page.click('#reply .caption a[href^="?cast="]')
    await ready('I,II')
    assert.equal(await page.inputValue('#clock'), '80')
    assert.equal(await page.getAttribute('#sync', 'aria-pressed'), 'true')
    assert.equal(await stage.getAttribute('data-poses'), '0,0')
    await page.locator('#reply').screenshot({ path: '/tmp/duet-compare-' + width + '.png' })
    await page.goto('https://lucid.test/shadows.html?cast=XXX,V&tick=999#reply')
    await ready('VII,V')
    assert.equal(await stage.getAttribute('data-poses'), '48,0')
    assert.equal(await page.locator('#still').isVisible(), true)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    console.log(
      width,
      'Crumb index, 6 force pairs, 6 braking grids, 12 sheets, trace, reload, 8 moving shadows',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
