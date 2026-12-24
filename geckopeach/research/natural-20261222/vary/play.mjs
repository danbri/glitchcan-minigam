// The trial voice at GIVEN phone times, pauses and closure instants (recorded ones, or the draws of the tests here), by the page's own code.
//   node play.mjs <weights.bin> <in.json {id: {text, one: {phones: [{p, t0, t1}], breaks, pulses, dur, level?}}}> <out dir> [src=<other src folder>]     -> <id>.wav (16 kHz, by a plain low-pass) and info.json
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { writeWav } from '../../../tools/analysis.mjs'
const [bin, inp, out, ...o] = process.argv.slice(2), opt = Object.fromEntries(o.map((x) => x.split('='))), src = opt.src ? new URL(opt.src) : new URL('../../../src/', import.meta.url), rd = (p) => readFileSync(new URL('../data/' + p, src))
const { loadLexicon, textToPhrases } = await import(new URL('g2p.js', src)), { VOICES, vowelsFor, VOICE_KNOBS } = await import(new URL('voices.js', src)), { NetModel, NetScore, fill } = await import(new URL('net-voice.js', src)), { timedSentences } = await import(new URL('net-timing.js', src)), { ControlVoice } = await import(new URL('control-voice.js', src))
const { withValues } = await import(new URL('voice-values.js', src)), K = await import(new URL('tract-core.js', src)), { CONS_KNOBS } = await import(new URL('phonemes.js', src)), { OMEGA, PLACE } = await import(new URL('articulators.js', src))
const withVoice = (fn) => withValues(VOICES.man, { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, OMEGA, PLACE }, fn)
loadLexicon(rd('cmudict.txt').toString()); const V = VOICES.man, T = vowelsFor(JSON.parse(rd('vowels.json')), V), b = readFileSync(bin), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); mkdirSync(out, { recursive: true })
const N = 72, h = Array.from({ length: 2 * N + 1 }, (_, i) => { const x = (i - N) / 3; return (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1) * (0.5 + 0.5 * Math.cos((Math.PI * (i - N)) / (N + 1))) / 3 })
const down = (y) => Float32Array.from({ length: Math.floor(y.length / 3) }, (_, i) => { let s = 0; for (let k = -N; k <= N; k++) s += h[k + N] * (y[3 * i + k] || 0); return s })
const info = {}; let bad = 0
for (const [id, q] of Object.entries(JSON.parse(readFileSync(inp)))) {
  if (existsSync(`${out}/${id}.wav`)) continue
  try {
    const s = timedSentences({ one: () => q.one }, textToPhrases(q.text).map((p, i, a) => (i < a.length - 1 ? { ...p, end: ',' } : p)), V, T), S = new NetScore(M, s.sentences, s.total, s.gci, 48000), c = S.empty(); let k; while ((k = S.next(50))) fill(c, S.names, k)
    const y = withVoice(() => { const v = new ControlVoice(48000, c), y = new Float32Array(Math.floor(v.end * 48000)); v.render(y); return y }); writeWav(`${out}/${id}.wav`, down(y), 16000); info[id] = { phones: s.segments.map((p) => [p.p, p.t0, p.t1]), dur: s.duration }
  } catch (e) { bad++; console.log(id, e.message) }
}
writeFileSync(out + '/info.json', JSON.stringify(info)); console.log(Object.keys(info).length, 'made', bad, 'not')
