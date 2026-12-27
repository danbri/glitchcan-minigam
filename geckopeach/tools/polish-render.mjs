// Man 3 (rate 1.3, pitch 0.8) through the chain of src/polish.js, offline in headless Chromium.
//   NODE_PATH=<folder with playwright> node polish-render.mjs "Text." out.wav [room=0.4 near=6 ...] [voice=man3 rate=1.3 pitch=0.8]     one 16-bit WAV, two channels
//   ... polish-render.mjs --test [out dir]    the checks and the table of research/polish-20261224/README.md
// The voice is made by the page's own modules, then OfflineAudioContext does the last part of net-player.js (gain, limiter) and the chain.
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const TYPE = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' }
const server = createServer((q, r) => {
  const p = normalize(decodeURIComponent(q.url.split('?')[0]))
  if (p === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>polish</title>')
  try {
    const b = readFileSync(root + p)
    r.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream' }).end(b)
  } catch {
    r.writeHead(404).end()
  }
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] })
const page = await browser.newPage()
page.on('pageerror', (e) => console.error('page:', e.message))
page.on('console', (m) => m.type() === 'error' && console.error('page:', m.text()))
await page.goto(`http://127.0.0.1:${server.address().port}/`)

// In the page: say(text) -> samples of the voice; run(samples, values) -> two channels
await page.evaluate(async () => {
  const at = (p) => import('/src/' + p)
  const [{ NetVoice }, { polish, PARAMS }, { textToPhrases, wordVariants }, { spoken }, { timedSentences }, { NetScore, fill }, { ControlVoice }, { VOICES, vowelsFor }, { withValues }, T, { CONS_KNOBS }, { OMEGA }, { VOICE_KNOBS }] = await Promise.all(
    ['net-player.js', 'polish.js', 'g2p.js', 'spoken.js', 'net-timing.js?v=20261224reading', 'net-voice.js?v=20261224reading', 'control-voice.js', 'voices.js', 'voice-values.js', 'tract-core.js', 'phonemes.js', 'articulators.js', 'voices.js'].map(at),
  )
  const tables = { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: T.SOURCE_KNOBS, ACOUSTIC: T.ACOUSTIC, LATERAL_KNOBS: T.LATERAL_KNOBS, TRACT_KNOBS: T.TRACT_KNOBS, OMEGA }
  const R = 48000
  const lab = (window.lab = { NetVoice, polish, PARAMS, R })
  lab.say = async (text, { voice = 'man3', rate = 1.3, pitch = 0.8 } = {}) => {
    const f = NetVoice.preload(voice)
    const [model, table, prosody] = await Promise.all([f.model, f.vowels, f.prosody, f.lexicon])
    const V = VOICES.man
    const s = timedSentences(prosody, textToPhrases(spoken(text, (w) => wordVariants(w).length > 0)), V, vowelsFor(table, V), model.reading({ rate, pitch }))
    const net = new NetScore(model, s.sentences, s.total, s.gci, R)
    const c = net.empty()
    for (let q; (q = net.next(50)); ) fill(c, net.names, q)
    return withValues(V, tables, () => {
      const v = new ControlVoice(R, c)
      const y = new Float32Array(Math.floor(v.end * R))
      v.render(y)
      return y
    })
  }
  // `values` null: no chain (the page of now). tail: seconds after the voice.
  lab.run = async (x, values, { tail = 0.7, player = true } = {}) => {
    const n = x.length + Math.round(tail * R)
    const ctx = new OfflineAudioContext(2, n, R)
    const b = ctx.createBuffer(1, x.length, R)
    b.copyToChannel(x, 0)
    const s = ctx.createBufferSource()
    s.buffer = b
    let end = s
    if (player) {
      const g = ctx.createGain()
      g.gain.value = 1.12
      const l = ctx.createDynamicsCompressor()
      l.threshold.value = -3
      l.knee.value = 0
      l.ratio.value = 20
      l.attack.value = 0.002
      l.release.value = 0.1
      end = s.connect(g).connect(l)
    }
    if (values) {
      const p = polish(ctx)
      for (const [k, v] of Object.entries(values)) p.set(k, v)
      end.connect(p.input)
      end = p.output
    }
    end.connect(ctx.destination)
    s.start()
    const t = performance.now()
    const y = await ctx.startRendering()
    lab.ms = performance.now() - t
    return [y.getChannelData(0), y.getChannelData(1)]
  }
  lab.pack = ([l, r]) => {
    const q = new Int16Array(2 * l.length)
    l.forEach((v, i) => {
      q[2 * i] = Math.round(32767 * Math.max(-1, Math.min(1, v)))
      q[2 * i + 1] = Math.round(32767 * Math.max(-1, Math.min(1, r[i])))
    })
    const b = new Uint8Array(q.buffer)
    let s = ''
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
    return btoa(s)
  }
})
function wav(file, base64) {
  const d = Buffer.from(base64, 'base64')
  const h = Buffer.alloc(44)
  h.write('RIFF', 0)
  h.writeUInt32LE(36 + d.length, 4)
  h.write('WAVEfmt ', 8)
  h.writeUInt32LE(16, 16)
  h.writeUInt16LE(1, 20)
  h.writeUInt16LE(2, 22)
  h.writeUInt32LE(48000, 24)
  h.writeUInt32LE(192000, 28)
  h.writeUInt16LE(4, 32)
  h.writeUInt16LE(16, 34)
  h.write('data', 36)
  h.writeUInt32LE(d.length, 40)
  writeFileSync(file, Buffer.concat([h, d]))
}
const say = async (file, text, values, opts = {}) => wav(file, await page.evaluate(async ([t, v, o]) => lab.pack(await lab.run((lab.voices ||= {})[t + JSON.stringify(o)] ||= await lab.say(t, o), v)), [text, values, opts]))

const [a, out, ...rest] = process.argv.slice(2)
try {
  if (a !== '--test') {
    const o = Object.fromEntries(rest.map((x) => x.split('=')).map(([k, v]) => [k, k === 'voice' ? v : +v]))
    const { voice = 'man3', rate = 1.3, pitch = 0.8, ...values } = o
    await say(out, a, values, { voice, rate, pitch })
  } else {
    const { test } = await import('../research/polish-20261224/test.mjs')
    if (out) mkdirSync(out, { recursive: true })
    await test({ page, say, out, root })
  }
} finally {
  await browser.close()
  server.close()
}
