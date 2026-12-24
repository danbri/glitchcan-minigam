// Does Ana dance in the built app as in the numbers of the practice? node scripts/ana-dance-check.mjs [app folder] [--song 102] [--style 0] [--seconds 10] [--out <folder for pictures and numbers>]
// 1: the first picture of #ana?do=dance holds her head and both feet. 2: a fixed song goes to her ears without a loudspeaker; numbers for each second. 3: the music stops. 4: one push.
// The clock is stepped by hand, so a slow machine changes nothing. Only step 1 and the end of 2 draw a picture (WebGPU in software).
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const args = process.argv.slice(2), flag = (name, or) => { const i = args.indexOf('--' + name); return i < 0 ? or : args.splice(i, 2)[1] }
const song = +flag('song', 102), style = +flag('style', 0), seconds = +flag('seconds', 10), out = flag('out', null), root = resolve(args[0] || 'app'), origin = 'https://ana.test'
if (out) mkdirSync(out, { recursive: true })
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f))
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), errors = []
  page.setDefaultTimeout(180000)
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 400)) })
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) { errors.push('missing ' + url.href.slice(0, 180)); return route.abort() } return route.fulfill({ path }) })
  await page.addInitScript(() => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 0.5; p.paused = true; cancelAnimationFrame(p.loop) } }) })
  await page.goto(origin + '/index.html?offscreen&renderer=webgpu#ana?do=dance')
  await page.waitForFunction(() => (window.ready && player.world.atlas?.ana?.state?.name === 'dance' && document.querySelector('#ana-play')) || !document.querySelector('#error').hidden)
  const check = async () => { const err = await page.locator('#error').evaluate((el) => (el.hidden ? null : el.textContent)); assert.ok(!err, err + '\n' + errors.join('\n')); assert.deepEqual(errors, []) }
  await check(); await page.evaluate(() => player.stage.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)))
  const draw = async (name) => { await page.evaluate(() => { player.last = null; player.stillFrame = null; player.frame(performance.now()) }); await page.waitForFunction(() => !player.stage.busy && !player.stage.pending); await check(); if (out) await page.screenshot({ path: resolve(out, name + '.png') }) }
  const read = () => page.evaluate(() => { const a = player.world.atlas.ana, d = a.state, l = d.links, b = [...l.subarray(0, 3)], f = [...l.subarray(192, 195)], r = (v) => Math.round(v * 1000) / 1000
    return { says: d.says, fallen: d.fallen, hips: b.map(r), head: f.map(r), lean: r(Math.atan2(Math.hypot(f[0] - b[0], f[2] - b[2]), f[1] - b[1]) * 57.2958), heading: r(a.heading), feet: d.contacts.length, load: r(d.contacts.reduce((s, x) => s + x[3], 0)), hears: r(d.beat.speed * 60), sure: r(d.beat.sure), finite: l.every(Number.isFinite) } })
  // The view fits itself to the panels while the first picture is drawn, so the second one is what a person sees.
  await draw('dance-first'); await draw('dance-first')
  // The top of her hair and the lowest parts of both feet, in the picture and clear of the panels that cover it.
  const frame = await page.evaluate(() => { const a = player.world.atlas.ana, r = player.canvas.getBoundingClientRect(), y = (p) => { const v = player.camera.position.clone().set(...p).project(player.camera); return (r.top + (0.5 - v.y * 0.5) * r.height) / innerHeight }, f = a.pivot('face'), free = player.world.atlas.free ?? { top: 0, bottom: 1 }
    return { top: y([f[0], f[1] + 0.17, f[2]]), feet: Math.max(...[12, 15].map((b) => { const p = a.point(b, [0, 0, 0]); return y([p[0], 0, p[2]]) })), ankles: [12, 15].map((b) => a.point(b, [0, 0, 0]).map((v) => Math.round(v * 100) / 100)), free } })
  console.log('first picture', JSON.stringify(frame)); assert.ok(Number.isFinite(frame.top) && Number.isFinite(frame.feet) && frame.ankles.every((p) => p[1] < 0.2) && frame.top > frame.free.top && frame.feet < frame.free.bottom, 'head and feet are not in the free part of the picture')
  const seen = [], feed = (secs) => page.evaluate((s) => player.world.atlas.ana.state.feed(s), secs)
  const bpm = await page.evaluate(([n, k]) => { const s = player.world.atlas.ana.state.sound; s.wanted = n; s.style = k; return s.tempo }, [song, style])
  for (let t = 1; t <= seconds; t++) { const h = await feed(1), row = { t, ...(await read()), bpm: Math.round(h.bpm) }; seen.push(row); console.log(JSON.stringify(row)); assert.ok(row.finite && !row.fallen, 'fell or not finite at ' + t + ' s') }
  assert.ok(new Set(seen.map((r) => r.head.join())).size > seconds / 2, 'the numbers do not move'); await draw('dance-' + seconds)
  await page.evaluate(() => { const d = player.world.atlas.ana.state, s = d.sound; d.fed = false; s.kept = s.make; s.make = (n) => [new Float32Array(n)] })
  await feed(5); const stop = await read(); console.log('5 s after the music stopped', JSON.stringify(stop)); assert.ok(!stop.fallen, 'fell when the music stopped')
  await page.evaluate(() => { const s = player.world.atlas.ana.state.sound; s.make = s.kept }); await feed(3)
  await page.evaluate(() => player.world.atlas.ana.state.push(14, [1, 0.3])); await feed(4); const push = await read(); console.log('4 s after a push of 14', JSON.stringify(push))
  await draw('dance-pushed'); if (out) writeFileSync(resolve(out, 'dance.json'), JSON.stringify({ song, style, bpm, frame, seen, stop, push }, null, 1))
  assert.ok(!push.fallen, 'fell after the push'); console.log('passed')
} finally { await browser.close() }
