// room.js and the page in WebKitGTK (Linux; the same family as Safari, NOT iOS). Offline: a buzz with pauses, dry, in the room, and with changes, against Chromium. Then the page itself: press Say, change "Sound", press Stop.
//   Xvfb :97 & DISPLAY=:97 WebKitWebDriver --port=4497 & node webkit.mjs http://127.0.0.1:4497 <folder of the page>
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

const [driver, folder] = process.argv.slice(2)
const type = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json' }
const server = createServer(async (q, r) => {
  const path = new URL(q.url, 'http://x').pathname
  if (path === '/blank') return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>t</title>')
  try { const d = await readFile(join(folder, path === '/' ? 'index.html' : path)); r.writeHead(200, { 'content-type': type[extname(path) || '.html'] || 'application/octet-stream' }).end(d) } catch { r.writeHead(404).end() }
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const url = `http://127.0.0.1:${server.address().port}/`
const sound = `
const { Room } = await import('/engine/room.js')
const R = 48000, n = 2 * R, x = new Float32Array(n)
let a = 0, b = 0
for (let i = 0; i < n; i++) { const on = i % R < 0.7 * R; a = 0.97 * a + (on && i % 565 === 0 ? 1 : 0); b = 0.9 * b + a - 0.97 * b * 0.1; x[i] = 0.05 * b }
const run = async (how) => {
  const c = new OfflineAudioContext(2, n + R, R), q = c.createBuffer(1, n, R); q.copyToChannel(x, 0)
  const s = c.createBufferSource(); s.buffer = q
  if (how === 'none') s.connect(c.destination); else { const room = new Room(c); if (how === 'room') room.on = true; s.connect(room.input) }
  s.start(); const y = await c.startRendering(); return [y.getChannelData(0), y.getChannelData(1)]
}
const base = await run('none'), out = {}
for (const k of ['dry', 'room']) {
  const y = await run(k); let e = 0, v = 0, d = 0, f = 0, late = 0
  y.forEach((c, j) => c.forEach((s, i) => { const h = s - base[j][i]; if (!Number.isFinite(s)) f++; e += h * h; v += base[j][i] ** 2; d = Math.max(d, Math.abs(h)); if (i > n) late = Math.max(late, Math.abs(h)) }))
  out[k] = { echoUnderVoice: +(10 * Math.log10(e / v + 1e-30)).toFixed(2), largestEcho: +d.toFixed(5), after300ms: +(20 * Math.log10(late + 1e-12)).toFixed(0), notFinite: f }
}
return out`
const c = async (m, p, b) => {
  const j = await (await fetch(driver + p, { method: m, body: b && JSON.stringify(b) })).json()
  if (j.value?.error) throw new Error(j.value.error + ' ' + j.value.message)
  return j.value
}
const s = await c('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } }), at = `/session/${s.sessionId}`
const js = (script) => c('POST', at + '/execute/sync', { script, args: [] })
const press = async (css) => c('POST', `${at}/element/${Object.values(await c('POST', at + '/element', { using: 'css selector', value: css }))[0]}/click`, {})
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
let w
try {
  await c('POST', at + '/timeouts', { script: 120000 })
  await c('POST', at + '/url', { url: url + 'blank' })
  w = await c('POST', at + '/execute/async', { script: `const done = arguments[0]; (async () => {${sound}})().then(done, (e) => done('' + e + e.stack))`, args: [] })
  console.log(s.capabilities.browserName, s.capabilities.browserVersion, JSON.stringify(w))
  await c('POST', at + '/url', { url })
  await js(`window.bad = []; addEventListener('error', (e) => bad.push(e.message)); addEventListener('unhandledrejection', (e) => bad.push('' + e.reason)); const A = AudioContext; window.made = []; window.AudioContext = class extends A { constructor(...a) { super(...a); made.push(this) } }`)
  await wait(4000)
  const look = async (name) => console.log(name.padEnd(22), JSON.stringify(await js(`return { says: [...document.querySelectorAll('[role=status], output, #state, #error')].map((e) => e.textContent.trim()).join(' | '), contexts: made.map((m) => m.state + ' ' + m.currentTime.toFixed(2)), bad }`)))
  await press('#say'); await wait(1500); await look('1.5 s after Say')
  await js(`window.radio = [...document.querySelectorAll('input[name=sound]')].find((e) => !e.checked); radio?.click(); return 1`); await wait(300); await look('after the change')
  await press('#stop'); await wait(600); await look('0.6 s after Stop')
} finally { await c('DELETE', at) }
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({ args: ['--no-sandbox'] }), page = await browser.newPage()
await page.goto(url + 'blank')
console.log('Chromium', JSON.stringify(await page.evaluate(`(async () => {${sound}})()`)))
await browser.close(); server.close()
