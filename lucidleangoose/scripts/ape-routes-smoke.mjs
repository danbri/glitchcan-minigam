// Serve only the Pages files used by the tendon viewer.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  const dir = 'docs/studies/05-figures/'
  const entry = 'https://lucid.test/glitchcan-minigam/lucidleangoose/' + dir + 'tendons.html'
  const allowed = [
    'src/engine/characters/hinge-tendon.js',
    dir + 'tendons.html',
    dir + 'tendons.js',
    dir + 'ape-routes.json',
  ]
  await page.route('**/*', (route) => {
    const file = new URL(route.request().url()).pathname.replace(
      '/glitchcan-minigam/lucidleangoose/',
      '',
    )
    if (!allowed.includes(file)) return route.abort()
    return route.fulfill({ path: fileURLToPath(new URL('../' + file, import.meta.url)) })
  })
  for (const width of [390, 1160]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(entry)
    await page.waitForSelector('#frame:enabled', { timeout: 4500 })
    assert.equal(await page.locator('#counts tr').count(), 3)
    const screenshot = (tag) =>
      page.screenshot({ path: '/tmp/tendons-' + tag + '-' + width + '.png', fullPage: true })
    await screenshot('knee')
    const mm = (id) => page.locator(id).evaluate((el) => parseFloat(el.textContent.replace('−', '-')))
    assert.ok((await mm('#straight')) < 0)
    assert.ok((await mm('#guided')) > 39)
    await page.locator('#frame').press('Home')
    await page.click('#play')
    await page.waitForFunction(() => document.querySelector('#frame').valueAsNumber > 6)
    assert.equal(await page.textContent('#play'), 'Pause')
    await page.locator('#frame').press('End')
    assert.equal(await page.textContent('#play'), 'Play')
    assert.equal(await page.inputValue('#frame'), '215')
    for (const key of ['vas', 'ffl', 'fex']) {
      await page.click('[data-part="' + key + '"]')
      for (const speed of ['0', '0.8', '1.1', '1.5', '1.9', '2.45', '3.1']) {
        await page.selectOption('#speed', speed)
        for (const take of ['L60', 'L72', 'L90', 'R60', 'R90', 'R72']) {
          await page.selectOption('#take', take)
          assert.equal(await page.getAttribute('#frame', 'max'), String(Number(take.slice(1)) * 3 - 1))
          assert.ok((await mm('#guided')) > 0)
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
          assert.doesNotMatch(await page.getAttribute('#route', 'd'), /NaN|undefined/)
        }
      }
      const i = await page.inputValue('#frame')
      await page.locator('#frame').press('Home')
      await page.click('#worst')
      assert.equal(await page.inputValue('#frame'), i)
      if (key === 'ffl') {
        assert.equal(await page.getAttribute('#flag', 'data-beyond'), 'true')
        assert.equal(i, '175')
        await screenshot('wrist')
        const link = await page.getAttribute('#pin', 'href')
        await page.goto(entry + link)
        await page.waitForSelector('#frame:enabled')
        assert.equal(await page.inputValue('#frame'), i)
        assert.equal(await page.inputValue('#speed'), '3.1')
        assert.equal(await page.getAttribute('[data-part=ffl]', 'aria-pressed'), 'true')
      }
    }
    for (let j = 0; j < 3; j++) {
      await page.locator('#counts a').nth(j).click()
      await page.waitForSelector('#frame:enabled')
      assert.ok((await mm('#straight')) < 0 && (await mm('#guided')) > 0)
    }
    assert.equal(await page.inputValue('#take'), 'L90')
    assert.equal(await page.inputValue('#frame'), '79')
    await screenshot('back')
    await page.goto(entry + '?part=constructor&frame=999&speed=25&take=invalid')
    await page.waitForSelector('#frame:enabled')
    assert.equal(await page.inputValue('#speed'), '1.5')
    assert.equal(await page.inputValue('#take'), 'R72')
    assert.equal(await page.getAttribute('[data-part=vas]', 'aria-pressed'), 'true')
    console.log(width, '126 replays, play, scrub, weak frames, links, fallback')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
