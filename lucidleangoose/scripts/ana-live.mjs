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
let plain
const fetched = (url) => { if (!seen.has(url)) seen.set(url, run('curl', ['-sSf', '--retry', '3', url], { encoding: 'buffer', maxBuffer: 1e8 }).then((r) => r.stdout)); return seen.get(url) }
async function prepare(page) {
  await page.addInitScript((scale) => { let now; Object.defineProperty(window, 'player', { get: () => now, set(p) { now = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } }) }, +(process.env.SCALE || 0.35)) // the software GPU is slow
  await page.route('**/*', async (r) => {
    const url = r.request().url().split(/[?#]/)[0], path = decodeURIComponent(new URL(url).pathname), contentType = KIND[path.split('.').pop()] ?? 'application/octet-stream'
    if (!url.startsWith(base)) return r.abort()
    if (live) return fetched(url).then((body) => r.fulfill({ body, contentType: path.endsWith('/') ? 'text/html' : contentType }), () => r.abort())
    const file = resolve(site, '.' + path); return existsSync(file) ? r.fulfill({ path: file, contentType }) : r.abort()
  })
}
try {
  for (const [name, text, button = name] of [['push', /Standing/], ['dance', /Waits|Dances|Listens/], ['hands', /Hands/], ['face', /Relaxed/], ['speak', /Ready to speak/], ['bin', /Standing|Reaching/], ['juggle', /No task/, 'push'], ['push&comp=P.ana.hair:c0~main@person.finish', /Standing/, 'push']]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), errors = []
    page.setDefaultTimeout(180000)
    page.on('pageerror', (e) => errors.push(e.message))
    await prepare(page)
    try {
      await page.goto(base + '/index.html?offscreen&renderer=webgpu#ana?do=' + name)
      await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden, null, { timeout: 240000 })
      // Three pictures: the pipelines of the layer nodes compile after the first one.
      for (let i = 0; i < 3; i++) { await page.evaluate(() => { player.last = null; player.stillFrame = null; player.frame(performance.now()) }); await page.waitForFunction(() => !player.stage.busy && !player.stage.pending); await page.waitForTimeout(1200) }
      await page.waitForFunction(() => document.querySelector('#place').textContent, null, { timeout: 60000 })
      const shot = await page.screenshot({ clip: { x: 80, y: 80, width: 260, height: 440 } }), drawn = shot.length // bytes of the PNG: an empty picture has less than 10 000
      const got = await page.evaluate(() => ({ task: player.world.atlas.ana.state.name, says: player.world.atlas.notice ?? document.querySelector('#place').textContent, /* the page shows a notice for 8 s only */ pressed: document.querySelector('#ana-tasks [aria-pressed=true]')?.dataset.task, address: location.hash }))
      const ok = got.task === button && got.pressed === button && text.test(got.says) && !errors.length && drawn > 25000
      console.log(ok ? 'ok ' : 'NOT', name, JSON.stringify({ ...got, drawn }), errors.join(' ')); if (!ok) wrong.push(name)
      if (name === 'push') plain = shot
      if (name.includes('comp=')) { // the layer nodes: without hair the picture is different, most of all at the head
        const changed = await page.evaluate(async (two) => {
          const [a, b] = await Promise.all(two.map(async (d) => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(d), (c) => c.charCodeAt(0))])), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height) }))
          let head = 0, rest = 0; for (let k = 0; k < a.data.length; k += 4) if (Math.abs(a.data[k] - b.data[k]) + Math.abs(a.data[k + 1] - b.data[k + 1]) > 40) (k / 4 / a.width < a.height * 0.28 ? head++ : rest++); return { head, rest }
        }, [plain, shot].map((x) => x.toString('base64')))
        const fine = changed.head > 500 && changed.head > changed.rest; console.log(fine ? 'ok ' : 'NOT', 'hair away: changed picture points', JSON.stringify(changed)); if (!fine) wrong.push('hair')
      }
      if (process.env.CAPTURE) await page.screenshot({ path: resolve(process.env.CAPTURE, name.replace(/&.*/, '-no-hair') + '.png') })
      if (name === 'push' || name.includes('comp=')) for (const next of name === 'push' ? ['dance', 'bin', 'push'] : ['bin']) { // a tap goes to the task and changes the address
        await page.tap(`[data-task=${next}]`); await page.waitForFunction((t) => document.querySelector('#ana-tasks [aria-pressed=true]')?.dataset.task === t, next)
        const at = await page.evaluate(() => [player.world.atlas.ana.state.name, location.hash]), fine = at[0] === next && at[1].includes('do=' + next) && (name === 'push' || at[1].includes('hair')); console.log(fine ? 'ok ' : 'NOT', 'tap', next, at.join(' ')); if (!fine) wrong.push('tap ' + next)
      }
    } catch (e) { console.log('NOT', name, e.message.split('\n')[0], errors.join(' '), await page.evaluate(() => document.querySelector('#error')?.textContent).catch(() => '')); wrong.push(name) }
    await page.close()
  }
  // The orchard uses her head and the same frame of worlds: it opens and draws.
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), errors = []
  page.setDefaultTimeout(240000); page.on('pageerror', (e) => errors.push(e.message)); await prepare(page)
  await page.goto(base + '/index.html?offscreen&renderer=webgpu#orchard'); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  for (let i = 0; i < 2; i++) { await page.evaluate(() => { player.last = null; player.stillFrame = null; player.frame(performance.now()) }); await page.waitForFunction(() => !player.stage.busy && !player.stage.pending); await page.waitForTimeout(1200) }
  const drawn = (await page.screenshot({ clip: { x: 80, y: 80, width: 260, height: 440 } })).length, fine = drawn > 25000 && !errors.length && (await page.evaluate(() => document.querySelector('#error').hidden))
  if (process.env.CAPTURE) await page.screenshot({ path: resolve(process.env.CAPTURE, 'orchard.png') })
  console.log(fine ? 'ok ' : 'NOT', 'orchard', drawn, errors.join(' ')); if (!fine) wrong.push('orchard')
} finally { await browser.close() }
if (wrong.length) { console.log('WRONG: ' + wrong.join(', ')); process.exit(1) }
console.log('ALL TASKS OK')
