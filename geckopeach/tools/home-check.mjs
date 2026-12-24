// The hub page (index.html) and history.html in headless Chromium at phone size. What goes to the loudspeaker is measured.
//   nice -n 12 node geckopeach/tools/home-check.mjs [folder for pictures]
// First tap on Speak with the start voice, each voice, Sing, Stop, change of voice, clips, old links, width of 320 px, and faults:
// weights file missing, code of the network voices missing or not readable, no dictionary, a crash on the audio thread.
// Long texts, gaps, CPU and pitch: net-page-check.mjs. NOT tested here: an iPhone, Safari.
import { createServer } from 'node:http'
import { readFileSync, mkdirSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
const req = createRequire(import.meta.url)
let chromium
try { chromium = req('playwright').chromium } catch { chromium = req('/opt/node-tools/node_modules/playwright').chromium }
const pic = process.argv[2]
if (pic) mkdirSync(pic, { recursive: true })
const root = new URL('../..', import.meta.url).pathname
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain', mp3: 'audio/mpeg' }
let fault = () => null // path -> null (serve it), 404, or a text to serve in its place
const srv = createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
  const f = fault(p)
  const file = root + p
  if (f === 404 || !existsSync(file)) return r.writeHead(404).end()
  const b = f == null ? readFileSync(file) : Buffer.from(f)
  const h = { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream', 'accept-ranges': 'bytes' }
  const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '')
  if (!m) return r.writeHead(200, { ...h, 'content-length': b.length }).end(b)
  const e = m[2] ? +m[2] : b.length - 1
  r.writeHead(206, { ...h, 'content-range': `bytes ${m[1]}-${e}/${b.length}`, 'content-length': e + 1 - m[1] }).end(b.subarray(+m[1], e + 1))
}).listen(0)
const HUB = `http://localhost:${srv.address().port}/geckopeach/`
const browser = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=user-gesture-required'] })
let fails = 0
const ok = (c, m) => (console.log((c ? 'ok   ' : 'FAIL ') + m), c || fails++)
async function open(path = '', width = 390, height = 844) {
  const x = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
  const p = await x.newPage()
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text() + ' ' + (m.location().url || '')))
  await p.addInitScript(() => {
    window.__a = []
    window.__contexts = [] // was each audio context made inside the press?
    const C = window.AudioContext
    window.AudioContext = class extends C { constructor(...a) { super(...a); window.__contexts.push(!!window.event && window.event.type === 'click') } }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (d, ...a) {
      if (d instanceof AudioDestinationNode) { const n = this.context.createAnalyser(); n.fftSize = 8192; connect.call(this, n); window.__a.push(n) }
      return connect.call(this, d, ...a)
    }
    window.__peak = () => Math.max(0, ...window.__a.map((n) => { const b = new Float32Array(n.fftSize); n.getFloatTimeDomainData(b); return b.reduce((m, v) => Math.max(m, Math.abs(v)), 0) }))
  })
  await p.goto(HUB + path)
  p.peak = async (ms) => { let m = 0; for (const t = Date.now(); Date.now() - t < ms;) { m = Math.max(m, await p.evaluate(() => window.__peak())); await p.waitForTimeout(50) } return m }
  p.sound = async (ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms;) { if ((await p.evaluate(() => window.__peak())) > 0.03) return true; await p.waitForTimeout(50) } return false }
  p.status = () => p.textContent('#status')
  p.end = () => p.context().close()
  return p
}
const names = { man3: 'Man 3', woman2: 'Woman 2', man2: 'Man 2' }
const olds = { man3: 'man', woman2: 'woman', man2: 'man' }

