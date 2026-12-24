// The hub page with the trial voice "man 2" in headless Chromium: types a text, presses Speak, records what goes to the loudspeaker.
//   PLAYWRIGHT=<dir of the playwright package> CHROME=<chrome> node geckopeach/tools/net-page-check.mjs [out dir] [--throttle n]
// Fails on: a console or page error, silence, a gap in the sound, a page thread that stops the voice, Speak that does not work by touch or by key,
// a present voice that does not sound any more. Prints the time from the press to the first sound (without the delay of the
// sound hardware), the CPU of the audio thread, and memory. A phone is NOT tested here. Record: docs/geckopeach-netvoice-20261223.md
import { createServer } from 'node:http'
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { gzipSync } from 'node:zlib'
import { writeWav } from './analysis.mjs'
const req = createRequire(import.meta.url)
const { chromium } = req(process.env.PLAYWRIGHT || (existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright'))
const chrome = process.env.CHROME || ['/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(existsSync)
const args = process.argv.slice(2)
const ti = args.indexOf('--throttle')
const throttle = ti >= 0 ? +args.splice(ti, 2)[1] : 1
const out = args[0]
if (out) mkdirSync(out, { recursive: true })
const root = new URL('../..', import.meta.url).pathname
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain', mp3: 'audio/mpeg' }
const srv = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0])
  if (p.endsWith('/')) p += 'index.html'
  try {
    const b = readFileSync(root + p)
    const t = TYPES[p.split('.').pop()] || 'application/octet-stream'
    const z = !p.endsWith('.mp3')
    r.writeHead(200, { 'content-type': t, 'cache-control': 'max-age=600', ...(z ? { 'content-encoding': 'gzip' } : {}) })
    r.end(z ? gzipSync(b) : b)
  } catch {
    r.writeHead(404)
    r.end()
  }
}).listen(0)
const URL0 = `http://localhost:${srv.address().port}/geckopeach/`
const browser = await chromium.launch({ headless: true, executablePath: chrome, args: ['--no-sandbox', '--autoplay-policy=user-gesture-required'] })
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
const page = await context.newPage()
const errors = []
let fails = 0
const ok = (c, m) => (console.log((c ? 'ok   ' : 'FAIL ') + m), c || fails++)
page.on('pageerror', (e) => errors.push('page: ' + e.message))
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text() + ' ' + (m.location().url || '')))
page.on('response', (r) => r.status() >= 400 && errors.push(r.status() + ' ' + r.url()))
// A recorder on everything that goes to the loudspeaker.
await page.addInitScript(() => {
  const code = `registerProcessor('tap', class extends AudioWorkletProcessor { constructor() { super(); this.n = 0; this.b = [] }
    process(i) { const x = i[0][0]; this.b.push(x ? x.slice() : new Float32Array(128)); if (this.b.length === 32) { this.port.postMessage({ b: this.b, at: Date.now(), frame: currentFrame }); this.b = [] } return true } })`
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
  const connect = AudioNode.prototype.connect
  window.__rec = []
  AudioNode.prototype.connect = function (d, ...a) {
    if (d instanceof AudioDestinationNode && this.context instanceof AudioContext) {
      const r = { fs: this.context.sampleRate, ctx: this.context, b: [], t: [], at0: performance.now() }
      window.__rec.push(r)
      this.context.audioWorklet.addModule(url).then(() => {
        const n = new AudioWorkletNode(this.context, 'tap', { numberOfOutputs: 1 })
        n.port.onmessage = (e) => { r.b.push(...e.data.b); r.t.push([e.data.at, r.b.length * 128]) }
        connect.call(this, n); connect.call(n, d)
      })
    }
    return connect.call(this, d, ...a)
  }
  window.__clear = () => window.__rec.forEach((r) => ((r.b = []), (r.t = [])))
  // First block over the level, as Date.now(): the time of the message with this block minus the blocks after it.
  window.__sound = (level = 2e-3) => window.__rec.map((r) => {
    const x = new Float32Array(r.b.length * 128); r.b.forEach((b, i) => x.set(b, i * 128))
    const i = x.findIndex((v) => Math.abs(v) > level); let at = null
    if (i >= 0) { const m = r.t.find((t) => t[1] > i); at = m && m[0] - ((m[1] - i) / r.fs) * 1000 }
    return { fs: r.fs, first: at, latency: (r.ctx.baseLatency + (r.ctx.outputLatency || 0)) * 1000, x: Array.from(x) }
  })
})
const cdp = await context.newCDPSession(page)
if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6 }
const status = () => page.textContent('#status')
// The present voices keep a faint noise after the text: the end is where the sound stays under 2 % of its peak.
const floorOf = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return 0.02 * p }
// Press Speak by touch and wait for the end of the sound: silence for one second after sound.
async function speak(press = () => page.tap('#speak'), maxS = 90) {
  await page.waitForTimeout(400) // the end of a sound that was stopped just before is not the new sound
  await page.evaluate(() => { window.__clear(); addEventListener('click', () => (window.__click = Date.now()), { once: true, capture: true }) })
  await press()
  const t = Date.now()
  let r
  for (;;) {
    await page.waitForTimeout(700)
    r = await page.evaluate(() => { const c = window.__click; return { c, s: window.__sound().filter((s) => s.first) } })
    const s = r.s[0]
    if (s) { const q = floorOf(s.x); let i = s.x.length - 1; while (i > 0 && Math.abs(s.x[i]) < q) i--; if ((s.x.length - i) / s.fs > 1) break }
    if (Date.now() - t > maxS * 1000) break
  }
  const s = r.s[0]
  if (!s) return { silent: true }
  const a = s.x.findIndex((v) => Math.abs(v) > 2e-3)
  let b = s.x.length - 1
  const q = floorOf(s.x)
  while (Math.abs(s.x[b]) < q) b--
  const x = Float32Array.from(s.x.slice(Math.max(0, a - 480), b + 480))
  let zeros = 0, run = 0, pk = 0, e = 0
  for (let i = 480; i < x.length - 480; i++) { run = x[i] === 0 ? run + 1 : 0; if (run === 64) zeros++; pk = Math.max(pk, Math.abs(x[i])); e += x[i] ** 2 }
  return { ms: s.first - r.c, latency: s.latency, x, fs: s.fs, seconds: x.length / s.fs, gaps: zeros, peak: pk, rms: Math.sqrt(e / x.length) }
}
const line = (r) => (r.silent ? 'SILENT' : `first sound ${r.ms.toFixed(0)} ms after the press (hardware delay of this machine ${r.latency.toFixed(0)} ms not counted), ${r.seconds.toFixed(1)} s, peak ${r.peak.toFixed(2)}, rms ${r.rms.toFixed(3)}, gaps ${r.gaps}, ${r.fs} Hz`)

