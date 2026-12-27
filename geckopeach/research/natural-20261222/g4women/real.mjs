// Test R (README.md, 4): the voice with the phone times and pauses of a recording and one of several melodies.   node real.mjs <weights.bin> <data.json from realdata.py> <man's file> <women's file> <out folder> seed=0 voice=woman kinds=real,man,own,flat
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { writeWav } from '../../../tools/analysis.mjs'
import { loadLexicon } from '../../../src/g2p.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
import { NetModel, NetScore, fill } from '../../../src/net-voice.js'
import { Prosody } from '../../../src/prosody.js'
import { timedSentences } from '../../../src/net-timing.js'
import { ControlVoice } from '../../../src/control-voice.js'
import { withValues } from '../../../src/voice-values.js'
import * as K from '../../../src/tract-core.js'
import { CONS_KNOBS } from '../../../src/phonemes.js'
import { OMEGA, PLACE } from '../../../src/articulators.js'
import { VOICE_KNOBS } from '../../../src/voices.js'
const [bin, data, man, own, out, ...o] = process.argv.slice(2), opt = Object.fromEntries(o.map((x) => x.split('='))), rd = (p) => readFileSync(new URL('../../../data/' + p, import.meta.url)), J = (p) => JSON.parse(readFileSync(p))
loadLexicon(rd('cmudict.txt').toString()); const V = VOICES.man, T = vowelsFor(JSON.parse(rd('vowels.json')), V), b = readFileSync(bin), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), opt.voice), D = J(data), qm = J(man), qo = J(own)
const withVoice = (fn) => withValues(VOICES.man, { CONS_KNOBS, VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, OMEGA, PLACE }, fn)
for (const kind of opt.kinds.split(',')) {
  const q = kind === 'man' ? { ...qm, dips: undefined, level: undefined, irr: qo.irr } : { ...qo, ...(kind !== 'own' && { dips: undefined }) }, dir = `${out}/${kind}-s${opt.seed || 0}`; mkdirSync(dir, { recursive: true })
  for (const [id, r] of Object.entries(D)) {
    const P = new Prosody(q), old = P.pulses.bind(P); let one = P.one.bind(P)
    P.one = (w, op) => one(w, { ...op, breaks: r.br })
    P.pulses = (phones, knots, dur, rand, op) => {
      if (phones.map((p) => p.p).join() !== r.p.join()) throw new Error('phones ' + id)
      const x = phones.flatMap((p) => [p.t0, p.t1]), y = r.t.flat(), map = (t) => { let i = 1; while (i < x.length - 1 && x[i] < t) i++; return x[i] - x[i - 1] < 1e-9 ? y[i] : y[i - 1] + ((t - x[i - 1]) / (x[i] - x[i - 1])) * (y[i] - y[i - 1]) }
      const line = kind === 'real' || kind === 'flat' ? r.st.map(([t, s]) => [t, op.shift + s * (kind === 'flat' ? 0.3 : 1) + (kind === 'flat' ? 0.7 * r.mid : 0)]) : knots.map(([t, s]) => [map(t), s])
      phones.forEach((p, i) => { [p.t0, p.t1] = r.t[i] }); const d = r.t[r.t.length - 1][1] + 0.0575
      return { ...old(phones, line, d, rand, op), dur: d }
    }
    const s = timedSentences(P, [{ words: r.w.map((w) => ({ ...w, text: w.t, phones: w.phones.map(([p, st]) => ({ p, ...(st >= 0 && { stress: st }) })) })), end: r.w[r.w.length - 1].end || '.' }], V, T, M.reading({ seed: +(opt.seed || 0) }))
    const S = new NetScore(M, s.sentences, s.total, s.gci, 48000), c = S.empty(); let k; while ((k = S.next(50))) fill(c, S.names, k)
    writeWav(`${dir}/${id}.wav`, withVoice(() => { const v = new ControlVoice(48000, c), y = new Float32Array(Math.floor(v.end * 48000)); v.render(y); return y }), 48000)
  }
  writeFileSync(dir + '/info.json', '{}')
}