let p = await open()
ok((await p.inputValue('#voice')) === 'man3', 'start voice: ' + (await p.inputValue('#voice')))
const sliders = () => p.evaluate(() => ['rate', 'pitch', 'rate-out', 'pitch-out'].map((k) => +document.getElementById(k).value).join(' '))
const own = [await sliders()]
for (const v of ['woman2', 'man3']) {
  await p.selectOption('#voice', v)
  own.push(await sliders())
}
ok(own.join(' | ') === '1.3 0.8 1.3 0.8 | 1 1 1 1 | 1.3 0.8 1.3 0.8', `rate and pitch at the start, with woman 2, with man 3 again: ${own.join(' | ')}`)
let t = Date.now()
await p.tap('#speak')
let y = await p.sound()
ok(y && /Speaking: Man 3/.test(await p.status()), `first tap on Speak: sound after ${Date.now() - t} ms, peak ${(await p.peak(800)).toFixed(2)}, status "${await p.status()}"`)
ok((await p.evaluate(() => window.__contexts)).join() === 'true', 'one audio context, made inside the tap')
ok(await p.evaluate(() => { const b = document.querySelector('#speak').getBoundingClientRect(); return b.top >= 0 && b.bottom < innerHeight }), 'Speak is on the first screen')
if (pic) await p.screenshot({ path: pic + '/hub-390.png' })
await p.waitForFunction(() => /Ready/.test(document.querySelector('#status').textContent), null, { timeout: 40000 })
ok(true, 'status after the end: ' + (await p.status()))
for (const v of await p.$$eval('#voice option', (o) => o.map((e) => e.value))) {
  await p.fill('#text', 'One two three four five six seven eight nine ten eleven twelve.')
  await p.selectOption('#voice', v)
  await p.waitForTimeout(300)
  await p.tap('#speak')
  y = await p.sound()
  const st = await p.status()
  const pk = await p.peak(500)
  await p.tap('#stop')
  await p.waitForTimeout(500)
  const q = await p.peak(400)
  ok(y && q < 0.004 && /^Speaking/.test(st) && (await p.status()) === 'Stopped.', `${v}: speaks, peak ${pk.toFixed(2)}; after Stop ${q.toFixed(4)}; "${st}"`)
}
for (const v of ['man3', 'woman2', 'man2', 'girl']) {
  await p.selectOption('#voice', v)
  await p.waitForTimeout(300)
  await p.tap('#sing')
  y = await p.sound()
  const st = await p.status()
  await p.waitForTimeout(500)
  ok(y && (v in names ? st === `${names[v]} cannot sing. The older ${olds[v]} sings.` : st === 'Singing.'), `Sing with ${v}: "${st}"`)
}
await p.selectOption('#voice', 'man3')
await p.waitForTimeout(500)
ok((await p.peak(400)) < 0.004, 'change from a song to a network voice: silent')
for (const [a, b] of [['man3', 'woman2'], ['woman2', 'man'], ['man', 'man2']]) {
  await p.selectOption('#voice', a)
  await p.tap('#speak')
  y = await p.sound()
  await p.selectOption('#voice', b)
  await p.waitForTimeout(500)
  const q = await p.peak(400)
  await p.tap('#speak')
  ok(y && q < 0.004 && (await p.sound()), `change ${a} to ${b} during speech: silent (${q.toFixed(4)}), then ${b} speaks`)
}
await p.selectOption('#voice', 'man3')
await p.tap('#sing')
await p.sound()
await p.tap('#speak')
await p.waitForTimeout(700)
ok((await p.evaluate(() => { let n = 0; for (const a of window.__a) { const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b); n += b.some((v) => Math.abs(v) > 0.01) } return n })) === 1, 'Speak during a song: only one engine sounds')
await p.waitForSelector('#then-clips audio', { state: 'attached' })
const play = (i) => p.evaluate((i) => { const a = document.querySelectorAll('audio')[i]; return new Promise((r) => { a.addEventListener('playing', () => r(a.duration), { once: true }); a.addEventListener('error', () => r(0), { once: true }); a.play().catch(() => r(0)) }) }, i)
const n = await p.locator('audio').count()
const lens = []
for (let i = 0; i < n; i++) lens.push(await play(i))
ok(n === 14 && lens.every((d) => d > 1.5 && d < 10), `${n} clips play: ${lens.map((d) => d.toFixed(1)).join(' ')} s`)
ok((await p.$$eval('audio', (a) => a.filter((e) => !e.paused).length)) === 1 && (await p.$$eval('audio', (a) => a.every((e) => e.preload === 'none' && e.getAttribute('aria-label')))), 'one clip at a time; preload is none; each clip has a name')
await p.waitForTimeout(400)
ok((await p.peak(300)) < 0.004, 'a clip stops the live voice')
ok(p.errors.length === 0, 'hub: no console errors ' + p.errors.join(' | '))
if (pic) await p.screenshot({ path: pic + '/hub-390-full.png', fullPage: true })
await p.end()

