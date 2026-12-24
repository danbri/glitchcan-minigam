// A network of the page speaks at the times, pulses and releases of a recording, by the page's own code (src/net-voice.js, control-voice.js).
//   node sayrec.mjs <weights.bin, {id} = the id> <inputs.json of dumprec.py> <out dir> [voice in the file]      48 kHz WAV
// With fitted tracks (raw) in the inputs, these replace the output of the network: step 3 of the ladder.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { NetModel, NetScore, Utterance, fill, wordData } from '../../../src/net-voice.js'
import { ControlVoice } from '../../../src/control-voice.js'
import { VOICES, VOICE_KNOBS } from '../../../src/voices.js'
import { withValues } from '../../../src/voice-values.js'
import * as K from '../../../src/tract-core.js'
import { CONS_KNOBS } from '../../../src/phonemes.js'
import { OMEGA, PLACE } from '../../../src/articulators.js'
import { writeWav } from '../../../tools/analysis.mjs'
const [bin, inputs, out, voice] = process.argv.slice(2), STOP = { P: 0, T: 1, K: 2, B: 3, D: 4, DX: 4, G: 5, CH: 6, JH: 7 }
const withVoice = (fn) => withValues(VOICES.man, { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, OMEGA, PLACE }, fn)
const network = Utterance.prototype.raw
mkdirSync(out, { recursive: true })
for (const [id, d] of Object.entries(JSON.parse(readFileSync(inputs)))) {
  const b = readFileSync(bin.replace('{id}', id)), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), voice)
  const words = wordData([{ words: d.w.map((w) => ({ func: w.func, phones: w.phones.map(([p, s]) => ({ p, stress: s })) })) }])
  let q = 0
  // "last" (before a pause) is kept for each word in the training data: as in ../port/same-tracks.mjs
  for (const w of d.w) { const vs = w.phones.map(([p], i) => (M.phone[p] >= 1 && M.phone[p] <= 15 ? i : -1)).filter((i) => i >= 0), lv = vs.length ? vs[vs.length - 1] : 0; w.phones.forEach((_, i) => { words[q++].last = +(w.last > 0 && i >= lv) }) }
  const rel = d.rel.map(([from, open, v, depth]) => ({ from, open, voiced: +v, depth, stop: STOP[d.al.find((a) => Math.abs(a[1] - from) < 1e-6)[0]] }))
  const input = { at: 0, al: d.al, words, gci: d.gci, dur: d.dur, rel, planner: (i) => [d.x[Math.min(i, d.x.length - 1)], d.src[Math.min(i, d.x.length - 1)]] }
  Utterance.prototype.raw = d.raw ? function (i, o = new Float64Array(this.model.out)) { const r = d.raw[Math.min(i, d.raw.length - 1)]; for (let j = 0; j < o.length; j++) o[j] = r[j]; return o } : network
  const S = new NetScore(M, [input], Math.floor(d.dur * 100) + 2, d.gci.filter((g) => g > 0.001), 48000), c = S.empty()
  let k
  while ((k = S.next(50))) fill(c, S.names, k)
  const y = withVoice(() => { const v = new ControlVoice(48000, c), y = new Float32Array(Math.floor(Math.min(v.end, d.dur) * 48000)); v.render(y); return y })
  let peak = 0
  for (const x of y) { if (!Number.isFinite(x)) throw new Error('not finite ' + id); peak = Math.max(peak, Math.abs(x)) }
  writeWav(`${out}/${id}.wav`, y, 48000)
  console.log(id, (y.length / 48000).toFixed(2), 's, peak', peak.toFixed(2))
}
