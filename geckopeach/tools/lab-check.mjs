// The sound lab (lab.html) in headless Chromium at phone size. What goes to the loudspeaker is recorded.
//   nice -n 12 node geckopeach/tools/lab-check.mjs [folder for pictures] [--quick: without the ends of the sliders]
// Each slider at its two ends and each mix: finite, not clipped, not silent, no gap. The settings code gives the same setting back. All off = the samples of the homepage.
// Another reading (number, back, code, Before stays reading 1), Before / Now, sliders while he speaks, mixes, reset, bad code, touch, pinch, long press, width of 320 px, console errors. NOT tested here: an iPhone, Safari.
import { createServer } from 'node:http'
import { readFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { SLIDERS, MIXES, TEXTS, READING, start, encode, decode } from '../src/lab-settings.js'
const req = createRequire(import.meta.url)
let chromium
try { chromium = req('playwright').chromium } catch { chromium = req('/opt/node-tools/node_modules/playwright').chromium }
const args = process.argv.slice(2)
const quick = args.includes('--quick')
const pic = args.find((a) => !a.startsWith('--'))
if (pic) mkdirSync(pic, { recursive: true })
const root = new URL('../..', import.meta.url).pathname
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', txt: 'text/plain', mp3: 'audio/mpeg' }
const srv = createServer((q, r) => {
  const p = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
  try {
    const b = readFileSync(root + p)
    r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream' }).end(b)
  } catch {
    r.writeHead(404).end()
  }
}).listen(0)
const URL0 = `http://localhost:${srv.address().port}/geckopeach/`
const browser = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=user-gesture-required'] })
let fails = 0
const ok = (c, m) => (console.log((c ? 'ok   ' : 'FAIL ') + m), c || fails++)
async function open(path, width = 390, height = 844, more = {}) {
  const x = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'], ...more })
  const p = await x.newPage()
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text() + ' ' + (m.location().url || '')))
  // A recorder on everything that goes to the loudspeaker (first the tap, then the sound).
  await p.addInitScript(() => {
    const code = `registerProcessor('tap', class extends AudioWorkletProcessor { process(i) { const a = i[0]; this.port.postMessage(a.map((c) => c.slice())); return true } })`
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    window.__b = []
    window.__inPress = []
    const C = window.AudioContext
    window.AudioContext = class extends C { constructor(...a) { super(...a); window.__inPress.push(!!window.event && window.event.type === 'click') } }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (d, ...a) {
      if (d instanceof AudioDestinationNode && this.context instanceof AudioContext) this.context.audioWorklet.addModule(url).then(() => {
        const n = new AudioWorkletNode(this.context, 'tap', { numberOfOutputs: 0 })
        n.port.onmessage = (e) => window.__b.push(e.data)
        connect.call(this, n)
      })
      return connect.call(this, d, ...a)
    }
    // left ear from the first sound on, and numbers for both ears
    window.__take = (samples) => {
      const o = { peak: 0, sum: 0, n: 0, bad: 0, zeros: 0 }
      const x = []
      let on = false
      for (const b of window.__b) for (let c = 0; c < b.length; c++) {
        const any = b[c].some((v) => Math.abs(v) > 1e-6 || v !== v)
        if (any) on = true
        else if (on && c === 0) o.zeros++
        if (!on) continue
        for (const v of b[c]) { if (!Number.isFinite(v)) o.bad++; o.peak = Math.max(o.peak, Math.abs(v)); o.sum += v * v; o.n++ }
        if (samples && c === 0) x.push(...b[c])
      }
      return { ...o, rms: Math.sqrt(o.sum / (o.n || 1)), x }
    }
  })
  await p.goto(URL0 + path)
  p.status = () => p.textContent('#status')
  p.ready = (ms = 60000) => p.waitForFunction(() => /Ready|No sound|Could not/.test(document.querySelector('#status').textContent), null, { timeout: ms })
  p.sounds = () => p.waitForFunction(() => window.__b.some((b) => b[0] && b[0].some((v) => Math.abs(v) > 0.01)), null, { timeout: 40000 })
  p.set = (k, v) => p.evaluate(([k, v]) => { const i = document.getElementById(k); i.value = v; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')) }, [k, v])
  p.clear = () => p.evaluate(() => void (window.__b = []))
  p.say = async (key, samples) => {
    await p.waitForTimeout(700) // echo and room tone of the sound before
    await p.clear()
    await p.tap(key)
    await p.waitForFunction(() => !/Ready/.test(document.querySelector('#status').textContent))
    await p.ready()
    await p.waitForTimeout(150)
    return p.evaluate((s) => window.__take(s), samples)
  }
  return p
}
const good = (r) => r.bad === 0 && r.peak < 0.99 && r.rms > 0.01
const line = (r) => `peak ${r.peak.toFixed(2)}, rms ${r.rms.toFixed(3)}, not finite ${r.bad}`
const all = Object.entries(Object.assign({}, ...SLIDERS.map((g) => g[1])))

// ---- the settings code, without a browser
let bad = 0
for (let i = 0; i < 2000; i++) {
  const v = start()
  for (const [k, s] of all) if (Math.random() < 0.6) v[k] = +(s.min + Math.round((Math.random() * (s.max - s.min)) / s.step) * s.step).toFixed(2)
  if (Math.random() < 0.6) v.reading = 1 + Math.floor(Math.random() * READING.max)
  if (JSON.stringify(decode(encode(v))) !== JSON.stringify(v) || JSON.stringify(decode(' ' + encode(v).toUpperCase() + '\n')) !== JSON.stringify(v)) bad++
}
ok(!bad, `2000 random settings through the code: ${bad} different`)
ok(new Set([READING.key, ...all.map(([, s]) => s.key)]).size === all.length + 1, 'each slider and the reading have their own letter')
// Codes of 2026-12-24, before the readings: they must give the same setting, in reading 1.
const old = { G1: {}, 'G1b1.5t-9': { breath: 1.5, top: -9 }, 'G1m1.3e1.5b1.5f1.5': MIXES['Living voice'], 'G1h0.45t-6w0.3z0.3': MIXES['In a room'], 'G1m1.2r1.2e1b1f1h0.35t-9q0.3x-3z0.3': MIXES['All, moderate'], 'G1s1.1p0.75c0.5o2n6': { rate: 1.1, pitch: 0.75, clarity: 0.5, body: 2, near: 6 } }
ok(Object.entries(old).every(([c, v]) => JSON.stringify(decode(c)) === JSON.stringify(start(v)) && decode(c).reading === 1 && encode(decode(c)) === c), 'old codes give the same setting and reading 1')
ok(decode('G1a3').reading === 3 && decode('G1a0').reading === 1 && encode(start({ reading: 3, breath: 1 })) === 'G1b1a3', 'the reading in the code: G1b1a3')
ok(all.every(([, s]) => s.off >= s.min && s.off <= s.max), `${all.length} sliders; mixes: ${Object.entries(MIXES).map(([n, m]) => n + ' ' + encode(start(m))).join(', ')}`)

// ---- all off = the homepage
const TEXT = 'Hello there. Is that clear enough?'
let h = await open('')
await h.fill('#text', TEXT)
await h.waitForTimeout(1500) // its files load
// The homepage writes its status in #state. It has the compact engine, so the samples are not equal to the last bit (tools/compact-check.mjs).
h.say = async () => {
  await h.waitForTimeout(700)
  await h.clear()
  await h.tap('#speak')
  await h.waitForFunction(() => document.querySelector('#state').textContent !== 'Finished.')
  await h.waitForFunction(() => document.querySelector('#state').textContent === 'Finished.', null, { timeout: 60000 })
  await h.waitForTimeout(150)
  return h.evaluate(() => window.__take(true))
}
await h.say() // the recorder can start after the first sound
const a = await h.say()
ok(!h.errors.length, `homepage: ${line(a)}, errors ${h.errors.join(' | ') || 'none'}`)
ok((await h.locator('a[href="lab.html"]').count()) === 1, 'the homepage has a link to the lab')
await h.context().close()

const p = await open('lab.html')
if (pic) await p.screenshot({ path: pic + '/lab-390.png' })
await p.fill('#text', TEXT)
const b0 = await p.say('#speak')
ok(good(b0), 'first press: ' + line(b0))
const b = await p.say('#speak', true)
const n = Math.min(a.x.length, b.x.length)
const from = (x) => x.findIndex((v) => Math.abs(v) > 1e-6)
const same = (y) => { const [i0, j0] = [from(a.x), from(y)]; let d = 0, m = 0; for (let i = 0; i < n - 4800; i++) { const e = Math.abs(a.x[i0 + i] - y[j0 + i]); if (e) d++; m = Math.max(m, e) } return [d, m] }
let q = same(b.x)
ok(q[1] < 1e-5 && n > 48000, `all off: ${n - 4800} samples, the largest difference from the homepage is ${q[1].toExponential(1)}`)
ok((await p.evaluate(() => window.__inPress)).join() === 'true', 'one audio context, made inside the press')

// ---- before and now
await p.set('breath', 1.5)
await p.set('room', 0.6)
ok((await p.inputValue('#code')) === 'G1b1.5h0.6' && p.url().endsWith('?s=G1b1.5h0.6'), 'code and address: ' + (await p.inputValue('#code')))
const c = await p.say('#now', true)
ok(good(c) && same(c.x)[0] > n / 2, 'Now is another sound: ' + line(c))
const d = await p.say('#before', true)
q = same(d.x)
ok(q[1] < 1e-4, `Before is the homepage again: largest difference ${q[1].toExponential(1)}`)
ok((await p.getAttribute('#before', 'aria-pressed')) === 'true', 'Before is marked')

// ---- the switch of the vocal folds
await p.evaluate(() => document.querySelector('[data-mix="Plain"]').click())
const folds = all.find(([k]) => k === 'repair')[1]
let last = a.x // the homepage
for (const v of [0, 1, 2].filter((v) => v !== folds.off)) { // the two settings that the homepage does not have
  await p.set('repair', v)
  const k = await p.say('#now', true)
  const say = await p.textContent('output[for=repair]')
  ok(good(k) && k.x.filter((x, i) => Math.abs(x - last[i]) > 1e-3).length > n / 4 && (await p.inputValue('#code')) === 'G1k' + v && say === folds.text(v) && (await p.getAttribute('#repair', 'aria-valuetext')) === say, `Vocal folds, ${say}: another sound, code G1k${v}, ${line(k)}`)
  last = k.x
}
ok(same((await p.say('#before', true)).x)[1] < 1e-4, 'Before is the homepage')

// ---- another reading
await p.evaluate(() => document.querySelector('[data-mix="Plain"]').click())
const state = () => p.evaluate(() => [document.querySelector('#nth').textContent, document.querySelector('#code').value, document.querySelector('#previous').disabled, document.querySelector('#first').disabled, location.search].join(' '))
ok((await state()) === 'Reading 1 G1 true true ', 'at the start: ' + (await state()))
const r2 = await p.say('#another', true)
ok(good(r2) && same(r2.x)[0] > n / 2 && (await state()) === 'Reading 2 G1a2 false false ?s=G1a2', `${await state()}: another sound, ${line(r2)}`)
const r3 = await p.say('#another', true)
const cut = (x) => x.slice(from(x), from(x) + 48000)
const other = (x, y) => { const [u, v] = [cut(x), cut(y)]; return u.filter((e, i) => Math.abs(e - v[i]) > 1e-3).length / u.length }
ok(good(r3) && other(r3.x, r2.x) > 0.5 && (await state()).startsWith('Reading 3 G1a3'), `${await state()}: ${line(r3)}`)
const d3 = await p.say('#before', true)
ok(same(d3.x)[1] < 1e-4 && (await state()).startsWith('Reading 3 G1a3'), 'Before is the homepage, also with reading 3 chosen')
const again3 = await p.say('#now', true)
ok(cut(again3.x).every((v, i) => Math.abs(v - cut(r3.x)[i]) < 1e-6), 'Now gives reading 3 again, the same samples')
const r2b = await p.say('#previous', true)
ok(cut(r2b.x).every((v, i) => Math.abs(v - cut(r2.x)[i]) < 1e-6) && (await state()).startsWith('Reading 2 '), 'Previous gives reading 2 again, the same samples')
await p.tap('#another')
await p.tap('[data-mix="Living voice"]')
ok((await p.inputValue('#code')) === encode(start({ ...MIXES['Living voice'], reading: 3 })) && (await p.getAttribute('[data-mix="Living voice"]', 'aria-pressed')) === 'true', 'a mix keeps the reading: ' + (await p.inputValue('#code')))
await p.evaluate(() => document.querySelector('[data-mix="Plain"]').click())
if ((await p.textContent('#speak')) === 'Stop') await p.tap('#speak')
await p.focus('#first')
const r1 = await p.say('#first', true)
ok(same(r1.x)[1] < 1e-4 && (await state()) === 'Reading 1 G1 true true ' && (await p.evaluate(() => document.activeElement.id)) === 'another', 'First is the homepage again; the focus goes to Another reading')

// ---- the room tone stops after the text
await p.evaluate(() => document.querySelector('[data-mix="Plain"]').click())
await p.set('tone', 1)
await p.say('#now')
await p.waitForTimeout(2500)
await p.clear()
await p.waitForTimeout(500)
const rest0 = await p.evaluate(() => window.__b.reduce((m, b) => b.reduce((q, c) => c.reduce((w, v) => Math.max(w, Math.abs(v)), q), m), 0))
ok(rest0 < 1e-6, 'room tone 1, three seconds after the text: ' + rest0.toExponential(1))
await p.set('tone', 0)
await p.set('breath', 1.5)
await p.set('room', 0.6)

// ---- sliders while he speaks
await p.fill('#text', 'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen.')
await p.waitForTimeout(700)
await p.clear()
await p.tap('#now')
await p.sounds()
await p.evaluate(() => { window.__plays = 0; const o = MessagePort.prototype.postMessage; MessagePort.prototype.postMessage = function (m, ...a) { if (m && m.type === 'play') window.__plays++; return o.call(this, m, ...a) } })
await p.set('top', -12)
await p.waitForTimeout(500)
ok((await p.evaluate(() => window.__plays)) === 0 && (await p.textContent('#speak')) === 'Stop', 'a slider after the voice (Top) acts without a new start')
await p.set('melody', 1.5)
await p.waitForTimeout(500)
ok((await p.evaluate(() => window.__plays)) === 1, 'a slider of the voice (Melody) starts the text again')
await p.tap('#speak')
await p.waitForTimeout(300)
ok((await p.textContent('#speak')) === 'Speak' && (await p.status()) === 'Stopped.', 'Stop')
await p.set('melody', 1.2)
await p.waitForTimeout(500)
ok((await p.evaluate(() => window.__plays)) === 1, 'no sound by itself after Stop')

// ---- mixes, reset, copy, link
const kept = await p.inputValue('#code')
await p.tap('[data-mix="Living voice"]')
ok((await p.inputValue('#code')) === encode(start(MIXES['Living voice'])) && (await p.getAttribute('[data-mix="Living voice"]', 'aria-pressed')) === 'true', 'mix: ' + (await p.inputValue('#code')))
await p.tap('#back')
ok((await p.inputValue('#code')) === kept, 'Back to mine: ' + kept)
await p.tap('[aria-label="Put Melody back"]')
ok((await p.inputValue('#melody')) === '1' && !(await p.inputValue('#code')).includes('m'), 'the small button puts one slider back')
await p.tap('#copy')
await p.waitForTimeout(100)
const copied = await p.evaluate(() => navigator.clipboard.readText())
ok(copied === (await p.inputValue('#code')), 'copied: ' + copied)
const again = await open('lab.html?s=' + copied)
ok((await again.inputValue('#code')) === copied && (await again.inputValue('#breath')) === '1.5' && (await again.inputValue('#top')) === '-12', 'the link gives the same sliders')
await again.goto(URL0 + 'lab.html?s=G1b1.5a4')
ok((await again.textContent('#nth')) === 'Reading 4' && (await again.inputValue('#code')) === 'G1b1.5a4', 'a link with a reading')
await again.goto(URL0 + 'lab.html?s=hello')
ok(/not correct/.test(await again.status()) && (await again.inputValue('#code')) === 'G1', 'a wrong code: ' + (await again.status()))

// ---- touch and size
const cdp = await again.context().newCDPSession(again)
await again.evaluate(() => { window.__stopped = null; document.addEventListener('touchmove', (e) => (window.__stopped = e.defaultPrevented)) })
const two = (g) => [{ x: 195 - g, y: 300 }, { x: 195 + g, y: 300 }]
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: two(20) })
for (let g = 30; g < 150; g += 20) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: two(g) })
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
ok((await again.evaluate(() => visualViewport.scale)) === 1, 'a pinch does not change the size of the page')
await again.evaluate(() => document.getElementById('melody').scrollIntoView({ block: 'center' }))
const box = await again.locator('#melody').boundingBox()
const finger = async (dx, dy) => {
  const at = (i) => [{ x: box.x + box.width * 0.7 + i * dx, y: box.y + box.height / 2 + i * dy }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) })
  for (let i = 1; i < 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) }); await again.waitForTimeout(20) }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await again.waitForTimeout(300)
  return [await again.inputValue('#melody'), await again.inputValue('#code')].join()
}
const y0 = await again.evaluate(() => scrollY)
const rest = await finger(0, -10)
ok(rest === '1,G1' && (await again.evaluate(() => scrollY)) > y0 + 50, 'a finger that scrolls over a slider does not change it: ' + rest)
await again.evaluate((y) => scrollTo(0, y), y0)
const slid = await finger(5, 0)
ok(!/^1,|,G1$/.test(slid), 'a finger along the slider changes it: ' + slid)
await again.tap('[aria-label="Put Melody back"]')
const css = await again.evaluate(() => [...document.querySelectorAll('button, input[type=range], summary, .slider label')].every((e) => getComputedStyle(e).userSelect === 'none'))
ok(css && (await again.evaluate(() => getComputedStyle(document.querySelector('#text')).userSelect !== 'none')), 'controls are not selectable, the text field is')
const small = await again.evaluate(() => [...document.querySelectorAll('button, input, summary')].filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').map((e) => [e.id || e.textContent, e.getBoundingClientRect().height]).filter((e) => e[1] < 43.5))
ok(!small.length, 'controls are 44 px high or more ' + JSON.stringify(small))
const names = await again.evaluate(() => [...document.querySelectorAll('input[type=range]')].every((e) => e.labels.length === 1 && e.getAttribute('aria-describedby') && e.getAttribute('aria-valuetext')))
ok(names, 'each slider has a label, a description and a value text')
for (const w of [320, 390]) {
  await again.setViewportSize({ width: w, height: w === 320 ? 568 : 844 })
  await again.evaluate(() => (document.querySelector('#more').open = true))
  const s = await again.evaluate(() => [document.documentElement.scrollWidth, innerWidth, ...['speak', 'before', 'now', 'another', 'previous', 'first'].map((i) => document.getElementById(i).getBoundingClientRect()).map((r) => Math.round(r.bottom))])
  ok(s[0] <= w && s.slice(2).every((y) => y <= (w === 320 ? 568 : 844)), `${w} px: page ${s[0]} px wide, the six keys end at ${s.slice(2).join(' ')}`)
}
// keyboard: the focus is never under the bar
await again.setViewportSize({ width: 390, height: 700 })
await again.evaluate(() => scrollTo(0, 0))
let under = 0
for (let i = 0; i < 45; i++) {
  await again.keyboard.press('Tab')
  const name = await again.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || e.closest('.bar')) return ''; const d = e.getBoundingClientRect().bottom - document.querySelector('.bar').getBoundingClientRect().top; return d > 1 ? `${e.id || e.textContent} ${d.toFixed(0)} px` : '' })
  if (name) under++, console.log('     under the bar: ' + name)
}
ok(!under, `keyboard: the focus was under the bar ${under} times`)
ok(!again.errors.length, 'errors: ' + (again.errors.join(' | ') || 'none'))
await again.context().close()