for (const [w, h] of [[320, 568], [844, 390]]) for (const f of ['', 'history.html']) {
  p = await open(f, w, h)
  await p.waitForTimeout(1200)
  await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
  const s = await p.evaluate(() => { scrollTo(9999, 0); return [document.documentElement.scrollWidth, innerWidth, scrollX, [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('table, #chart, .visually-hidden')).length] })
  ok(s[0] <= w && s[2] === 0 && s[3] === 0, `${f || 'hub'} at ${w} px: width ${s[0]}, scroll to the side ${s[2]}, parts outside ${s[3]}`)
  await p.evaluate(() => scrollTo(0, 0))
  if (pic) await p.screenshot({ path: `${pic}/${f ? 'history' : 'hub'}-${w}.png`, fullPage: true })
  await p.end()
}
for (const a of ['best', 'prosody', 'source', 'spectrum', 'bandwidth', 'progress']) {
  p = await open('#' + a)
  await p.waitForURL(/history\.html/)
  await p.waitForTimeout(1500)
  const y0 = await p.evaluate((a) => document.getElementById(a).getBoundingClientRect().top, a)
  const last = await p.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
  let extra = ''
  if (a === 'progress') {
    await p.waitForSelector('#chart svg')
    const m = await p.locator('audio').count()
    const bad = await p.evaluate(async () => (await Promise.all([...new Set([...document.querySelectorAll('audio')].map((e) => e.src))].map(async (u) => ((await fetch(u)).ok ? 0 : u)))).filter(Boolean))
    extra = `, chart drawn, ${m} clips, missing ${bad.length}`
    if (bad.length) fails++
  }
  ok((Math.abs(y0) < 40 || last) && y0 < 844 && !p.errors.length, `old link #${a} -> ${p.url().split('/').pop()}, section at ${y0.toFixed(0)} px${extra} ${p.errors.join(' | ')}`)
  await p.end()
}

const BAD = 'class A { static { ??? } }'
for (const [name, f, voice] of [
  ['weights file missing', (q) => (q.endsWith('net-voices.bin') ? 404 : null), 'man3'],
  ['weights file missing', (q) => (q.endsWith('net-voices.bin') ? 404 : null), 'woman2'],
  ['weights file broken', (q) => (q.endsWith('net-voices.bin') ? 'not a network' : null), 'man3'],
  ['code missing', (q) => (q.endsWith('net-player.js') ? 404 : null), 'man3'],
  ['code that the browser cannot read', (q) => (q.endsWith('net-voice.js') ? BAD : null), 'man3'],
  ['no dictionary', (q) => (q.endsWith('cmudict.txt') ? 404 : null), 'man3'],
  ['crash on the audio thread', (q) => (q.endsWith('net-worklet.js') ? readFileSync(root + q, 'utf8').replace(/process\(/, 'process(...a) { if (this.zz = (this.zz || 0) + 1, this.zz > 400) throw new Error("test"); return this.process2(...a) }\n  process2(') : null), 'man3'],
]) {
  fault = f
  p = await open('?voice=' + voice)
  await p.tap('#speak')
  await p.waitForFunction(() => /older/.test(document.querySelector('#status').textContent), null, { timeout: 20000 }).catch(() => {})
  y = await p.sound()
  const st = await p.status()
  ok(y && st.startsWith(`${names[voice]} cannot speak now (`) && st.includes(`The older ${olds[voice]} speaks.`), `${name}: "${st}", sound ${y}; contexts inside the tap ${await p.evaluate(() => window.__contexts)}`)
  if (pic && name === 'code missing') await p.screenshot({ path: pic + '/fault.png' })
  fault = () => null
  await p.tap('#stop')
  await p.waitForTimeout(500) // the old sound leaves the meter
  if (/weights file missing/.test(name)) { await p.tap('#speak'); ok((await p.sound()) && /^Speaking: /.test(await p.status()), 'file there again, next press: ' + (await p.status())) }
  await p.end()
}
await browser.close()
srv.close()
console.log(fails ? fails + ' FAILED' : 'all passed')
process.exit(fails ? 1 : 0)
