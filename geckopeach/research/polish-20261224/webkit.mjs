// The chain of src/polish.js in WebKitGTK (Linux; not iOS). Offline: the same input as in Chromium, level and peak of each set.
//   Xvfb :97 & DISPLAY=:97 WebKitWebDriver --port=4497 & node webkit.mjs http://127.0.0.1:4497 [url of the geckopeach folder]
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const [driver] = process.argv.slice(2)
const code = readFileSync(new URL('../../src/polish.js', import.meta.url))
const server = createServer((q, r) => (q.url === '/polish.js' ? r.writeHead(200, { 'content-type': 'text/javascript' }).end(code) : r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>t</title>')))
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const url = `http://127.0.0.1:${server.address().port}/`

// In the browser: a buzz of 85 Hz with pauses through each set
const job = `
const { polish } = await import('/polish.js')
const R = 48000, n = 3 * R, x = new Float32Array(n)
let a = 0, b = 0
for (let i = 0; i < n; i++) { const on = i % R < 0.7 * R; a = 0.97 * a + (on && i % 565 === 0 ? 1 : 0); b = 0.9 * b + a - 0.97 * b * 0.1; x[i] = 0.05 * b }
const run = async (v) => {
  const c = new OfflineAudioContext(2, n + R, R), q = c.createBuffer(1, n, R); q.copyToChannel(x, 0)
  const s = c.createBufferSource(); s.buffer = q
  if (v) { const p = polish(c); for (const k in v) p.set(k, v[k]); s.connect(p.input); p.output.connect(c.destination) } else s.connect(c.destination)
  s.start(); const y = await c.startRendering(); return [y.getChannelData(0), y.getChannelData(1)]
}
const base = await run(null), out = {}
const sets = { zero: {}, 'room 1': { room: 1 }, 'size 1': { room: 0.5, size: 1 }, 'near 12': { near: 12 }, 'presence -12': { presence: -12 }, 'top -18': { top: -18 }, 'soft .5': { soft: 0.5 }, 'soft 1': { soft: 1 }, 'tone 1': { tone: 1 }, all: { room: 1, size: 1, near: 12, presence: 9, top: 6, soft: 1, tone: 1 } }
for (const k in sets) {
  const y = await run(sets[k]); let e = 0, m = 0, d = 0, f = 0
  y.forEach((c, j) => c.forEach((v, i) => { if (!Number.isFinite(v)) f++; e += v * v; m = Math.max(m, Math.abs(v)); d += v !== base[j][i] }))
  const tail = y[0].subarray(n - 0.1 * R, n).reduce((s, v) => s + v * v, 0) / (0.1 * R)
  out[k] = [+(10 * Math.log10(e / 2 / n)).toFixed(1), +m.toFixed(2), +(10 * Math.log10(tail + 1e-12)).toFixed(0), d === 0, f]
}
return out`

const c = async (m, p, b) => {
  const r = await fetch(driver + p, { method: m, body: b && JSON.stringify(b) })
  const j = await r.json()
  if (j.value?.error) throw new Error(j.value.error + ' ' + j.value.message)
  return j.value
}
const s = await c('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } })
let w
try {
  await c('POST', `/session/${s.sessionId}/timeouts`, { script: 120000 })
  await c('POST', `/session/${s.sessionId}/url`, { url })
  w = await c('POST', `/session/${s.sessionId}/execute/async`, { script: `const done = arguments[0]; (async () => {${job}})().then(done, (e) => done('' + e + e.stack))`, args: [] })
} finally {
  await c('DELETE', '/session/' + s.sessionId)
}
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({ args: ['--no-sandbox'] })
const page = await browser.newPage()
await page.goto(url)
const g = await page.evaluate(`(async () => {${job}})()`)
await browser.close()
server.close()
if (typeof w === 'string') throw new Error(w)
console.log(s.capabilities.browserName, s.capabilities.browserVersion, 'and Chromium: level dBFS, peak, level in a pause, same samples as no chain, not finite')
for (const k in g) console.log(k.padEnd(14), JSON.stringify(w[k]).padEnd(36), JSON.stringify(g[k]))
