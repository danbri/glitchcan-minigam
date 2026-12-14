// Production build on real browser WebGPU. Exercise the shadow-root host,
// GPU frame loop, city tools, story state, navigation and repeated teardown.
import { chromium } from 'playwright'
import { resolve, sep } from 'node:path'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const root = resolve(process.env.SITE_ROOT ?? 'dist')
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
const page = await browser.newPage({
  viewport: { width: 390, height: 780 },
  hasTouch: true,
  isMobile: true,
})
page.setDefaultTimeout(120000)
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
page.on('pageerror', (e) => errors.push(e.stack?.slice(0, 360)))
const origin = 'https://lg.test'
await page.route('**/*', (r) => {
  const u = new URL(r.request().url())
  const file = resolve(root, decodeURIComponent(u.pathname.slice(1) || 'index.html'))
  if (u.origin !== origin || !file.startsWith(root + sep) || !existsSync(file)) {
    errors.push('Unexpected asset ' + u.pathname)
    return r.abort()
  }
  return r.fulfill({ path: file })
})
const shot = async (tag) => page.screenshot({ path: '/tmp/expedition-' + tag + '.png' })
async function frames(count = 3) {
  const before = await page.evaluate(() => window.lucidGoose?.titan?.frames || 0)
  await page.waitForFunction(
    (n) =>
      window.lucidGoose?.titan?.frames >= n ||
      window.lucidGoose?.titan?.status === 'error' ||
      !document.querySelector('#error').hidden,
    before + count,
  )
  const info = await page.evaluate(() => [
    document.querySelector('#error').textContent,
    window.player.world?.expedition?.error,
    window.lucidGoose?.titan?.status,
  ])
  assert.equal(info[2], 'running', JSON.stringify(info))
}
try {
  await page.goto(origin + '/#expedition?graphics=' + (process.env.TIER || 'compact'))
  await frames()
  const info = await page.evaluate(() => {
    const api = lucidGoose.titan
    return [api.call('find_places').places.length, api.places().length, api.tour.length, api.renderer]
  })
  console.log('Places, addresses, tour legs, tier', info)
  assert.deepEqual(info.slice(0, 3), [24, 54, 16])
  await shot('gate')
  await page.tap('#titan-city #gateQuiet')
  await page.tap('#titan-city #introSkipBtn')
  await page.waitForSelector('#titan-city #taleChoices button')
  await page.tap('#titan-city #taleClose')
  await page.evaluate(() => {
    lucidGoose.titan.jump('conway_corner')
    lucidGoose.titan.call('set_time', { time: 'night' })
  })
  await frames(9)
  await shot('city')
  await page.tap('#titan-city #bMenu')
  await page.waitForSelector('#titan-city .drawer.open')
  await shot('menu')
  const stops = await page.evaluate(() => {
    const api = lucidGoose.titan
    const destinations = api.call('find_places').places
    const poses = [...api.places(), ...destinations.filter((d) => d.kind === 'space')].map(({ id }) =>
      api.jump(id),
    )
    api.jump('rings')
    return poses
  })
  assert.equal(stops.length, 65)
  for (const stop of stops) assert.ok(stop.place && stop.id && ['space', 'visit'].includes(stop.mode))
  console.log('Synchronous navigation checked', stops.length, 'city and space cameras')
  await frames()
  await shot('rings')
  await page.evaluate(() => {
    lucidGoose.titan.jump('street_3')
    document.querySelector('#titan-city').shadowRoot.querySelector('#bTale').click()
  })
  await page.waitForSelector('#titan-city #taleChoices button')
  await shot('story')
  console.log(
    'Story',
    await page
      .locator('#titan-city #taleText')
      .innerText()
      .then((s) => s.slice(0, 92)),
  )
  await page.tap('#titan-city #taleClose')
  console.log('Leaving city')
  await page.tap('#titan-city #leave')
  await page.tap('#worlds button[aria-label="Squibb"]')
  await page.waitForFunction(
    () => window.ready && !document.getElementById('titan-city') && !window.lucidGoose?.titan,
  )
  console.log('Opening layers')
  await page.tap('#layers')
  console.log('Exports', await page.locator('#exports').innerText())
  const bake = page
    .locator('#exports button')
    .filter({ hasText: /Bake splats/ })
    .first()
  console.log('Converting', await bake.textContent())
  await bake.click()
  await page.waitForFunction(
    () => location.hash === '#splats?view=bake' && window.ready && player.world?.studio,
  )
  console.log('Baked', await page.evaluate(() => player.world.studio.toDocument().assets[0].name))
  await page.evaluate(() => (location.hash = 'expedition?place=orbit'))
  await frames()
  await page.evaluate(() => (location.hash = 'rig'))
  await page.waitForFunction(
    () => window.ready && !document.getElementById('titan-city') && !window.lucidGoose?.titan,
  )
  assert.deepEqual(errors, [])
  console.log('Titan and studio lifecycle passed')
} finally {
  if (errors.length) console.error(errors.slice(0, 6))
  await browser.close()
}