// ---- each slider at its ends, each mix, all lowest, all highest
if (!quick) {
  await p.fill('#text', 'Hello there. Is that clear?')
  const go = async (name, v) => {
    await p.evaluate(() => document.querySelector('[data-mix="Plain"]').click())
    for (const [k, x] of Object.entries(v)) await p.set(k, x)
    const r = await p.say('#speak')
    ok(good(r), `${name.padEnd(28)} ${line(r)}`)
  }
  for (const [k, s] of all) for (const x of [s.min, s.max]) if (x !== s.off || k === 'size') await go(`${s.name} ${s.text(x)}`, k === 'size' ? { room: 1, size: x } : { [k]: x })
  // the repairs of the vocal folds, with other sliders that change the source
  for (const v of [{ repair: 1 }, { repair: 1, pitch: 0.6 }, { repair: 2, pitch: 0.6 }, { repair: 2, pitch: 1.4 }, { repair: 2, ...MIXES['Living voice'] }, { repair: 2, body: 3, effort: 3 }]) await go(encode(start(v)), v)
  for (const [m, v] of Object.entries(MIXES)) await go(m, v)
  await p.fill('#text', TEXTS.Story) // the loudest case found: over 1 without the last stage of polish.js
  await go('voice sliders at the top', { effort: 3, body: 3, pitch: 1.2, clarity: 2, folds: 3, melody: 1.8 })
  await p.fill('#text', 'Hello there. Is that clear?')
  await go('all lowest', Object.fromEntries(all.map(([k, s]) => [k, s.min])))
  await go('all highest', Object.fromEntries(all.map(([k, s]) => [k, s.max])))
}
ok(!p.errors.length, 'errors: ' + (p.errors.join(' | ') || 'none'))

// ---- pictures
if (pic) {
  for (const [name, w, hh, dark] of [['320', 320, 568, false], ['dark', 390, 844, true], ['land', 844, 390, false]]) {
    const s = await open('lab.html?s=' + encode(start(MIXES['All, moderate'])), w, hh, { colorScheme: dark ? 'dark' : 'light' })
    await s.waitForTimeout(300)
    await s.screenshot({ path: `${pic}/lab-${name}.png` })
    if (name === 'dark') {
      for (const y of [700, 1400, 2100]) { await s.evaluate((y) => scrollTo(0, y), y); await s.screenshot({ path: `${pic}/lab-dark-${y}.png` }) }
    }
    await s.context().close()
  }
}
await browser.close()
srv.close()
console.log(fails ? `${fails} failed` : 'all passed')
process.exit(fails ? 1 : 0)
