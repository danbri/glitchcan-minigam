// The room on the page that page.sh makes, in Chromium at phone size: beside page-check.mjs of ../../best-parts-20261231 (persons, first sound, Stop, errors), which must pass too.   node room-check.mjs <folder> [picture.png]
// A tape on the voice and one on the echo, before they meet. The voice must have the same samples with and without the room; the echo must be the voice through the response and nothing else.
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { launch, phone, counter } from '../../../tools/lib-page.mjs'
import { roomResponse } from '../../../src/polish.js'
const folder = process.argv[2]
const { size, dB } = Object.fromEntries([...readFileSync(folder + '/engine/room.js', 'utf8').matchAll(/(size|dB): (-?[\d.]+)/g)].map((m) => [m[1], +m[2]]))
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain' }
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
  if (!existsSync(folder + path)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(folder + path))
}).listen(0)
const { ok, end } = counter()
const browser = await launch()
const p = await phone(browser, `http://localhost:${server.address().port}/`)
const db = (v) => 10 * Math.log10(v + 1e-20)

await p.evaluate(() => {
  const code = `registerProcessor('tape', class extends AudioWorkletProcessor {
    process(inputs) { this.port.postMessage([currentFrame, inputs.map((i) => i.map((c) => c.slice()))]); return true } })`
  addEventListener('click', async (e) => {
    const c = window.__meters[0]?.context
    if (e.target.id === 'stop' && c) window.__stopped = c.currentTime
    if (e.target.id !== 'say' || window.__tape) return
    window.__tape = []
    while (window.__meters.length < 2) await new Promise((r) => setTimeout(r, 0))
    const x = window.__meters[0].context
    await x.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
    const tape = new AudioWorkletNode(x, 'tape', { numberOfInputs: 2 })
    window.__meters.slice(0, 2).forEach((n, k) => n.connect(tape, 0, k))
    tape.port.onmessage = ({ data }) => window.__tape.push(data)
  }, true)
})
// What is on the tape: voice (one channel), left and right of the echo, and the frame of the first sample.
async function recorded() {
  const { from, parts } = await p.evaluate(() => {
    const T = window.__tape.splice(0)
    const n = T.length * 128
    const out = [0, 1, 2].map(() => new Float32Array(n))
    T.forEach(([, [v, e]], k) => {
      if (v[0]) out[0].set(v[0], 128 * k)
      if (e[0]) { out[1].set(e[0], 128 * k); out[2].set(e[1] || e[0], 128 * k) }
    })
    const text = (x) => { const b = new Uint8Array(x.buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s) }
    return { from: T[0]?.[0], parts: out.map(text) }
  })
  const [voice, left, right] = parts.map((s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) })
  const at = voice.findIndex((v) => v !== 0)
  return { from, voice, left, right, at }
}
const TEXT = 'We walked along the river until the rain began.'
await p.fill('#text', TEXT)
await p.waitForTimeout(3000)
await p.tap('#say')
await p.finished()
await p.waitForTimeout(600)
await recorded()
const say = async (during) => {
  await p.waitForTimeout(500)
  await p.evaluate(() => (window.__tape.length = 0))
  await p.tap('#say')
  await during?.()
  await p.finished()
  await p.waitForTimeout(700)
  return recorded()
}
const same = (a, b) => {
  let other = 0
  const n = Math.min(a.voice.length - a.at, b.voice.length - b.at)
  for (let i = 0; i < n; i++) if (a.voice[a.at + i] !== b.voice[b.at + i]) other++
  return other
}

// 1. room, dry, changes while it speaks
const wet = await say()
const seconds = (wet.voice.length - wet.voice.slice().reverse().findIndex((v) => v !== 0) - wet.at) / 48000
const h = roomResponse(48000, size)
const echo = wet.left.reduce((s, v) => s + v * v, 0)
let fault = 0
for (const [k, side] of [wet.left, wet.right].entries()) {
  for (let i = wet.at; i < wet.voice.length; i += 97) { // each 97th sample is enough
    let y = 0
    for (let j = Math.min(h[k].length - 1, i - wet.at); j >= 0; j--) y += h[k][j] * wet.voice[i - j]
    fault = Math.max(fault, Math.abs(y * 10 ** (dB / 20) - side[i]))
  }
}
ok(seconds > 2 && echo > 0, `in the room: ${seconds.toFixed(1)} s of voice, echo ${(db(echo) - db(wet.voice.reduce((s, v) => s + v * v, 0))).toFixed(1)} dB under it`)
ok(fault < 1e-5, `the echo is the voice through the response of ${size} at ${dB} dB, largest fault ${fault.toExponential(1)}`)
await p.check('[name=sound][value=dry]')
const dry = await say()
ok(dry.left.every((v) => v === 0) && dry.right.every((v) => v === 0), 'dry: no echo at all')
ok(same(wet, dry) === 0, `the voice has the same samples dry and in the room: ${same(wet, dry)} of ${dry.voice.length - dry.at} other`)
const changed = await say(async () => {
  await p.sound()
  for (const v of ['room', 'dry', 'room', 'dry', 'room']) { await p.check(`[name=sound][value=${v}]`); await p.waitForTimeout(330) }
})
ok(same(changed, dry) === 0, `five changes while it speaks: the voice keeps its samples, ${same(changed, dry)} other`)
// a click: a step of the echo between two samples that is larger than any step of the echo without changes
const step = (x) => { let m = 0; for (let i = 2; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - 2 * x[i - 1] + x[i - 2])); return m }
ok(step(changed.left) <= 1.02 * step(wet.left) && changed.left.some((v) => v !== 0), `no click: largest bend of the echo ${step(changed.left).toFixed(5)} with changes, ${step(wet.left).toFixed(5)} without`)

