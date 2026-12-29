// Man 3 speaks with given lengths, pauses, pitch and vowel levels, by the code of the page.
//   node sayas.mjs <weights.bin> <rhythm.json> <out dir>
//   rhythm.json: {id: {text, t0: [], t1: [] of each phone (s), hz: [] each 12.5 ms (0 = no voice), step, effort: {t, v} dB or none}}      phones = those of phrases.mjs. Writes <id>.wav (48 kHz) and info.json as join/say.mjs.
// The irregular periods come from data/prosody-man.json, as on the page. Level: the effort line of physics.js (level + brightness), because the network of man 3 has no input for it.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { writeWav } from '../../../tools/analysis.mjs'
import { loadLexicon, textToPhrases, wordVariants } from '../../../src/g2p.js'
import { spoken } from '../../../src/spoken.js'
import { VOICES, VOICE_KNOBS, vowelsFor } from '../../../src/voices.js'
import { NetModel, NetScore, fill, wordData, plannerTracks } from '../../../src/net-voice.js'
import { Prosody, rng } from '../../../src/prosody.js'
import { movedPlan } from '../../../src/net-timing.js'
import { physicsOf } from '../../../src/physics.js'
import { ControlVoice } from '../../../src/control-voice.js'
import { withValues } from '../../../src/voice-values.js'
import * as K from '../../../src/tract-core.js'
import { CONS_KNOBS } from '../../../src/phonemes.js'
import { OMEGA, PLACE } from '../../../src/articulators.js'
const [bin, file, out, voice] = process.argv.slice(2), rd = (p) => readFileSync(new URL('../../../data/' + p, import.meta.url)), STEP = 0.01, LEAD = 0.0475, TAIL = 0.0575
const withVoice = (fn) => withValues(VOICES.man, { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, OMEGA, PLACE }, fn)
loadLexicon(rd('cmudict.txt').toString()); mkdirSync(out, { recursive: true })
const V = VOICES.man, T = vowelsFor(JSON.parse(rd('vowels.json')), V), b = readFileSync(bin), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), voice), P = new Prosody(JSON.parse(rd('prosody-man.json'))), info = {}, r4 = (v) => Math.round(v * 1e4) / 1e4
for (const [id, q] of Object.entries(JSON.parse(readFileSync(file)))) {
  const ph = textToPhrases(spoken(q.text, (w) => wordVariants(w).length > 0)), all = ph.flatMap((p) => p.words).flatMap((w) => w.phones.map((x) => x.p))
  if (all.length !== q.t0.length) throw new Error('phones differ ' + id)
  // the sentences: one utterance of the network for each
  const parts = []
  let a = 0, k = 0
  ph.forEach((p, i) => { if (/[.?!]/.test(p.end) || i === ph.length - 1) { parts.push(ph.slice(a, i + 1)); a = i + 1 } })
  const zero = Math.floor((q.t0[0] - LEAD) / STEP) * STEP, sentences = [], gci = [], segments = [], breaks = [], rand = rng(id.length * 7919 + all.length)
  let end = 0
  for (const part of parts) {
    const words = part.flatMap((p) => p.words), n = words.reduce((x, w) => x + w.phones.length, 0), at = Math.floor((q.t0[k] - zero - LEAD) / STEP + 1e-6), o = at * STEP, back = zero + o
    const phones = all.slice(k, k + n).map((p, i) => ({ p, t0: q.t0[k + i] - back, t1: q.t1[k + i] - back })), dur = phones[n - 1].t1 + TAIL
    const said = [{ words: [], end: part[part.length - 1].end }], br = []
    let j = 0
    words.forEach((w, i) => { said[said.length - 1].words.push(w); j += w.phones.length; br.push(+(i === words.length - 1 || phones[j].t0 - phones[j - 1].t1 > 0.02)); if (br[i] && i < words.length - 1) { said[said.length - 1].end = ','; said.push({ words: [], end: part[part.length - 1].end }) } })
    const knots = q.hz.map((h, i) => [(i + 0.5) * q.step - back, h > 0 ? 12 * Math.log2(h / 100) : null]).filter((x) => x[1] != null && x[0] > -0.1 && x[0] < dur + 0.1)
    const { pulses } = P.pulses(phones, knots, dur, rand, { dips: 0 }), track = plannerTracks(movedPlan(said, phones, V, T), V), al = []
    let e = 0
    phones.forEach((p, i) => { const gap = p.t0 - e > 0.02; if (gap) al.push(['_', e, p.t0, -1]); else if (al.length) al[al.length - 1][2] = p.t0; al.push([p.p, gap || al.length ? p.t0 : 0, p.t1, i]); e = p.t1 })
    al.push(['_', e, dur, -1])
    if (gci.length) for (let t = gci[gci.length - 1] + 0.01; t < o + pulses[0] - 0.004; t += 0.01) gci.push(t)
    for (const g of pulses) if (o + g > (gci[gci.length - 1] ?? -1) + 0.002) gci.push(o + g)
    sentences.push({ at, seed: sentences.length + 1, al, words: wordData(said), dur, gci: pulses, planner: (i) => track(i * STEP).map((v) => v.map(r4)), breaks: br })
    for (const p of phones) segments.push([p.p, r4(p.t0 + o), r4(p.t1 + o)])
    breaks.push(...br); end = o + dur; k += n
  }
  const px = q.effort ? { ...physicsOf({ effort: 1 }), amp: new Float32Array(gci.length), breaths: [], effortLine: { t: q.effort.t.map((t) => t - zero), v: q.effort.v } } : undefined
  const S = new NetScore(M, sentences, Math.ceil(end * 100) + 2, gci, 48000, px), c = S.empty()
  let z
  while ((z = S.next(50))) fill(c, S.names, z)
  const y = withVoice(() => { const v = new ControlVoice(48000, c), y = new Float32Array(Math.floor(v.end * 48000)); v.render(y); return y })
  for (const x of y) if (!Number.isFinite(x)) throw new Error('not finite ' + id)
  writeWav(`${out}/${id}.wav`, y, 48000); info[id] = { zero, phones: segments, breaks, gci: gci.map(r4), dur: r4(end), peak: r4(y.reduce((m, x) => Math.max(m, Math.abs(x)), 0)) }
}
writeFileSync(out + '/info.json', JSON.stringify(info)); console.log(Object.keys(info).length, 'texts')
