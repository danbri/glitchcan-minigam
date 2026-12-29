// Checks a standalone snapshot of Ana (snapshots/README.md) at the address that it will have on the site: she draws, Say makes sound, the layer Muscles opens, she speaks
// with it, nothing is missing (404) and the page has no error. Pictures at 390 x 844. Only the folder of the snapshot is served, so a file from outside is a 404.
//   node scripts/ana-snapshot-check.mjs <folder of the snapshot> <folder for pictures>
// Software WebGPU: the speed says nothing about a phone. SCALE=1: pictures in full size (slow).
import { createReadStream, mkdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { basename, extname, join, normalize, resolve } from 'node:path'
import { chromium } from 'playwright'
const folder = resolve(process.argv[2]), out = resolve(process.argv[3]), UNDER = '/glitchcan-minigam/lucidleangoose/snapshots/' + basename(folder) + '/'
mkdirSync(out, { recursive: true })
const KIND = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.woff2': 'font/woff2' }
const missing = new Set(), wrong = [], check = (name, ok, more = '') => { console.log(ok ? 'ok ' : 'NOT', name, more); if (!ok) wrong.push(name) }
const server = createServer((q, r) => {
  let path = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (path.endsWith('/')) path += 'index.html'
  try { if (!path.startsWith(UNDER)) throw 0; const f = join(folder, path.slice(UNDER.length)); if (!statSync(f).isFile()) throw 0; r.setHeader('Content-Type', KIND[extname(f)] ?? 'application/octet-stream'); createReadStream(f).pipe(r) } catch { missing.add(path); r.statusCode = 404; r.end() }
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const base = `http://127.0.0.1:${server.address().port}${UNDER}`
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const errors = [], asked = [], QUERY = '?offscreen&renderer=webgpu' // software WebGPU stops when it draws to the canvas of the page
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); page.setDefaultTimeout(240000)
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text())); page.on('request', (q) => { if (/ana-face-muscles/.test(q.url())) asked.push(q.url()); if (!q.url().startsWith(base) && /^http/.test(q.url())) missing.add('outside: ' + q.url()) })
  await page.addInitScript((scale) => {
    // The page draws only when this script asks for a picture. All sound also goes to a meter.
    let now; Object.defineProperty(window, 'player', { get: () => now, set(p) { now = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } })
    const connect = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...more) { if (to === this.context.destination) { window.meter = new AnalyserNode(this.context, { fftSize: 32768 }); connect.call(this, meter) } return connect.call(this, to, ...more) }
    window.draw = async (n = 1) => { for (let i = 0; i < n; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); await player.stage.device.queue.onSubmittedWorkDone(); while (player.stage.busy || player.stage.pending) await new Promise((d) => setTimeout(d, 30)) } }
    window.settle = async (n = 6) => { for (let i = 0; i < n; i++) { await draw(1); await player.world.atlas.layersReady?.(); await new Promise((d) => setTimeout(d, 250)) } await draw(2) }
  }, +(process.env.SCALE || 0.5))
  const picture = (name) => page.screenshot({ path: join(out, name + '.png') })
  const hear = async () => { // the loudest sound and the widest jaw of three seconds or less
    let loud = 0, jaw = 0
    for (let i = 0; i < 60 && !(loud > 0.01 && jaw > 0.05); i++) { await page.waitForTimeout(50); const [l, m] = await page.evaluate(() => { const a = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(a); const s = player.world.atlas.ana; s.advance(1 / 60); return [Math.sqrt(a.reduce((x, v) => x + v * v, 0) / a.length), s.state.mood.mouth?.jaw ?? 0] }); loud = Math.max(loud, l); jaw = Math.max(jaw, m) }
    return { ok: loud > 0.01 && jaw > 0.05, rms: +loud.toFixed(3), jaw: +jaw.toFixed(3) }
  }
  const until = (text) => page.waitForFunction((t) => new RegExp(t).test(player.world.atlas.ana.state.says), text, { polling: 50 })
  await page.goto(base + QUERY + '#ana?do=speak&view=face'); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  await page.evaluate(() => settle(3)); await picture('1-speak')
  check('she draws, the task is Speak', await page.evaluate(() => window.ready && document.querySelector('#error').hidden && player.world.atlas.ana.state.name === 'speak' && player.world.atlas.ana.state.links.length === 49 * 12), await page.title())
  await page.tap('#ana-say'); await until('Speaking|not|Tap'); const first = await hear(); check('Say makes sound and moves the jaw', first.ok, JSON.stringify(first)); await page.evaluate(() => draw(1)); await picture('2-speaking'); await until('Ready')
  // The layers as a person opens them: the button Anatomy, then the button Muscles in the list.
  const tapOn = async (find) => { const at = await page.evaluateHandle(find); const e = at.asElement(); if (!e) return false; await e.tap(); return true }
  check('the button Anatomy', await tapOn(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Anatomy' && b.offsetParent))); await page.evaluate(() => settle(2)); await picture('3-list')
  check('the file of the face muscles is not loaded before its layer is open', !asked.length, asked.join(' '))
  check('the list has a button Muscles', await tapOn(() => [...document.querySelectorAll('.person-quick [value]')].find((b) => /muscle/i.test(b.value + b.textContent) && b.offsetParent)))
  await page.evaluate(() => settle(6)); await picture('4-muscles-list')
  const layers = await page.evaluate(() => lucidGoose.compositor.person('ana').filter((l) => l.clear > 0).map((l) => l.id + ':' + l.state)); check('the layer Muscles is drawn, the skin is not', layers.some((l) => /^muscles:(live|part)/.test(l)) && !layers.some((l) => l.startsWith('skin:')), layers.join(' '))
  check('the muscles of the face are drawn; eyes and bones stay', asked.length === 1 && await page.evaluate(() => !!player.world.atlas.ana.layers.faceMuscles?.painted) && ['eyes', 'bones'].every((k) => layers.some((l) => l.startsWith(k + ':'))), await page.evaluate(() => player.world.atlas.stats.layersError ?? ''))
  check('the list names them', await tapOn(() => [...document.querySelectorAll('.person-parts')].find((b) => /Face and jaw/.test(b.textContent)))); const names = await page.evaluate(() => { const l = [...document.querySelectorAll('.person-part')]; l[8]?.scrollIntoView(); return l.map((r) => r.textContent.trim()) }); check('25 names', names.length === 25, names.join('; ')); await picture('4b-muscle-names')
  const hash = await page.evaluate(() => location.hash); console.log('    address now', hash)
  // The muscles of the voice: the button Voice gives the side view with her near half cut away; the link opens it again; they move while she speaks.
  check('the list has a button Voice', await tapOn(() => [...document.querySelectorAll('.person-quick [value]')].find((b) => b.value === 'Voice' && b.offsetParent))); await page.evaluate(() => settle(6)); await picture('7-voice-list')
  const side = await page.evaluate(() => { const a = player.world.atlas, on = lucidGoose.compositor.person('ana').filter((l) => l.clear > 0).map((l) => l.id); return { painted: !!a.ana.layers.voiceMuscles?.painted, view: a.view, absent: ['voice', 'airway', 'bones', 'muscles'].filter((k) => !on.includes(k)).join(' '), error: a.stats.layersError ?? '' } }); check('the muscles of the voice are drawn from the side', side.painted && side.view === 'voice' && !side.absent && !side.error, JSON.stringify(side))
  check('the list names them', await tapOn(() => [...document.querySelectorAll('.person-parts')].find((b) => /Tongue, palate/.test(b.textContent)))); const said = await page.evaluate(() => { const l = [...document.querySelectorAll('.person-part')].map((r) => r.textContent.trim()); return l.filter((t) => /tongue|palate|larynx|vocal|mouth \(mylo/i.test(t)) }); check('names of the voice', said.length >= 14, said.join('; ')); await picture('7b-voice-names')
  const link = await page.evaluate(() => location.hash); console.log('    address of the voice', link)
  // The same address in a new page, as a person who gets the link.
  await page.goto('about:blank'); await page.goto(base + QUERY + hash.replace(/view=\w+/, 'view=face')); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden); await page.evaluate(() => settle(6)); await picture('5-muscles')
  await page.tap('#ana-say'); await until('Speaking|not|Tap'); const again = await hear(); check('the link to the muscles opens, and she speaks there', again.ok, JSON.stringify(again)); await page.evaluate(() => draw(1)); await picture('6-muscles-speaking')
  await page.goto('about:blank'); await page.goto(base + QUERY + link); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden); await page.evaluate(() => settle(6)); await picture('8-voice')
  await page.tap('#ana-say'); await until('Speaking|not|Tap'); const moves = await page.evaluate(async () => { const { ana } = player.world.atlas, f = ana.layers.voiceMuscles, low = [9, 9, 9, 9], high = [-9, -9, -9, -9]; for (let i = 0; i < 50; i++) { await new Promise((d) => setTimeout(d, 40)); ana.advance(1 / 60); f.update(ana.state.voice, [0, 0], {}); const p = f.pose; [p.top[4][1], p.velum, p.stretch, p.open].forEach((v, k) => { low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v) }) } return Object.fromEntries(['back of the tongue, cm', 'soft palate', 'pitch', 'folds open'].map((n, k) => [n, +(high[k] - low[k]).toFixed(2)])) })
  check('the link to the voice opens, and tongue, soft palate, pitch and folds move while she speaks', Object.values(moves).every((v) => v > 0.1), 'range: ' + JSON.stringify(moves)); await page.evaluate(() => draw(1)); await picture('9-voice-speaking')
} catch (e) { check('the whole run', false, e.message) } finally { await browser.close(); server.close() }
check('no file is missing', !missing.size, [...missing].join(' ')); check('no error in the page', !errors.length, errors.join(' | '))
console.log(wrong.length ? 'NOT: ' + wrong.join(', ') : 'all ok'); process.exitCode = wrong.length ? 1 : 0