// 2. loudness (BS.1770, no gate), full and behind a phone filter, two ears and mono
const biquad = (x, [b0, b1, b2, a1, a2]) => { let [x1, x2, y1, y2] = [0, 0, 0, 0]; return x.map((v) => { const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; return y }) }
const K = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]]
const w = 2 * Math.PI * 450 / 48000
const high = (q) => { const a = Math.sin(w) / (2 * q); const c = Math.cos(w); return [(1 + c) / 2, -(1 + c), (1 + c) / 2, -2 * c, 1 - a].map((v) => v / (1 + a)) }
const power = (channels, phoneLike) => channels.reduce((s, x) => s + [...K, ...(phoneLike ? [high(0.54), high(1.31)] : [])].reduce(biquad, Float64Array.from(x)).reduce((t, v) => t + v * v, 0), 0)
const both = [wet.left, wet.right].map((e) => e.map((v, i) => v + wet.voice[i]))
const mono = both[0].map((v, i) => (v + both[1][i]) / 2)
const loud = [[both, [wet.voice, wet.voice]], [[mono], [wet.voice]]].flatMap(([a, b]) => [false, true].map((f) => db(power(a, f)) - db(power(b, f))))
ok(loud.every((v) => Math.abs(v) <= 0.5), `loudness of the room against dry: two ears ${loud[0].toFixed(2)} dB, behind a phone filter ${loud[1].toFixed(2)}, mono ${loud[2].toFixed(2)}, mono phone ${loud[3].toFixed(2)}`)
const top = Math.max(...both.map((x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)))
ok(top < 1, `highest sample ${top.toFixed(2)}`)

// 3. Stop, at eight places, in the room; 0.001 = -60 dB
await p.check('[name=sound][value=room]')
const times = []
for (let k = 0; k < 8; k++) {
  await p.waitForTimeout(400)
  await p.evaluate(() => (window.__tape.length = 0))
  await p.tap('#say')
  await p.sound()
  await p.waitForTimeout(150 + 210 * k)
  await p.tap('#stop')
  await p.waitForTimeout(600)
  const t = await recorded()
  let last = 0
  for (let i = 0; i < t.voice.length; i++) if (Math.abs(t.voice[i] + t.left[i]) > 0.001 || Math.abs(t.voice[i] + t.right[i]) > 0.001) last = i
  times.push(1000 * ((t.from + last) / 48000 - (await p.evaluate(() => window.__stopped))))
}
ok(Math.max(...times) < 300 && (await p.state()) === 'Stopped.', `after Stop voice and echo are silent in ${times.map((t) => t.toFixed(0)).join(', ')} ms`)

// 4. keys, names, size of the targets
await p.focus('[name=sound][value=room]')
await p.keyboard.press('ArrowDown')
ok(await p.isChecked('[name=sound][value=dry]'), 'arrow key: from the room to dry')
await p.keyboard.press('ArrowUp')
const groups = await p.evaluate(() => [...document.querySelectorAll('fieldset')].map((f) => ({ legend: f.querySelector('legend').textContent, note: document.getElementById(f.getAttribute('aria-describedby'))?.textContent, low: Math.min(...[...f.querySelectorAll('label')].map((l) => l.getBoundingClientRect().height)) })))
ok(groups.length === 2 && groups.every((g) => g.legend && g.note && g.low >= 44), 'groups with name, note and targets of 44 px or more: ' + groups.map((g) => `${g.legend} ${g.low}`).join(', '))
const heads = await p.evaluate(() => [...document.querySelectorAll('h1, h2, h3')].map((h) => h.tagName).join(' '))
ok(/^H1( H2)*$/.test(heads), 'headings ' + heads)
ok(await p.evaluate(() => window.__contexts.length === 1 && window.__contexts[0]), 'one audio context, made in the press')
await p.waitForTimeout(500)
const said = await p.evaluate(() => window.__said)
ok(said.every((s) => s.peak < 0.01), 'a screen reader never speaks over the voice: ' + [...new Set(said.map((s) => s.text))].join(' '))

// 5. cost: a minute of noise through the room, without the loudspeaker
const cost = await p.evaluate(async (url) => {
  const { Room } = await import(url)
  const run = async (use, on) => {
    const c = new OfflineAudioContext(2, 60 * 48000, 48000)
    const b = c.createBuffer(1, 60 * 48000, 48000)
    b.getChannelData(0).forEach((_, i, x) => (x[i] = Math.random() - 0.5))
    const s = new AudioBufferSourceNode(c, { buffer: b })
    if (use) { const r = new Room(c); r.on = on; s.connect(r.input) } else s.connect(c.destination)
    s.start()
    const t = performance.now()
    await c.startRendering()
    return performance.now() - t
  }
  await run(true, true)
  const t = performance.now(); Room.prepare(); const again = performance.now() - t
  const r = {}
  for (const [n, u, o] of [['none', false], ['dry', true, false], ['room', true, true]]) r[n] = Math.min(await run(u, o), await run(u, o), await run(u, o)) / 600
  return { ...r, again }
}, readFileSync(folder + '/index.html', 'utf8').match(/'(\.\/engine\/room\.js[^']*)'/)[1])
ok(cost.room - cost.none < 3, `cost in % of one core: no room ${cost.none.toFixed(2)}, dry ${cost.dry.toFixed(2)}, room ${cost.room.toFixed(2)}`)
if (process.argv[3]) await p.screenshot({ path: process.argv[3], fullPage: true })
ok(!p.errors.length, 'no errors ' + p.errors.join(' | '))
await browser.close()
server.close()
end()