await page.goto(URL0)
await page.waitForTimeout(500)
const h0 = await heap()
await page.selectOption('#voice', 'man2')
ok(await page.isVisible('#trial') && (await page.isDisabled('#sing')) && (await page.isDisabled('#backend')), 'man 2: the note is visible, Sing and Sound are off')
const TEXT = 'The rain stopped before noon. She opened the window, and the garden smelled of wet earth. Did you hear the birds?'
await page.fill('#text', TEXT)
let r = await speak()
ok(!r.silent && r.rms > 0.01 && r.seconds > 4, 'first press after a new page: ' + line(r))
ok(!r.silent && r.gaps === 0, 'no gap')
if (out && !r.silent) writeWav(out + '/page-first.wav', r.x, r.fs)
const phones = await page.textContent('#phones')
ok(/R.*EY.*N/.test(phones), 'phones are shown: ' + phones.slice(0, 40))
console.log('     status:', await status(), '| page heap', h0.toFixed(0), 'MB before,', (await heap()).toFixed(0), 'MB after (dictionary of 3.3 MB included)')
const again = []
for (let i = 0; i < 5; i++) { await page.fill('#text', 'Number ' + (i + 1) + ', please.'); again.push(await speak()) }
ok(again.every((q) => !q.silent && q.gaps === 0), 'five more presses: first sound after ' + again.map((q) => q.ms?.toFixed(0)).join(', ') + ' ms, gaps ' + again.map((q) => q.gaps).join(' '))
r = await speak(async () => { await page.focus('#speak'); await page.keyboard.press('Enter') })
ok(!r.silent, 'Speak with the keyboard: ' + line(r))

