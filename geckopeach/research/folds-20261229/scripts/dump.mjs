// The pulse of the folds as the browser engine makes it: every sample, LF part and stored part apart, and the values of each period.
//   node dump.mjs text <net.bin> <prosody.json or -> <texts.json> <ids> <out dir> [key=value: seed rate pitch voice]      man 3 as on the page, from text
//   node dump.mjs rec  <net.bin, {id} = the id> <inputs.json of ladder2/dumprec.py> <ids or -> <out dir> [key=value]       at the times and pulses of a recording (fitted tracks in the inputs replace the network)
// For each id: <id>.wav (sound, 48 kHz), <id>.src.f32 (3 x n: LF part, stored part, flow gate), <id>.json (gci, Rd, logA, W, phones, constants).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { writeWav } from '../../../tools/analysis.mjs'
import { NetModel, NetScore, Utterance, fill, wordData } from '../../../src/net-voice.js'
import { ControlVoice } from '../../../src/control-voice.js'
import { VOICES, VOICE_KNOBS, vowelsFor } from '../../../src/voices.js'
import { withValues } from '../../../src/voice-values.js'
import * as K from '../../../src/tract-core.js'
import { CONS_KNOBS } from '../../../src/phonemes.js'
import { OMEGA, PLACE } from '../../../src/articulators.js'
export const withVoice = (fn) => withValues(VOICES.man, { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, OMEGA, PLACE }, fn)
const buf = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, network = Utterance.prototype.raw, STOP = { P: 0, T: 1, K: 2, B: 3, D: 4, DX: 4, G: 5, CH: 6, JH: 7 }
// { id, c, dur, phones }: the control object of each sentence
export async function* controls(mode, bin, arg, texts, ids, opt = {}) {
  if (mode === 'text') {
    const { loadLexicon, textToPhrases, wordVariants } = await import('../../../src/g2p.js'), { spoken } = await import('../../../src/spoken.js'), { Prosody } = await import('../../../src/prosody.js'), { timedSentences } = await import('../../../src/net-timing.js'), rd = (p) => readFileSync(new URL('../../../data/' + p, import.meta.url))
    loadLexicon(rd('cmudict.txt').toString()); const V = VOICES.man, T = vowelsFor(JSON.parse(rd('vowels.json')), V), M = new NetModel(buf(bin), opt.voice), P = new Prosody(JSON.parse(arg === '-' ? rd(M.head.timing || 'prosody-man3.json') : readFileSync(arg))), all = JSON.parse(readFileSync(texts))
    for (const id of ids === '-' ? Object.keys(all) : ids.split(',')) {
      const s = timedSentences(P, textToPhrases(spoken(all[id], (w) => wordVariants(w).length > 0)), V, T, { ...(M.reading ? M.reading(opt) : opt), physics: opt }), S = new NetScore(M, s.sentences, s.total, s.gci, 48000, s.physics), c = S.empty(); let k
      while ((k = S.next(50))) fill(c, S.names, k)
      yield { id, c, model: M, phones: s.segments.map((p) => [p.p, p.t0, p.t1]) }
    }
  } else {
    for (const [id, d] of Object.entries(JSON.parse(readFileSync(arg)))) {
      if (texts !== '-' && !texts.split(',').includes(id)) continue
      const M = new NetModel(buf(bin.replace('{id}', id)), opt.voice), words = wordData([{ words: d.w.map((w) => ({ func: w.func, phones: w.phones.map(([p, s]) => ({ p, stress: s })) })) }]); let q = 0
      for (const w of d.w) { const vs = w.phones.map(([p], i) => (M.phone[p] >= 1 && M.phone[p] <= 15 ? i : -1)).filter((i) => i >= 0), lv = vs.length ? vs[vs.length - 1] : 0; w.phones.forEach((_, i) => { words[q++].last = +(w.last > 0 && i >= lv) }) }
      const rel = d.rel.map(([from, open, v, depth]) => ({ from, open, voiced: +v, depth, stop: STOP[d.al.find((a) => Math.abs(a[1] - from) < 1e-6)[0]] })), input = { at: 0, al: d.al, words, gci: d.gci, dur: d.dur, rel, planner: (i) => [d.x[Math.min(i, d.x.length - 1)], d.src[Math.min(i, d.x.length - 1)]] }
      Utterance.prototype.raw = d.raw ? function (i, o = new Float64Array(this.model.out)) { const r = d.raw[Math.min(i, d.raw.length - 1)]; for (let j = 0; j < o.length; j++) o[j] = r[j]; return o } : network
      const S = new NetScore(M, [input], Math.floor(d.dur * 100) + 2, d.gci.filter((g) => g > 0.001), 48000), c = S.empty(); let k
      while ((k = S.next(50))) fill(c, S.names, k)
      yield { id, c, model: M, dur: d.dur, phones: d.al.map((a) => [a[0], a[1], a[2]]) }
    }
  }
}
if (process.argv[1].endsWith('dump.mjs')) {
  const [mode, bin, arg, texts, ids, ...rest] = process.argv.slice(2), out = mode === 'text' ? rest.shift() : ids, opt = Object.fromEntries(rest.map((x) => x.split('=')).map(([a, b]) => [a, isNaN(b) ? b : +b])); mkdirSync(out, { recursive: true })
  for await (const { id, c, dur, phones } of controls(mode, bin, arg, texts, ids, opt)) {
    withVoice(() => {
      const v = new ControlVoice(48000, c, 7), n = Math.floor(Math.min(v.end, dur || 1e9) * 48000), y = new Float32Array(n), src = new Float32Array(3 * n), pulse = v.pulse.bind(v), stored = v.stored.bind(v); let i = 0, st = 0
      v.stored = (k, f) => (st = stored(k, f)); v.pulse = () => { st = 0; const p = pulse(); src[i] = p - st; src[n + i] = st; src[2 * n + i] = v.flow; i++; return p }
      v.render(y); writeWav(`${out}/${id}.wav`, y, 48000); writeFileSync(`${out}/${id}.src.f32`, new Uint8Array(src.buffer))
      const L = [...c.pulses.Rd].map((r) => { const s = K.lfShape(r, c.returnPhase, 0, 0.02), raw = K.lfShape(r, c.returnPhase); return [s.Te, Math.PI / s.omega, 1 / s.epsilon, +!Number.isFinite(raw.alpha), +(raw.alpha !== s.alpha)] })
      writeFileSync(`${out}/${id}.json`, JSON.stringify({ n, gci: [...c.pulses.t], Rd: [...c.pulses.Rd], logA: [...c.pulses.logA], W: c.pulses.W && [...c.pulses.W], Te: L.map((x) => x[0]), Tp: L.map((x) => x[1]), Ta: L.map((x) => x[2]), noSolution: L.map((x) => x[3] || x[4]), returnPhase: c.returnPhase, shapes: c.shapes && c.shapes.map((s) => [...s]), hop: c.hop, tracks: Object.fromEntries(['n0', 'n1', 'n2', 'n3', 'n4', 'asp', 'hf', 'lipAp'].filter((k) => c.tracks[k]).map((k) => [k, [...c.tracks[k]]])), phones }))
      console.log(id, (n / 48000).toFixed(2), 's')
    })
  }
}
