// Does Ana pick apples in the built app? node scripts/ana-pick-check.mjs [app folder] [--apples 12] [--out <picture>]
// The old link #orchard opens the place; the clock is stepped by hand, so a slow machine changes nothing. Two pictures: the start and the end (WebGPU in software).
// Good: no fall, no error, numbers finite, and at least half of the apples (a coarse limit: the record of the skill is docs/people-body/orchard-pick.md).
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const args = process.argv.slice(2), flag = (name, or) => { const i = args.indexOf('--' + name); return i < 0 ? or : args.splice(i, 2)[1] }
const apples = +flag('apples', 12), out = flag('out', null), root = resolve(args[0] || 'app'), origin = 'https://pick.test'
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f))
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), errors = []
  page.setDefaultTimeout(240000)
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)) })
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) { errors.push('missing ' + url.href.slice(0, 180)); return route.abort() } return route.fulfill({ path }) })
  await page.addInitScript(() => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 0.5; p.paused = true; cancelAnimationFrame(p.loop) } }) })
  await page.goto(origin + '/index.html?offscreen&renderer=webgpu#orchard')
  await page.waitForFunction(() => (window.ready && player.world.atlas?.ana?.state?.name === 'pick') || !document.querySelector('#error').hidden)
  const check = async () => { const err = await page.locator('#error').evaluate((el) => (el.hidden ? null : el.textContent)); assert.ok(!err, err + '\n' + errors.join('\n')); assert.deepEqual(errors, []) }
  await check(); await page.evaluate(() => player.stage.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)))
  const hash = await page.evaluate(() => location.hash); console.log('address', hash); assert.match(hash, /do=pick/); assert.match(hash, /place=orchard/)
  const draw = async () => { await page.evaluate(() => { player.last = null; player.stillFrame = null; player.frame(performance.now()) }); await page.waitForFunction(() => !player.stage.busy && !player.stage.pending); await check() }
  await draw()
  // One result for each apple: the end of the try. dropped: she had it, and it fell from her hand before she let go.
  const seen = await page.evaluate((n) => { const pick = player.world.atlas.ana.state, list = []; let was = '', t = 0, dropped = 0, held = false
    while (list.length < n && t < n * 25) { player.world.step(1 / 30); t += 1 / 30; const { phase, at, state } = pick.trial; if (phase !== was) { if (phase === 'won' || phase === 'lost') list.push([phase, at]); held = false; was = phase } const fell = pick.says === 'She had it, and it fell'; if (fell && !held) dropped++; held = fell
      if (pick.fallen || !state.every(Number.isFinite)) return { list, dropped, t, fallen: true } }
    return { list, dropped, t: Math.round(t), fallen: false } }, apples)
  console.log(JSON.stringify(seen)); assert.ok(!seen.fallen, 'she fell, or a number is not finite'); assert.equal(seen.list.length, apples, 'too few tries')
  const has = seen.list.filter(([x]) => x === 'won').length; console.log(`${has} of ${apples} apples`); assert.ok(has >= apples / 2, 'too few apples')
  await draw(); if (out) await page.screenshot({ path: out }); console.log('passed')
} finally { await browser.close() }