// 30 s of speech, with the CPU of the audio thread from /proc.
const threads = () => { const o = {}; for (const p of readdirSync('/proc').filter((p) => /^\d+$/.test(p))) try { if (!readFileSync(`/proc/${p}/cmdline`, 'utf8').includes('--type=renderer')) continue
  for (const t of readdirSync(`/proc/${p}/task`)) { const s = readFileSync(`/proc/${p}/task/${t}/stat`, 'utf8'); const n = s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')); const f = s.slice(s.lastIndexOf(')') + 2).split(' '); o[`${n} ${p}/${t}`] = (+f[11] + +f[12]) / 100 } } catch {} return o }
const LONG = Array(5).fill(TEXT).join(' ')
await page.fill('#text', LONG)
const c0 = threads(), w0 = Date.now()
r = await speak()
const c1 = threads(), wall = (Date.now() - w0) / 1000
ok(!r.silent && r.seconds > 28 && r.gaps === 0, 'long text: ' + line(r))
const top = Object.keys(c1).map((k) => [k, c1[k] - (c0[k] || 0)]).sort((a, b) => b[1] - a[1]).slice(0, 4)
console.log(`     CPU in ${wall.toFixed(0)} s: ` + top.map(([k, v]) => `${k.split(' ')[0]} ${((100 * v) / r.seconds).toFixed(0)} % of the speech time`).join(', '))
const inst = await page.evaluate(async () => { const { NetVoice } = await import('./src/net-player.js'); const v = await NetVoice.create({ gain: 0 }); await v.lexiconReady; const L = []; const m = v.message.bind(v); v.message = (q) => { if (q.type === 'load') L.push(q.ms / 10); m(q) }
  const t = performance.now(), s = v.score(document.getElementById('text').value), t1 = performance.now(); const e = v.play(s); await new Promise((r) => setTimeout(r, 12000)); const t2 = performance.now(); v.stop(); await e; return { plan: t1 - t, len: s.duration, L, stop: performance.now() - t2, gaps: v.gaps } })
console.log(`     own clock of the audio thread: ${(inst.L.reduce((a, b) => a + b, 0) / inst.L.length).toFixed(0)} % of real time (mean of ${inst.L.length} s); planner for ${inst.len.toFixed(0)} s of text ${inst.plan.toFixed(0)} ms on the page thread`)
// Stop
await page.fill('#text', LONG); await page.evaluate(() => window.__clear()); await page.tap('#speak'); await page.waitForTimeout(2500); await page.tap('#stop'); await page.waitForTimeout(400); await page.evaluate(() => window.__clear()); await page.waitForTimeout(500)
ok(await page.evaluate(() => window.__sound(1e-4).every((s) => !s.first)), 'Stop stops the sound')
await page.fill('#text', TEXT); await page.evaluate(() => window.__clear()); page.tap('#speak'); await page.waitForTimeout(1800); await page.evaluate(() => document.querySelector('.row').scrollIntoView({ block: 'center' })); await page.waitForTimeout(300)
if (out) await page.screenshot({ path: out + '/page-phone.png' })
// Long press on Speak: no selection. Buttons are native and have names.
const sel = await page.evaluate(() => { const c = (q) => getComputedStyle(document.querySelector(q)); return { b: c('#speak').userSelect, t: c('#text').userSelect, p: c('p.lede').userSelect, names: [...document.querySelectorAll('main .row button, main .row select, main .row input')].map((e) => [e.tagName, (e.labels?.[0]?.textContent || e.textContent).trim().slice(0, 20)]) } })
ok(sel.b === 'none' && sel.t !== 'none' && sel.p !== 'none' && sel.names.every((n) => n[1]), 'long press: controls select nothing, text and prose stay selectable; names: ' + sel.names.map((n) => n[1].split(' ')[0]).join(', '))
// The present voices after the trial voice, and a change of voice while it speaks.
await page.selectOption('#voice', 'man'); await page.fill('#text', 'The other man speaks too.')
r = await speak()
ok(!r.silent && r.rms > 0.01, 'man after man 2: ' + line(r)); if (out && !r.silent) writeWav(out + '/page-man.wav', r.x, r.fs)
await page.waitForFunction(() => /Lexicon/.test(document.getElementById('status').textContent), null, { timeout: 20000 }).catch(() => {})
await page.goto(URL0 + '?voice=man2')
ok((await page.inputValue('#voice')) === 'man2' && (await page.isVisible('#trial')), 'the link ?voice=man2 chooses the trial voice')
await page.fill('#text', 'Hello again.'); r = await speak()
ok(!r.silent, 'new page, files in the cache: ' + line(r))
// The other trial voice: same file, other person. Its median pitch must be that of a woman; the man must come back as he was.
const pitch = (r) => {
  const N = Math.round(r.fs / 25), f = []
  for (let a = 0; a + 2 * N < r.x.length; a += N) {
    let e = 0, best = 0, lag = 0
    for (let i = 0; i < N; i++) e += r.x[a + i] ** 2
    if (e / N < 0.2 * r.rms ** 2) continue
    for (let k = Math.round(r.fs / 320); k < r.fs / 65; k++) { let c = 0, d = 0; for (let i = 0; i < N; i += 2) { c += r.x[a + i] * r.x[a + i + k]; d += r.x[a + i + k] ** 2 } c /= Math.sqrt((d * e) / 2 + 1e-12); if (c > best * 1.03) { best = c; lag = k } }
    if (best > 0.7) f.push(r.fs / lag)
  }
  return f.sort((a, b) => a - b)[f.length >> 1]
}
if (await page.$('#voice option[value=woman2]')) {
  await page.fill('#text', LONG); page.tap('#speak'); await page.waitForTimeout(1800); await page.selectOption('#voice', 'woman2'); await page.waitForTimeout(400); await page.evaluate(() => window.__clear()); await page.waitForTimeout(500)
  ok(await page.evaluate(() => window.__sound(1e-4).every((s) => !s.first)), 'change from man 2 to woman 2 stops the sound')
  await page.fill('#text', TEXT); const w = await speak(); if (out && !w.silent) writeWav(out + '/page-woman2.wav', w.x, w.fs)
  ok(!w.silent && w.gaps === 0 && w.rms > 0.01 && pitch(w) > 145 && pitch(w) < 240, `woman 2: median pitch ${pitch(w)?.toFixed(0)} Hz, ` + line(w))
  await page.selectOption('#voice', 'man2'); const m = await speak(); ok(!m.silent && m.gaps === 0 && pitch(m) > 70 && pitch(m) < 140, `man 2 after woman 2: median pitch ${pitch(m)?.toFixed(0)} Hz, ` + line(m))
  await page.selectOption('#voice', 'man3'); const m3 = await speak(); if (out && !m3.silent) writeWav(out + '/page-man3.wav', m3.x, m3.fs); ok(!m3.silent && m3.gaps === 0 && pitch(m3) > 80 && pitch(m3) < 150, `man 3: median pitch ${pitch(m3)?.toFixed(0)} Hz, ` + line(m3))
  await page.goto(URL0 + '?voice=woman2'); ok((await page.inputValue('#voice')) === 'woman2' && (await page.isVisible('#trial')) && !(await speak()).silent, 'the link ?voice=woman2 chooses her, first press speaks')
}
ok(errors.length === 0, 'no console or page errors' + errors.map((e) => '\n     ' + e).join(''))
await browser.close()
srv.close()
console.log(fails ? fails + ' FAILED' : 'all passed')
process.exit(fails ? 1 : 0)
