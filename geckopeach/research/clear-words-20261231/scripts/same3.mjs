// Two pages in Node: the same samples from the same text while the option is off, and the option at other speeds, pitches and sample rates.
//   node same3.mjs <folder of the page before> <folder of the page of page3.sh>
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
const [before, after] = process.argv.slice(2)
const processors = {}; let port = null
globalThis.AudioWorkletProcessor = class { constructor() { this.port = port } }
globalThis.registerProcessor = (n, c) => (processors[n] = c)
async function engine(page) {
  const { resolve } = await import('node:path')
  const E = resolve(page) + '/engine/'
  const tag = /geckospeach\.js(\?v=\w+)/.exec(readFileSync(E + 'new-voice.js', 'utf8'))[1]
  const { NewSpeaker, NewVoice } = await import(E + 'new-voice.js' + tag)
  delete processors['geckospeach-long']
  await import(E + 'new-voice-core.js' + tag)
  const Thread = processors['geckospeach-long']
  const d = (f) => readFileSync(E + 'data/' + f)
  const pair = (f) => [d(f + '.json').toString(), d(f + '.bin').slice().buffer]
  const speaker = new NewSpeaker(...pair('new-voice'), d('words.txt').toString())
  speaker.addReadings(...pair('new-voice-readers')); speaker.addLengths(...pair('new-voice-lengths'))
  speaker.addRhythm('away', ...pair('new-voice-away'))
  if (existsSync(E + 'data/new-voice-correction.json')) (speaker.addCorrection(...pair('new-voice-correction')), existsSync(E + 'data/new-voice-correction-sharp.json') && speaker.addCorrection(...pair('new-voice-correction-sharp'), 'sharp'))
  return (text, person, { rate = 1, pitch = 1, fs = 48000, folds = 'none' } = {}) => {
    globalThis.sampleRate = fs; globalThis.currentTime = 0
    const score = speaker.score(text, rate, pitch, folds, person)
    const tracks = NewVoice.prototype.tracksOf.call({ speaker, ctx: { sampleRate: fs } }, score)
    let ended = false, more = true; const out = []
    port = { postMessage: (m) => (ended ||= m.type === 'ended') }
    const thread = new Thread({}); const post = (data) => thread.port.onmessage({ data: structuredClone(data) })
    post({ type: 'play', id: 1, score: tracks.empty(), names: tracks.names, steps: score.steps })
    const next = (n) => { const q = tracks.next(n); if (q) post({ type: 'piece', id: 1, ...q }); return q }
    next(14)
    while (!ended) {
      while (more && tracks.done * 0.01 < (out.length * 128) / fs + 0.6) more = next(10)
      const b = new Float32Array(128); thread.process([], [[b]]); out.push(b); globalThis.currentTime += 128 / fs
      if (out.length > 60000) throw new Error('no end')
    }
    const s = new Float32Array(out.length * 128); out.forEach((b, i) => s.set(b, 128 * i)); return s
  }
}
const a = await engine(before), b = await engine(after)
const T = ['I left my keys on the kitchen table again.', 'She says that every fish in this pond is older than the house. Do you believe her?']
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex').slice(0, 16)
const about = (x, fs = 48000) => { let p = 0, e = 0; for (const v of x) { if (!Number.isFinite(v)) return 'NOT FINITE'; p = Math.max(p, Math.abs(v)); e += v * v } return `${(x.length / fs).toFixed(2)} s, peak ${p.toFixed(2)}, level ${(10 * Math.log10(e / x.length)).toFixed(1)} dB` }
for (const who of ['man9', 'woman9', 'man8', 'folds9']) for (const t of T) { const [x, y] = [a(t, who, { folds: 'breath' }), b(t, who, { folds: 'breath' })]; console.log(sha(x) === sha(y) ? 'ok   same samples' : 'FAIL other samples', who, sha(x), sha(y)) }
for (const who of ['manclear', 'mansharpclear']) for (const o of [{}, { rate: 0.7 }, { rate: 1.5 }, { pitch: 0.7 }, { pitch: 1.5 }, { fs: 44100 }, { fs: 96000 }]) { const [x, y] = [b(T[1], 'manplain', o), b(T[1], who, o)]; console.log(who, JSON.stringify(o), '| without:', about(x, o.fs), '| with:', about(y, o.fs)) }
