// Off = the samples of today, to the last bit: both engines of a copy of master against those here.
//   git archive origin/master geckopeach | tar x -C <folder>;  node same.mjs <folder>/geckopeach
import { readFileSync } from 'node:fs'
const FS = 48000
globalThis.sampleRate = FS
globalThis.currentTime = 0
let port
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port } }
async function engines(root) {
  const processors = {}
  globalThis.registerProcessor = (name, C) => (processors[name] = C)
  const src = (f) => import(`${root}/src/${f}.js`)
  const [g2p, { spoken }, { VOICES, vowelsFor }, { NetModel, NetScore }, { Prosody }, { timedSentences }] = await Promise.all(['g2p', 'spoken', 'voices', 'net-voice', 'prosody', 'net-timing'].map(src))
  await src('net-worklet')
  const { Speaker, Tracks } = await import(`${root}/geckospeach.js`)
  await import(`${root}/geckospeach-core.js`)
  const file = (f) => readFileSync(`${root}/data/${f}`)
  const buffer = (f) => { const b = file(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
  g2p.loadLexicon(file('cmudict.txt').toString())
  const man = VOICES.man
  const table = vowelsFor(JSON.parse(file('vowels.json')), man)
  const prosody = new Prosody(JSON.parse(file('prosody-man.json')))
  const models = { man3: new NetModel(buffer('net-man3.bin'), 'man'), woman2: new NetModel(buffer('net-voices.bin'), 'woman'), man2: new NetModel(buffer('net-man2.bin')) }
  const speaker = new Speaker(file('man3.json').toString(), buffer('man3.bin'), file('words.txt').toString())
  const run = (name, options, messages) => {
    let ended = false
    port = { postMessage: (m) => (ended ||= m.type === 'ended') }
    const thread = new processors[name](options)
    for (const data of messages) thread.port.onmessage({ data })
    const out = []
    while (!ended) { const b = new Float32Array(128); thread.process([], [[b]]); out.push(...b) }
    return Float32Array.from(out)
  }
  return {
    compact(text, rate, pitch) {
      const score = speaker.score(text, rate, pitch)
      const t = new Tracks(speaker, score, FS)
      const m = [{ type: 'play', id: 1, score: t.empty(), names: t.names, steps: score.steps }]
      for (let q; (q = t.next(50)); ) m.push({ type: 'piece', id: 1, ...q })
      return run('geckospeach', {}, m)
    },
    src(voice, text, rate, pitch, physics) {
      const model = models[voice]
      const net = timedSentences(prosody, g2p.textToPhrases(spoken(text, (w) => g2p.wordVariants(w).length > 0)), man, table, model.reading({ rate, pitch, physics }))
      const s = new NetScore(model, net.sentences, net.total, net.gci, FS, net.physics)
      const m = [{ type: 'play', id: 1, c: s.empty(), names: s.names, total: net.total }]
      for (let q; (q = s.next(50)); ) m.push({ type: 'piece', id: 1, q })
      return run('geckopeach-net', { processorOptions: { voice: { values: man.values } } }, m)
    },
  }
}
const old = await engines(process.argv[2])
const now = await engines(new URL('../../..', import.meta.url).pathname.replace(/\/$/, ''))
const TEXTS = ['Hello there. Is that clear enough?', 'She sells sea shells by the sea shore, and Peter picked a peck of pickled peppers.', 'Would you like tea, or coffee? No! His house has a huge hall.']
let cases = 0, samples = 0, other = 0
const test = (name, a, b) => {
  let d = Math.abs(a.length - b.length)
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++
  cases++; samples += a.length; other += d
  if (d) console.log('DIFFERENT', name, d)
}
for (const text of TEXTS) for (const [rate, pitch] of [[1.3, 0.8], [1, 1], [1, 1.4], [1.3, 0.6]]) {
  test(`compact ${rate} ${pitch}`, old.compact(text, rate, pitch), now.compact(text, rate, pitch))
  for (const v of ['man3', 'woman2', 'man2']) test(`src ${v} ${rate} ${pitch}`, old.src(v, text, rate, pitch), now.src(v, text, rate, pitch))
}
const px = { breath: 1.5, folds: 1.5, effort: 1.5, melody: 1.3, body: 2 }
for (const v of ['man3', 'woman2', 'man2']) test(`src ${v} physics`, old.src(v, TEXTS[0], 1.3, 0.8, px), now.src(v, TEXTS[0], 1.3, 0.8, px))
console.log(`${cases} cases, ${samples} samples, ${other} different`)
process.exitCode = other ? 1 : 0
