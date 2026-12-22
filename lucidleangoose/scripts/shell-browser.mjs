// Smoke-test the live controls at multiple sizes without submitting frames.
// The corresponding WebGPU suites exercise real rendered frames and audio.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(process.env.SITE_ROOT || 'dist')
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
const mobile = { width: 390, height: 712 }
const sizes = [
  [320, 620],
  [355, 610],
  [390, 712],
  [428, 840],
  [602, 360],
  [670, 350],
  [740, 388],
  [885, 640],
  [960, 670],
  [1150, 740],
  [1440, 900],
]
const failures = []
try {
  const page = await browser.newPage({ viewport: mobile, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(30000)
  page.on('pageerror', (e) => {
    console.error(e)
    failures.push(e.message)
  })
  const origin = 'https://lg.test'
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const name = decodeURIComponent(u.pathname.slice(1))
    const data =
      (u.origin === origin || u.origin === 'https://danbri.github.io') && name.startsWith('londat/')
    const dir = data
      ? resolve(process.env.LONDAT_DIR || '/workspace/londat')
      : u.origin === 'https://moglob.github.io'
        ? resolve(process.env.MOGLOB_DIR || '/workspace/moglob')
        : u.origin === origin
          ? root
          : null
    if (!dir) return r.abort()
    const path = resolve(dir, data ? name.slice('londat/'.length) : name || 'index.html')
    if (!path.startsWith(dir + sep) || !existsSync(path)) return r.abort()
    return r.fulfill({ path, headers: { 'Access-Control-Allow-Origin': origin } })
  })
  if (process.env.HEADSET === '1')
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'xr', {
        value: { requestSession() {}, isSessionSupported: async () => true },
      })
    })
  await page.addInitScript(() => {
    let current
    Object.defineProperty(window, 'player', {
      get: () => current,
      set(p) {
        current = p
        p.frame = () => {}
      },
    })
  })
  async function wait() {
    await page.waitForFunction(
      () =>
        !document.querySelector('#error').hidden ||
        (window.ready && player.world && player.world !== window.prior),
      null,
      { timeout: 60000 },
    )
    if (await page.isVisible('#error')) throw Error(await page.textContent('#error'))
    await page.evaluate(async () => {
      player.afterFrame(0, player)
      window.prior = player.world
      await document.fonts.ready
    })
  }
  async function inspect(route) {
    if (route === 'expedition') {
      await page.waitForSelector('#titan-city #leave')
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        for (const id of ['#leave', '#tier', '#fps', '#gateGo', '#gateQuiet']) {
          const rect = await page.locator('#titan-city ' + id).boundingBox()
          assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= width + 1, id + ' overflow')
        }
      }
      await page.setViewportSize(mobile)
      await page.tap('#titan-city #leave')
      await page.waitForSelector('#worlds button')
      console.log(route, 'checked')
      return
    }
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      if (process.env.HEADSET === '1')
        assert.equal(await page.isVisible(route === 'rookstorm' ? '#rook-xr' : '#world-xr'), true)
      const problems = await page.evaluate(() => {
        const problems = []
        const box = (el) => el.getBoundingClientRect()
        const visible = (el) => el.offsetHeight > 0
        const selector = '#scene-header button, #scene-footer button, #sources-osm a, #rook-towers'
        for (const el of [...document.querySelectorAll(selector)].filter(visible)) {
          const rect = box(el)
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
          if (
            !el.contains(hit) ||
            rect.x < 0 ||
            rect.right > innerWidth + 0.5 ||
            rect.bottom > innerHeight + 0.5 ||
            rect.top < 0
          )
            problems.push([
              el.id || el.textContent,
              Math.round(rect.left),
              Math.round(rect.right),
              hit?.id,
            ])
        }
        for (const sel of [
          '#scene-picker',
          '#play',
          '#frame-view',
          '#settings',
          '#lucid',
          '#lite-toggle',
        ])
          if (!visible(document.querySelector(sel))) problems.push('missing ' + sel)
        if (visible(document.querySelector('#meter')) !== document.querySelector('#counter').checked)
          problems.push('frame counter disagrees with Settings')
        const title = document.querySelector('h1')
        if (visible(title) && title.scrollWidth > title.clientWidth + 1)
          problems.push('title clipped ' + title.clientWidth + '/' + title.scrollWidth)
        if (box(document.querySelector('.brand')).right > box(document.querySelector('.tools')).left)
          problems.push('logo overlap')
        if (document.documentElement.scrollWidth > innerWidth) problems.push('overflow')
        return problems
      })
      if (problems.length) {
        console.log(route, width, JSON.stringify(problems))
        failures.push({ route, width, problems })
      }
      if (process.env.SHOTS && [320, 390, 670, 885, 1440].includes(width))
        await page.screenshot({ path: '/tmp/layout-' + route + '-' + width + '.png' })
    }
    await page.setViewportSize(mobile)
    assert.equal(
      await page.isVisible('#scene-sound'),
      ['dragon', 'donkey', 'rookstorm', 'patrol', 'titancity'].includes(route),
      route,
    )
    assert.equal(await page.locator('button[id$="-sound"]:visible:not(#scene-sound)').count(), 0)
    if (['london', 'fox', 'gull', 'crumble', 'patrol'].includes(route))
      assert.ok(await page.isVisible('#patrol-view'), route + ' camera')
    await page.tap('#frame-view')
    assert.equal(await page.isVisible('#scene-header'), false)
    await page.touchscreen.tap(180, 260)
    await page.waitForSelector('#scene-header')
    assert.equal(await page.isVisible('#scene-picker'), true)
    console.log(route, 'checked')
  }
  await page.goto(origin + '/?offscreen&quality=lite#dragon')
  await wait()
  const routes = await page
    .locator('#worlds img')
    .evaluateAll((imgs) => imgs.map((img) => img.src.split('/').pop().split('.')[0]))
  assert.equal(routes.length, 16)
  await inspect('dragon')
  for (const id of ['layers', 'settings']) {
    await page.tap('#' + id)
    const openPanel = page.locator(id === 'layers' ? '#layerPanel' : '#settingsPanel')
    const rect = await openPanel.boundingBox()
    assert.equal(rect.x, 0)
    assert.equal(rect.width, mobile.width)
    await openPanel.locator('[data-close]').tap()
  }
  await page.click('#play')
  await page.click('#scene-picker')
  assert.ok(
    await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#worlds button')].map((b) =>
        b.getBoundingClientRect(),
      )
      return cards.every((r, i) => cards.slice(i + 1).every((s) => s.left > r.right || s.top > r.bottom))
    }),
  )
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Bramble')
  await page.keyboard.press('Escape')
  assert.ok(await page.evaluate(() => player.paused && !player.suspended))
  await page.click('#play')
  for (const [i, route] of routes.entries()) {
    if (route === 'dragon') continue
    if (!(await page.isVisible('#worlds'))) await page.tap('#scene-picker')
    await page.locator('#worlds button').nth(i).tap()
    await wait()
    assert.equal(await page.evaluate(() => location.hash), '#' + route)
    await inspect(route)
  }
  for (const route of ['fox', 'gull', 'crumble', 'patrol']) {
    await page.evaluate((route) => {
      location.hash = route === 'patrol' ? 'moglob?view=squibb' : route
    }, route)
    await wait()
    if (route === 'patrol') {
      // Streaming attaches the patrol and its controls after the map is ready.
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
    }
    await inspect(route)
    const menu = route === 'patrol' ? '#flightMenu' : '#wharf-menu'
    await page.tap(route === 'patrol' ? '#flight-jump' : '#wharf-explore')
    assert.ok(await page.isVisible(menu))
    await page.tap(menu + ' [data-close]')
    assert.ok(await page.isHidden(menu))
  }
  assert.equal(failures.length, 0)
  console.log('Passed', sizes.length, 'viewport sizes across', routes.length + 4, 'routes')
} finally {
  await browser.close()
}
