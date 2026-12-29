// For the page tests: a server of the repository with faults on request, Chromium, and a meter on everything that goes to the loudspeaker.
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
const req = createRequire(import.meta.url)
let pw
try { pw = req('playwright') } catch { pw = req('/opt/node-tools/node_modules/playwright') }
export const root = new URL('../..', import.meta.url).pathname
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain', mp3: 'audio/mpeg' }

// `site.fault = (path) => null | 404 | text`: serve the file, nothing, or this text in its place. `site.wait = (path) => ms`: a slow network.
export function serve() {
  const site = { fault: () => null, wait: () => 0 }
  const srv = createServer(async (q, r) => {
    const p = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
    const f = site.fault(p)
    const ms = site.wait(p)
    if (ms) await new Promise((k) => setTimeout(k, ms))
    if (f === 404 || !existsSync(root + p)) return r.writeHead(404).end()
    const b = f == null ? readFileSync(root + p) : Buffer.from(f)
    const h = { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream', 'accept-ranges': 'bytes' }
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '')
    if (!m) return r.writeHead(200, { ...h, 'content-length': b.length }).end(b)
    const e = m[2] ? +m[2] : b.length - 1
    r.writeHead(206, { ...h, 'content-range': `bytes ${m[1]}-${e}/${b.length}`, 'content-length': e + 1 - m[1] }).end(b.subarray(+m[1], e + 1))
  }).listen(0)
  site.url = `http://localhost:${srv.address().port}/geckopeach/`
  site.close = () => srv.close()
  return site
}
export const launch = () => pw.chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=user-gesture-required'] })

export function counter() {
  const c = { fails: 0, ok: (good, text) => (console.log((good ? 'ok   ' : 'FAIL ') + text), good || c.fails++) }
  c.end = () => (console.log(c.fails ? c.fails + ' FAILED' : 'all passed'), process.exit(c.fails ? 1 : 0))
  return c
}

// A page at phone size. p.sound(): waits for sound. p.peak(ms): the largest level in this time. p.errors: console and page errors.
export async function phone(browser, url, { width = 390, height = 844, ...more } = {}) {
  const x = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ...more })
  const p = await x.newPage()
  p.errors = []
  p.on('pageerror', (e) => p.errors.push(e.message))
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text() + ' ' + (m.location().url || '')))
  await p.addInitScript(() => {
    window.__meters = []
    window.__contexts = [] // was each audio context made inside the press?
    const C = window.AudioContext
    if (!C) return
    window.AudioContext = class extends C { constructor(...a) { super(...a); window.__contexts.push(!!window.event && window.event.type === 'click') } }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (d, ...a) {
      if (d instanceof AudioDestinationNode) { const n = this.context.createAnalyser(); n.fftSize = 8192; connect.call(this, n); window.__meters.push(n) }
      return connect.call(this, d, ...a)
    }
    window.__peaks = () => window.__meters.map((n) => { const b = new Float32Array(n.fftSize); n.getFloatTimeDomainData(b); return b.reduce((m, v) => Math.max(m, Math.abs(v)), 0) })
    window.__said = [] // what a screen reader would say, and if our voice sounded then
    addEventListener('DOMContentLoaded', () => new MutationObserver((l) => { for (const m of l) { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; const r = e && e.closest('[role=status], [role=alert], [aria-live=polite], [aria-live=assertive]'); if (r && r.textContent.trim()) window.__said.push({ text: r.textContent.trim(), peak: Math.max(0, ...window.__peaks()) }) } }).observe(document.body, { subtree: true, childList: true, characterData: true }))
  })
  await p.goto(url)
  const level = () => p.evaluate(() => Math.max(0, ...window.__peaks()))
  p.peak = async (ms) => { let m = 0; for (const t = Date.now(); Date.now() - t < ms;) { m = Math.max(m, await level()); await p.waitForTimeout(50) } return m }
  p.sound = async (ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms;) { if ((await level()) > 0.03) return true; await p.waitForTimeout(50) } return false }
  p.state = () => p.textContent('#state')
  p.error = () => p.textContent('#error')
  p.finished = (ms = 40000) => p.waitForFunction(() => document.querySelector('#state').textContent === 'Finished.', null, { timeout: ms })
  p.end = () => x.close()
  return p
}
