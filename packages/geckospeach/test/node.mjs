// Test of dist/ in Node: the same phones for all words and the same samples as the files in geckopeach/.   npm run build && npm test
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { unpackWords } from '../src/words.js'

const G = new URL('../../../geckopeach/', import.meta.url)
const src = (f) => import(new URL('src/' + f, G))
const data = (f) => readFileSync(new URL('data/' + f, G))
const { loadLexicon, textToPhrases, wordVariants, parsePhones } = await src('g2p.js')
const P = await import('../dist/index.js')

// 1. The dictionary
const text = data('cmudict.txt').toString()
const table = (t) => new Map(t.split('\n').filter((l) => l.indexOf(' ') > 0).map((l) => [l.slice(0, l.indexOf(' ')), JSON.stringify(parsePhones(l.slice(l.indexOf(' ') + 1)))]))
const a = table(text)
const b = table(unpackWords((await import('../dist/words.js')).default))
assert.equal(b.size, a.size)
for (const [w, p] of a) assert.equal(b.get(w), p, w)
console.log('dictionary:', a.size, 'entries have the same phones')

// 2. The samples, against the source modules in the way of research/natural-20261222/join/say.mjs
const [{ spoken }, { VOICES, VOICE_KNOBS, vowelsFor }, { NetModel, NetScore, fill }, { Prosody }, { timedSentences }, { ControlVoice }, { withValues }, K, { CONS_KNOBS }, { OMEGA, PLACE }] = await Promise.all(['spoken.js', 'voices.js', 'net-voice.js', 'prosody.js', 'net-timing.js', 'control-voice.js', 'voice-values.js', 'tract-core.js', 'phonemes.js', 'articulators.js'].map(src))
loadLexicon(text)
const V = VOICES.man
const T = vowelsFor(JSON.parse(data('vowels.json')), V)
const prosody = new Prosody(JSON.parse(data('prosody-man.json')))
function reference(s, name, opts) {
  const bin = data(name === 'man' ? 'net-man3.bin' : 'net-voices.bin')
  const M = new NetModel(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length), name)
  const t = timedSentences(prosody, textToPhrases(spoken(s, (w) => wordVariants(w).length > 0)), V, T, M.reading(opts))
  const S = new NetScore(M, t.sentences, t.total, t.gci, 48000)
  const c = S.empty()
  for (let q; (q = S.next(50)); ) fill(c, S.names, q)
  return withValues(V, { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, OMEGA, PLACE }, () => {
    const v = new ControlVoice(48000, c)
    const y = new Float32Array(Math.floor(v.end * 48000))
    v.render(y)
    return y
  })
}
// What each voice does when the caller gives nothing. Man 3: the start values of the sliders of the demo page.
const START = { man3: { rate: 1.3, pitch: 0.8 }, woman2: { rate: 1, pitch: 1 } }
assert.deepEqual(P.voices.map((v) => [v.id, v.rate, v.pitch]), Object.entries(START).map(([id, s]) => [id, s.rate, s.pitch]))
const page = readFileSync(new URL('index.html', G), 'utf8')
for (const k of ['rate', 'pitch']) assert.equal(+page.match(new RegExp(`<input id="${k}"[^>]* value="([\\d.]+)"`))[1], START.man3[k], 'the slider of the demo page: ' + k)
const CASES = [
  ['man3', 'man', 'Hello there. Dr. Lee paid $2.50 at 7:05, and she read the record again.', {}],
  ['woman2', 'woman', 'The geckospeach voice has an s. Did you hear it?', {}],
  ['man3', 'man', 'She sells sea shells.', { rate: 1, pitch: 1, seed: 4 }],
  ['man3', 'man', 'She sells sea shells.', { pitch: 0.9, seed: 2 }],
  ['woman2', 'woman', 'Two tanks turned near the harbour.', { rate: 0.8, pitch: 1.2, seed: 1 }],
]
for (const [voice, name, s, opts] of CASES) {
  const t0 = performance.now()
  const y = await P.synthesize(s, { voice, ...opts })
  const ms = performance.now() - t0
  const x = reference(s, name, { ...START[voice], ...opts })
  assert.equal(y.samples.length, x.length)
  let peak = 0
  for (let i = 0; i < x.length; i++) {
    assert.ok(x[i] === y.samples[i], `sample ${i}: ${x[i]} ${y.samples[i]}`)
    peak = Math.max(peak, Math.abs(x[i]))
  }
  assert.ok(peak > 0.05 && y.phones.length > 5 && y.sampleRate === 48000)
  console.log(`${voice} ${JSON.stringify(opts)}: ${x.length} equal samples, ${y.duration.toFixed(2)} s of sound in ${ms.toFixed(0)} ms, peak ${peak.toFixed(2)}`)
}

const long = async (o) => (await P.synthesize('We walked along the river to the old mill.', o)).duration
const [slow, own, fast] = [await long({ rate: 0.8 }), await long({ rate: 1 }), await long({ rate: 1.3 })]
assert.ok(slow > own && own > fast && fast === (await long()), 'a rate over 1 is faster')
console.log(`rate 0.8, 1, 1.3: ${[slow, own, fast].map((v) => v.toFixed(2)).join(', ')} s`)

// 3. Edges
assert.ok((await P.synthesize('The constructor is here.')).samples.length > 0) // a word that is also a name in Object.prototype
assert.equal((await P.synthesize(' ... ')).samples.length, 0)
await assert.rejects(P.synthesize('x', { voice: 'man2' }), RangeError)
await assert.rejects(P.synthesize('x', { rate: 0 }), RangeError)
await assert.rejects(P.createVoice({ voice: 'nobody' }), RangeError)
assert.deepEqual(P.voices.map((v) => v.id), ['man3', 'woman2'])

// 4. Nothing of man 2, and no address that a bundler cannot follow
const man2 = data('net-man2.bin').toString('base64').slice(2000, 2200)
for (const f of readdirSync(new URL('../dist/', import.meta.url))) {
  const s = readFileSync(new URL('../dist/' + f, import.meta.url), 'utf8')
  assert.ok(!s.includes(man2), f)
  if (!f.endsWith('.d.ts')) assert.ok(!/import\.meta|\bfetch\(/.test(s), f)
}
console.log('all tests passed')
