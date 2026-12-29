// Glassvoice speaks texts: its own, unchanged worker in headless Chromium, from a local server. Writes 48 kHz WAV files.
//   node glass.mjs <glassvoice>/web <texts.json {id: text}> <out dir> [quality=hd|fast|studio] [speaker=jerry|thomas|...] [probe=1] [pitchSt=<semitones of the page's slider>] [burst=0, only with probe=1]
// hd = "Pure 3D v25", fast = "Fast 3.2 MB v25", studio = with the neural sharpener (only as a control of the proof).
// probe=1: probe-worker.js records what live-sim.wasm gave; this program then compares it with the WAV, sample by sample.
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { loadavg } from 'node:os'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')

const [web, textFile, out, ...more] = process.argv.slice(2)
const o = { quality: 'hd', speaker: 'jerry', ...Object.fromEntries(more.map((x) => x.split('='))) }
const texts = JSON.parse(readFileSync(textFile))
mkdirSync(out, { recursive: true })
const HERE = new URL('./', import.meta.url).pathname
const TYPES = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.html': 'text/html' }
const sent = {}
const server = createServer((q, a) => {
  const path = normalize(decodeURIComponent(q.url.split('?')[0]))
  if (path === '/empty.html') return a.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>test</title>')
  const file = path === '/probe-worker.js' ? HERE + 'probe-worker.js' : join(web, path)
  try {
    if (!statSync(file).isFile()) throw 0
    const b = readFileSync(file)
    sent[path] = b.length
    a.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b)
  } catch { a.writeHead(404).end() }
}).listen(0, '127.0.0.1')
await new Promise((r) => server.on('listening', r))
const base = `http://127.0.0.1:${server.address().port}/`

const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] })
const page = await browser.newPage()
await page.goto(base + 'empty.html')
await page.evaluate((src) => {
  window.w = new Worker(src)
  window.n = 0
  const b64 = (buffer) => { const u = new Uint8Array(buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }
  window.say = (payload) => new Promise((done, fail) => {
    const id = ++window.n
    const t = performance.now()
    const stages = []
    w.onmessage = ({ data: m }) => {
      if (m.type === 'progress' || m.type === 'status') return stages.push([+(performance.now() - t).toFixed(0), m.stage || m.text])
      if (m.type === 'error') return fail(new Error(m.message))
      if (m.id !== id) return
      const wall = performance.now() - t
      const r = { wall, wav: b64(m.wavBuf), stages: stages.filter((s, i) => !i || s[1] !== stages[i - 1][1]) }
      for (const k of ['quality', 'durationS', 'nnMs', 'renderS', 'totalS', 'phones', 'preset']) r[k] = m[k]
      if (m.probe) {
        const all = new Float32Array(m.probe.sim.reduce((s, x) => s + x.length, 0))
        let at = 0
        for (const x of m.probe.sim) { all.set(x, at); at += x.length }
        r.probe = { ...m.probe, blocks: m.probe.sim.length, sim: b64(all.buffer) }
      }
      done(r)
    }
    w.onerror = (e) => fail(new Error(e.message))
    w.postMessage({ cmd: 'tts', id, style: 'default', rate: 1, foldDelta: 0, tractDelta: 0, ...payload })
  })
}, o.probe ? 'probe-worker.js' + (o.burst === '0' ? '?burst=0' : '') : 'playground-worker.js?v=25')

const info = { about: 'Glassvoice, unchanged worker in headless Chromium', options: o, chromium: browser.version(), clips: {} }
for (const [id, text] of Object.entries(texts)) {
  const load = loadavg()[0]
  const r = await page.evaluate((p) => window.say(p), { text, speaker: o.speaker, quality: o.quality, pitchSt: +(o.pitchSt || 0) })
  const wav = Buffer.from(r.wav, 'base64')
  writeFileSync(`${out}/${id}.wav`, wav)
  const c = { text, load: +load.toFixed(2), seconds: +r.durationS.toFixed(2), wall_s: +(r.wall / 1000).toFixed(3), nn_ms: r.nnMs, physics_s: r.renderS, total_s: r.totalS, quality: r.quality, preset: r.preset, phones: r.phones.join(' ') }
  if (!Object.keys(info.clips).length) { c.first = true; c.stages = r.stages; info.download = { ...sent } }
  if (r.probe) {
    const b = Buffer.from(r.probe.sim, 'base64')
    const sim = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).subarray(42 * 480) // the worker drops 42 blocks, the start
    const pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + 44, wav.byteOffset + wav.length))
    let xy = 0
    let xx = 0
    for (let i = 0; i < pcm.length; i++) { xy += sim[i] * pcm[i]; xx += sim[i] * sim[i] }
    const gain = xy / xx
    let worst = 0
    let e = 0
    for (let i = 0; i < pcm.length; i++) { const d = Math.abs(pcm[i] - gain * sim[i]); worst = Math.max(worst, d); e += d * d }
    c.proof = { calls: r.probe.calls, imports: r.probe.imports, memory: r.probe.memory, blocks: r.probe.blocks, samples_wav: pcm.length, samples_sim: sim.length, gain: +gain.toFixed(2),
      largest_difference_in_steps_of_16_bit: +worst.toFixed(3), rms_difference: +Math.sqrt(e / pcm.length).toFixed(3) }
  }
  info.clips[id] = c
  console.log(id, c.seconds, 's of sound in', c.wall_s, 's; network', c.nn_ms, 'ms, physics', c.physics_s, 's, load', c.load, c.proof ? JSON.stringify(c.proof) : '')
}
writeFileSync(`${out}/info.json`, JSON.stringify(info, null, 1))
await browser.close()
server.close()
