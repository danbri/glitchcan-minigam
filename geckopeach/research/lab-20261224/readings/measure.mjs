// Man 3 says the texts in readings 1 to N by the code of the page (src/): times, pitch and level of each vowel. Record: ../README.md, "Another reading".
//   node measure.mjs <out.json> [readings, default 20] [--no-sound]
import { readFileSync, writeFileSync } from 'node:fs'
import { loadLexicon, textToPhrases, wordVariants } from '../../../src/g2p.js'
import { spoken } from '../../../src/spoken.js'
import { VOICES, VOICE_KNOBS, vowelsFor } from '../../../src/voices.js'
import { NetModel, NetScore, fill } from '../../../src/net-voice.js'
import { Prosody, wordsOf, analyse } from '../../../src/prosody.js'
import { timedSentences } from '../../../src/net-timing.js'
import { ControlVoice } from '../../../src/control-voice.js'
import { withValues } from '../../../src/voice-values.js'
import { SOURCE_KNOBS, ACOUSTIC, LATERAL_KNOBS, TRACT_KNOBS } from '../../../src/tract-core.js'
import { CONS_KNOBS } from '../../../src/phonemes.js'
import { OMEGA } from '../../../src/articulators.js'
const data = (f) => readFileSync(new URL('../../../data/' + f, import.meta.url))
const texts = JSON.parse(readFileSync(new URL('texts.json', import.meta.url)))
const N = +(process.argv[3] || 20)
const sound = !process.argv.includes('--no-sound')
loadLexicon(data('cmudict.txt').toString())
const b = data('net-man3.bin')
const M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 'man')
const V = VOICES.man
const T = vowelsFor(JSON.parse(data('vowels.json')), V)
const P = new Prosody(JSON.parse(data('prosody-man.json')))
const PLACES = [0.04, 0.35, 0.65, 0.96] // of the vowel with its sonorants, as in prosody.js
const SON = new Set('M N NG L R'.split(' '))
const r3 = (v) => +v.toFixed(3)
const out = {}
for (const [id, text] of Object.entries(texts)) {
  const phrases = textToPhrases(spoken(text, (w) => wordVariants(w).length > 0))
  const words = wordsOf(phrases)
  out[id] = { text, words: words.map((w) => [w.t, w.func]), readings: [] }
  for (let n = 1; n <= N; n++) {
    const s = timedSentences(P, phrases, V, T, M.reading({ rate: 1.3, pitch: 0.8, seed: n - 1 }))
    const { syl, ph } = analyse(words, s.sentences.flatMap((x) => x.breaks))
    const g = s.gci
    const semi = (t) => {
      let i = 1
      while (i < g.length - 1 && g[i] < t) i++
      return 12 * Math.log2(1 / (g[i] - g[i - 1]) / 100)
    }
    const rows = syl.map((q) => {
      let e = q.v
      while (e + 1 <= q.ph.at(-1) && SON.has(ph[e + 1].p)) e++
      const [t0, t1] = [s.segments[q.v].t0, s.segments[e].t1]
      return { w: q.w, stress: q.stress, len: r3(s.segments[q.v].t1 - t0), y: PLACES.map((f) => r3(semi(t0 + f * (t1 - t0)))) }
    })
    const o = { breaks: s.sentences.flatMap((x) => x.breaks.slice(0, -1)), dur: r3(s.segments.at(-1).t1 - s.segments[0].t0), syl: rows }
    if (sound) {
      const S = new NetScore(M, s.sentences, s.total, s.gci, 48000)
      const c = S.empty()
      for (let k; (k = S.next(50)); ) fill(c, S.names, k)
      const y = withValues(V, { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS, ACOUSTIC, LATERAL_KNOBS, TRACT_KNOBS, OMEGA }, () => {
        const v = new ControlVoice(48000, c)
        const y = new Float32Array(Math.floor(v.end * 48000))
        v.render(y)
        return y
      })
      let [bad, peak, sum] = [0, 0, 0]
      for (const v of y) {
        if (!Number.isFinite(v)) bad++
        peak = Math.max(peak, Math.abs(v))
        sum += v * v
      }
      Object.assign(o, { bad, peak: r3(peak * 1.12), level: r3(10 * Math.log10(sum / 48000 / o.dur)) })
    }
    out[id].readings.push(o)
  }
}
writeFileSync(process.argv[2], JSON.stringify(out))
