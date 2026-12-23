// Opens #ana with every task in a site and checks that the page shows that task. Run it on the built app before a push and on the live site after it.
//   node scripts/ana-live.mjs app                                                            a folder
//   node scripts/ana-live.mjs https://danbri.github.io/glitchcan-minigam/lucidleangoose/app  the live site (files through curl)
// CAPTURE=folder: a picture of each task. Skill: rummage.
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { promisify } from 'node:util'
import { chromium } from 'playwright'
const site = process.argv[2] ?? 'app', live = site.startsWith('https://'), base = live ? site.replace(/\/$/, '') : 'https://app.test', run = promisify(execFile)
const KIND = { js: 'text/javascript', html: 'text/html', css: 'text/css', wasm: 'application/wasm', json: 'application/json', jpg: 'image/jpeg', svg: 'image/svg+xml' }
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const seen = new Map(), wrong = []
const fetched = (url) => { if (!seen.has(url)) seen.set(url, run('curl', ['-sSf', '--retry', '3', url], { encoding: 'buffer', maxBuffer: 1e8 }).then((r) => r.stdout)); return seen.get(url) }
try {
  for (const [name, text, button = name] of [['push', /Standing/], ['dance', /Waits|Dances|Listens/], ['hands', /Hands/], ['face', /Relaxed/], ['bin', /Standing|Reaching/], ['juggle', /No task/, 'push']]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript((scale) => { let now; Object.defineProperty(window, 'player', { get: () => now, set(p) { now = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } }) }, +(process.env.SCALE || 0.35)) // the software GPU is slow
    await page.route('**/*', async (r) => {
      const url = r.request().url().split(/[?#]/)[0], path = decodeURIComponent(new URL(url).pathname), contentType = KIND[path.split('.').pop()] ?? 'application/octet-stream'
      if (!url.startsWith(base)) return r.abort()
      if (live) return fetched(url).then((body) => r.fulfill({ body, contentType: path.endsWith('/') ? 'text/html' : contentType }), () => r.abort())
      const file = resolve(site, '.' + path); return existsSync(file) ? r.fulfill({ path: file, contentType }) : r.abort()
    })
    try {
      await page.goto(base + '/index.html?offscreen&renderer=webgpu#ana?do=' + name)
      await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden, null, { timeout: 240000 })
      await page.evaluate(() => { player.stillFrame = null; player.frame(performance.now()) }); await page.waitForFunction(() => document.querySelector('#place').textContent, null, { timeout: 60000 })
      await page.waitForFunction(() => !player.stage.busy && !player.stage.pending); await page.waitForTimeout(1500)
      const drawn = (await page.screenshot({ clip: { x: 80, y: 80, width: 260, height: 440 } })).length // bytes of the PNG: an empty picture has less than 10 000
      const got = await page.evaluate(() => ({ task: player.world.atlas.ana.state.name, says: document.querySelector('#place').textContent, pressed: document.querySelector('#ana-tasks [aria-pressed=true]')?.dataset.task, address: location.hash }))
      const ok = got.task === button && got.pressed === button && text.test(got.says) && !errors.length && drawn > 25000
      console.log(ok ? 'ok ' : 'NOT', name, JSON.stringify({ ...got, drawn }), errors.join(' ')); if (!ok) wrong.push(name)
      if (process.env.CAPTURE) await page.screenshot({ path: resolve(process.env.CAPTURE, name + '.png') })
    } catch (e) { console.log('NOT', name, e.message.split('\n')[0], errors.join(' '), await page.evaluate(() => document.querySelector('#error')?.textContent).catch(() => '')); wrong.push(name) }
    await page.close()
  }
} finally { await browser.close() }
if (wrong.length) { console.log('WRONG: ' + wrong.join(', ')); process.exit(1) }
console.log('ALL TASKS OK')
