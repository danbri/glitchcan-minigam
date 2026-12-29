// The page (index.html) in Chromium with other data files: types a text, presses Speak, records the loudspeaker, compares it with the sound of Node.
//   node browser.mjs <folder that has geckopeach/> <texts.json> <folder with <id>.wav of say.mjs> <out dir> [ids]
import { createServer } from 'node:http'
import { readFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { writeWav } from '../../../tools/analysis.mjs'
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright')
const [root, texts, wavs, out, ids = 't2,k3,f14'] = process.argv.slice(2); mkdirSync(out, { recursive: true })
const T = JSON.parse(readFileSync(texts)), TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css' }
const srv = createServer((q, r) => { try { const p = root + decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(p)) } catch { r.writeHead(404).end() } }).listen(0)
const browser = await chromium.launch({ headless: true, executablePath: '/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome', args: ['--no-sandbox'] })
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(), faults = []
page.on('pageerror', (e) => faults.push(e.message)); page.on('console', (m) => m.type() === 'error' && faults.push(m.text()))
await page.addInitScript(() => {
  const code = `registerProcessor('tap', class extends AudioWorkletProcessor { process(i) { this.port.postMessage(i[0][0] ? i[0][0].slice() : new Float32Array(128)); return true } })`, url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), connect = AudioNode.prototype.connect
  window.__b = []
  AudioNode.prototype.connect = function (d, ...a) {
    if (d instanceof AudioDestinationNode) this.context.audioWorklet.addModule(url).then(() => { window.__fs = this.context.sampleRate; const n = new AudioWorkletNode(this.context, 'tap'); n.port.onmessage = (e) => window.__b.push(e.data); connect.call(this, n) })
    return connect.call(this, d, ...a)
  }
})
await page.goto(`http://localhost:${srv.address().port}/geckopeach/`); await page.waitForTimeout(1500)
// the first press starts the recorder; its sound is not used
await page.fill('#text', 'Hello.'); await page.tap('#speak'); await page.waitForTimeout(3000)
const read = (f) => { const b = readFileSync(f), a = b.indexOf('data') + 8, bits = b.readUInt16LE(34), n = (b.length - a) / (bits / 8); return Float64Array.from({ length: n }, (_, i) => (bits === 16 ? b.readInt16LE(a + 2 * i) / 32768 : b.readFloatLE(a + 4 * i))) }
let bad = 0
for (const id of ids.split(',')) {
  await page.fill('#text', T[id]); await page.evaluate(() => (window.__b = [])); await page.tap('#speak'); const ref = read(`${wavs}/${id}.wav`)
  await page.waitForTimeout((ref.length / 48000) * 1000 + 2500)
  const { fs, x } = await page.evaluate(() => { const x = new Float32Array(window.__b.length * 128); window.__b.forEach((b, i) => x.set(b, i * 128)); return { fs: window.__fs, x: Array.from(x) } })
  let best = [0, 0]; const near = (lag, step) => { let c = 0, a = 0, b = 0; for (let i = 0; i < ref.length; i += step) { const v = x[i + lag] || 0; c += v * ref[i]; a += v * v; b += ref[i] ** 2 } return c / Math.sqrt(a * b + 1e-20) }
  const start = x.findIndex((v) => Math.abs(v) > 1e-3), s0 = ref.findIndex((v) => Math.abs(v) > 1e-3)
  for (let l = Math.max(0, start - s0 - 2400); l < start - s0 + 2400; l++) { const c = near(l, 7); if (c > best[0]) best = [c, l] }
  const c = near(best[1], 1), peak = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0); if (!(c > 0.9)) bad++
  console.log(`${id}: ${fs} Hz, peak ${peak.toFixed(2)}, correlation with the sound of Node ${c.toFixed(6)} (all samples, at the loudspeaker)`); writeWav(`${out}/page-${id}.wav`, Float32Array.from(x), fs)
}
console.log(faults.length ? 'FAULTS ' + faults.join(' | ') : 'no error of the page'); await browser.close(); srv.close(); process.exit(bad || faults.length ? 1 : 0)
