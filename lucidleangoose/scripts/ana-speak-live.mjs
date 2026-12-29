// Opens #ana?do=speak in software WebGPU, taps Say and checks: the voice is loaded from geckopeach/, the sound is not silent, the mouth moves, Stop and another task free the audio,
// and without the files of the voice she says so. Then pictures of an open vowel, a shut M and a round OO, and the time of the page against do=face. Run it on a build:
//   npx vite build --outDir <site>/lucidleangoose/app; ln -s <repository>/geckopeach <site>/geckopeach; node scripts/ana-speak-live.mjs <site> [folder for pictures]
// Software WebGPU: the speed says nothing about a phone. Record: docs/ana-speaks-20261224.md.
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright'
const [site, out] = process.argv.slice(2), KIND = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain' }
const server = createServer((q, r) => { const f = join(site, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); try { if (!statSync(f).isFile()) throw 0; r.setHeader('Content-Type', KIND[extname(f)] ?? 'application/octet-stream'); createReadStream(f).pipe(r) } catch { r.statusCode = 404; r.end() } })
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const base = `http://127.0.0.1:${server.address().port}/lucidleangoose/app/index.html`, wrong = [], check = (name, ok, more = '') => { console.log(ok ? 'ok ' : 'NOT', name, more); if (!ok) wrong.push(name) }
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
async function open(hash, { voice = true, wide = false } = {}) {
  const page = await browser.newPage(wide ? { viewport: { width: 1100, height: 760 } } : { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }), errors = []
  page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message)); if (!voice) await page.route('**/geckopeach/**', (r) => r.abort())
  await page.addInitScript((scale) => {
    // The page draws only when this script asks for a picture. All sound also goes to a meter.
    let now; Object.defineProperty(window, 'player', { get: () => now, set(p) { now = p; p.scale = scale; p.paused = true; cancelAnimationFrame(p.loop) } })
    window.contexts = []; const A = window.AudioContext; window.AudioContext = class extends A { constructor(o) { super(o); contexts.push(this) } }
    const connect = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...more) { if (to === this.context.destination) { window.meter = new AnalyserNode(this.context, { fftSize: 32768 }); connect.call(this, meter) } return connect.call(this, to, ...more) }
    window.draw = async (n = 1) => { for (let i = 0; i < n; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); await player.stage.device.queue.onSubmittedWorkDone(); while (player.stage.busy || player.stage.pending) await new Promise((d) => setTimeout(d, 30)) } }
  }, +(process.env.SCALE || 0.5))
  await page.goto(base + '?offscreen&renderer=webgpu' + hash); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  await page.evaluate(() => draw(3)); return { page, errors }
}
const state = (page) => page.evaluate(() => { const s = player.world.atlas.ana.state; s.advance(0); return { says: s.says, label: document.querySelector('#ana-say')?.textContent, audio: contexts.map((c) => c.state), mouth: s.mood.mouth, hash: location.hash } })
const until = (page, says) => page.waitForFunction((t) => new RegExp(t).test(player.world.atlas.ana.state.says), says, { polling: 100 })
try {
  const { page, errors } = await open('#ana?do=speak&view=face&say=' + encodeURIComponent('Ma, who moved the moon, papa?'))
  const at0 = await state(page); check('before the tap: no sound, the text of the address', at0.says === 'Ready to speak' && !at0.audio.length && (await page.inputValue('#ana-text')) === 'Ma, who moved the moon, papa?', at0.says)
  if (out) await page.screenshot({ path: join(out, 'page.png') })
  await page.tap('#ana-say'); await until(page, 'Speaking|not|Tap'); let loud = 0, moved = 0
  for (let i = 0; i < 80 && !(loud > 0.01 && moved > 0.05); i++) { await page.waitForTimeout(100); const [l, m] = await page.evaluate(() => { const a = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(a); const s = player.world.atlas.ana.state; player.world.atlas.ana.advance(1 / 60); return [Math.sqrt(a.reduce((x, v) => x + v * v, 0) / a.length), s.mood.mouth?.jaw ?? 0] }); loud = Math.max(loud, l); moved = Math.max(moved, m) }
  check('the sound is not silent and the jaw moves', loud > 0.01 && moved > 0.05, JSON.stringify({ rms: +loud.toFixed(3), jaw: +moved.toFixed(3) }))
  await until(page, 'Ready'); const end = await state(page); check('at the end: the audio is free, the reflexes have the mouth', end.audio.every((a) => a === 'closed') && !end.mouth, JSON.stringify(end))

  // Exact moments: the clock of the sound is set by hand; all the rest is the page.
  await page.evaluate(async () => {
    const { Geckospeach: G } = await import(new URL('../../geckopeach/geckospeach.js', document.baseURI).href), real = performance.now.bind(performance); let more = 0; performance.now = () => real() + more
    const heard = G.prototype.heard; let voice = null, fixed = null; G.prototype.heard = function () { voice = this; return fixed ?? heard.call(this) }
    window.hold = (label, nth = 0) => { // go through the score to the middle of this sound
      const ana = player.world.atlas.ana, p = voice.heardLast, s = p.score.segments.filter((x) => x.p === label)[nth], to = s.t0 + (s.t1 - s.t0) * 0.55
      for (let t = Math.max(0, to - 0.8); t < to; t += 1 / 60) { fixed = p.start + 0.011 + t; more += 1000 / 60; ana.advance(1 / 60) } return { label, to, mouth: ana.state.mood.mouth, sounds: p.score.segments.map((x) => x.p).join(' ') }
    }
    window.voiceReady = () => { player.world.atlas.ana.advance(0); return !!voice?.heardLast && voice.heardLast.start >= 0 }; window.loose = () => { fixed = null }
  })
  await page.tap('#ana-say'); await until(page, 'Speaking'); await page.waitForFunction(() => voiceReady(), null, { polling: 30 }); await page.evaluate(() => contexts.at(-1).suspend())
  for (const [name, label, nth] of [['open', 'AA', 0], ['shut', 'M', 1], ['round', 'UW', 1]]) {
    const got = await page.evaluate(async ([label, nth]) => { const h = hold(label, nth); await draw(1); return h }, [label, nth]); console.log('   ', name, JSON.stringify(got))
    if (out) await page.screenshot({ path: join(out, name + '.png') })
  }
  await page.tap('#ana-say'); const off = await state(page); check('Stop frees the audio', off.audio.every((a) => a === 'closed') && !off.mouth && off.says === 'Ready to speak', JSON.stringify(off)); await page.evaluate(() => loose())
  await page.tap('#ana-say'); await until(page, 'Speaking'); await page.evaluate(() => player.world.atlas.choose('face')); check('another task frees the audio, and the address forgets the text', await page.evaluate(() => contexts.every((c) => c.state === 'closed') && !location.hash.includes('say=')))
  // advance(0): no time goes on, so it is the rules for the mouth and little more.
  const cost = await page.evaluate(async () => { // the work of the page for one picture without drawing: solver, face, mouth
    const mean = () => { const t = performance.now(); for (let i = 0; i < 60; i++) player.world.atlas.ana.advance(1 / 60); return +((performance.now() - t) / 60).toFixed(2) }, a = [], b = [], still = () => { const t = performance.now(); for (let i = 0; i < 300; i++) player.world.atlas.ana.state.advance(0); return +((performance.now() - t) / 300).toFixed(3) }, rules = {}
    mean(); for (let k = 0; k < 3; k++) { a.push(mean()); await new Promise((d) => setTimeout(d, 50)) }
    rules.face = still(); await player.world.atlas.choose('speak'); const s = player.world.atlas.ana.state, w = s.settings.find((x) => x.id === 'text'); w.set('The people in the big blue house keep a map of the moon above the piano. They remember every sentence, and they read it to the baby before the lamp is out.'); document.querySelector('#ana-say').click(); while (!player.world.atlas.ana.state.quiet || !voiceReady()) await new Promise((d) => setTimeout(d, 30)); for (let k = 0; k < 3; k++) { b.push(mean()); await new Promise((d) => setTimeout(d, 50)) } rules.speak = still(); return { face: a, speak: b, rules, spoke: s.says }
  }); console.log('    ms of the page for each picture, no drawing:', JSON.stringify(cost))
  check('she still spoke at the end of that measurement', cost.spoke === 'Speaking'); check('no errors', !errors.length, errors.join(' ')); await page.close()
  const alone = await open('#ana?do=speak', { voice: false }); await alone.page.tap('#ana-say'); await until(alone.page, 'not load'); check('without the voice: one sentence, she goes on', !alone.errors.length && (await state(alone.page)).label !== undefined, (await state(alone.page)).says); await alone.page.close()
  if (out) { const { page } = await open('#ana?do=speak&view=face', { wide: true }); await page.screenshot({ path: join(out, 'wide.png') }); await page.close() }
} catch (e) { check('the whole run', false, e.message) } finally { await browser.close(); server.close() }
console.log(wrong.length ? 'NOT: ' + wrong.join(', ') : 'all ok'); process.exitCode = wrong.length ? 1 : 0
