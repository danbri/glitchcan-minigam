// Work of the audio thread, both engines, today against the repairs: ms for 1 s of sound, median and best of n runs in turn.
//   node speed.mjs [runs]                    Node
//   node speed.mjs [runs] --chromium         the same loop inside a page of headless Chromium (main thread, no sound device)
import { readFileSync, existsSync } from 'node:fs'
const runs = +(process.argv[2] || 7)
const TEXT = 'The old harbour was quiet when we arrived, and the last ferry had already gone.'
// Runs in Node and in the page. root: address or path of geckopeach/. file(name, as) reads a data file.
async function measure(root, runs, TEXT, file) {
  const [{ Speaker, Tracks }, { Voice, nextSample }] = await Promise.all([import(root + 'geckospeach.js'), import(root + 'geckospeach-core.js')])
  const at = (f) => import(root + 'src/' + f + '.js')
  const [g2p, { spoken }, { VOICES, VOICE_KNOBS, vowelsFor }, { NetModel, NetScore, fill }, { Prosody }, { timedSentences }, { ControlVoice }, { withValues }, T, { CONS_KNOBS }, { OMEGA }] = await Promise.all(['g2p', 'spoken', 'voices', 'net-voice', 'prosody', 'net-timing', 'control-voice', 'voice-values', 'tract-core', 'phonemes', 'articulators'].map(at))
  const speaker = new Speaker(await file('man3.json', 'text'), await file('man3.bin', 'buffer'), await file('words.txt', 'text'))
  g2p.loadLexicon(await file('cmudict.txt', 'text'))
  const man = VOICES.man
  const table = vowelsFor(JSON.parse(await file('vowels.json', 'text')), man)
  const prosody = new Prosody(JSON.parse(await file('prosody-man.json', 'text')))
  const model = new NetModel(await file('net-man3.bin', 'buffer'), 'man')
  const tables = { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: T.SOURCE_KNOBS, ACOUSTIC: T.ACOUSTIC, LATERAL_KNOBS: T.LATERAL_KNOBS, TRACT_KNOBS: T.TRACT_KNOBS, OMEGA }
  const FS = 48000
  const ways = {}
  for (const repair of [0, 1, 2]) {
    const score = speaker.score(TEXT, 1.3, 0.8, repair)
    const tr = new Tracks(speaker, score, FS)
    const s = tr.empty()
    for (let q; (q = tr.next(50)); ) {
      tr.names.forEach((name, j) => s.tracks[name].set(q.rows.subarray(j * q.count, (j + 1) * q.count), q.from))
      s.pulses.slack.set(q.slack, q.firstPulse); s.pulses.level.set(q.level, q.firstPulse); s.pulses.weights.set(q.weights, 5 * q.firstPulse)
    }
    ways['compact ' + repair] = () => { const v = new Voice(FS, s), n = Math.floor(v.end * FS), out = new Float32Array(128); const t = performance.now(); for (let i = 0; i < n; i++) out[i & 127] = nextSample(v); return (performance.now() - t) / (n / FS) }
    const net = timedSentences(prosody, g2p.textToPhrases(spoken(TEXT, (w) => g2p.wordVariants(w).length > 0)), man, table, model.reading({ rate: 1.3, pitch: 0.8 }))
    const N = new NetScore(model, net.sentences, net.total, net.gci, FS, undefined, { repair, pitch: 0.8 })
    const c = N.empty()
    for (let q; (q = N.next(50)); ) fill(c, N.names, q)
    ways['src ' + repair] = () => withValues(man, tables, () => { const v = new ControlVoice(FS, c), y = new Float32Array(128), n = Math.floor(v.end * FS / 128); const t = performance.now(); for (let i = 0; i < n; i++) v.render(y); return (performance.now() - t) / (n * 128 / FS) })
  }
  const got = {}
  for (let r = 0; r < runs + 2; r++) for (const [k, f] of Object.entries(ways)) { const ms = f(); if (r > 1) (got[k] ||= []).push(ms) }
  return Object.fromEntries(Object.entries(got).map(([k, v]) => [k, { median: +v.sort((a, b) => a - b)[v.length >> 1].toFixed(0), best: +v[0].toFixed(0) }]))
}
const root = new URL('../../../', import.meta.url)
if (!process.argv.includes('--chromium')) {
  console.log('Node', process.version, JSON.stringify(await measure(root.href, runs, TEXT, async (f, as) => { const b = readFileSync(new URL('data/' + f, root)); return as === 'text' ? b.toString() : b.buffer.slice(b.byteOffset, b.byteOffset + b.length) })))
} else {
  const { createServer } = await import('node:http')
  const { createRequire } = await import('node:module')
  const { chromium } = createRequire(import.meta.url)(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright')
  const server = createServer((q, r) => { const p = q.url.split('?')[0]; if (p === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html>'); try { r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }).end(readFileSync(new URL('.' + p, root))) } catch { r.writeHead(404).end() } }).listen(0)
  const base = `http://localhost:${server.address().port}/`
  const browser = await chromium.launch({ args: ['--no-sandbox'] })
  const page = await browser.newPage()
  await page.goto(base)
  const code = `(${measure})('${base}', ${runs}, ${JSON.stringify(TEXT)}, (f, as) => fetch('${base}data/' + f).then((r) => (as === 'text' ? r.text() : r.arrayBuffer())))`
  console.log('Chromium', browser.version(), JSON.stringify(await page.evaluate(code)))
  await browser.close()
  server.close()
}
