// Voice and noise apart: the same text two times, one time without the noise and one time without the pulse. The engine is linear, so the sum is the sound.
//   node parts.mjs <out folder> <voice: man3 woman2 man2> <rate> <pitch,pitch,...> <repair,repair,...> [ids]     -> <voice>-<pitch>-<repair>-<id>.{f32,json}  (two rows: voice, noise)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { NetModel, NetScore, fill } from '../../../src/net-voice.js'
import { ControlVoice } from '../../../src/control-voice.js'
import { VOICES, VOICE_KNOBS, vowelsFor } from '../../../src/voices.js'
import { withValues } from '../../../src/voice-values.js'
import * as K from '../../../src/tract-core.js'
import { CONS_KNOBS } from '../../../src/phonemes.js'
import { OMEGA } from '../../../src/articulators.js'
import { loadLexicon, textToPhrases, wordVariants } from '../../../src/g2p.js'
import { spoken } from '../../../src/spoken.js'
import { Prosody } from '../../../src/prosody.js'
import { timedSentences } from '../../../src/net-timing.js'
const file = (p) => readFileSync(new URL('../../../data/' + p, import.meta.url))
const buffer = (p) => { const b = file(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
loadLexicon(file('cmudict.txt').toString())
const man = VOICES.man
const table = vowelsFor(JSON.parse(file('vowels.json')), man)
const prosody = new Prosody(JSON.parse(file('prosody-man.json')))
const TABLES = { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, TRACT_KNOBS: K.TRACT_KNOBS, OMEGA }
export const inVoice = (fn) => withValues(man, TABLES, fn)
const models = {}
export const modelOf = (voice) => (models[voice] ||= new NetModel(buffer({ man3: 'net-man3.bin', woman2: 'net-voices.bin', man2: 'net-man2.bin' }[voice]), { man3: 'man', woman2: 'woman' }[voice]))
export function control(voice, text, { rate = 1.3, pitch = 0.8, repair = 0, physics, fs = 48000 } = {}) {
  const model = modelOf(voice)
  const net = timedSentences(prosody, textToPhrases(spoken(text, (w) => wordVariants(w).length > 0)), man, table, model.reading({ rate, pitch, physics }))
  const score = new NetScore(model, net.sentences, net.total, net.gci, fs, net.physics, { repair, pitch })
  const c = score.empty()
  for (let q; (q = score.next(50)); ) fill(c, score.names, q)
  return { c, segments: net.segments }
}
export function sound(c, { fs = 48000, noise = true, pulse = true } = {}) {
  return inVoice(() => {
    const v = new ControlVoice(fs, c, 7)
    if (!noise) v.rng = () => 0
    if (!pulse) { const p = v.pulse.bind(v); v.pulse = () => (p(), 0) }
    const y = new Float32Array(Math.floor(v.end * fs))
    v.render(y)
    return y
  })
}
if (process.argv[1].endsWith('parts.mjs')) {
  const [out, voice, rate, pitches, repairs, ids = 't1,t2,k1,k2,f3,f7'] = process.argv.slice(2)
  const texts = JSON.parse(readFileSync(new URL('../../training-20261228/scripts/texts.json', import.meta.url)))
  mkdirSync(out, { recursive: true })
  for (const pitch of pitches.split(',')) for (const repair of repairs.split(',')) for (const id of ids.split(',')) {
    const { c, segments } = control(voice, texts[id], { rate: +rate, pitch: +pitch, repair: +repair })
    const name = `${out}/${voice}-${pitch}-${repair}-${id}`
    writeFileSync(name + '.f32', Buffer.concat([sound(c, { noise: false }), sound(c, { pulse: false })].map((y) => Buffer.from(y.buffer))))
    writeFileSync(name + '.json', JSON.stringify({ gci: [...c.pulses.t], logA: [...c.pulses.logA], phones: segments.map((s) => [s.p, s.t0, s.t1]) }))
  }
}
