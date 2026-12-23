// The inputs of the network from src/net-timing.js against those of pros/say.py (the pickle of say.py --save as JSON).
//   node same-inputs.mjs <pros.json> <feats.json {id: {idx, flt, pr, gci, dur}}>
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
import { NetModel, Utterance } from '../../../src/net-voice.js'
import { Prosody } from '../../../src/prosody.js'
import { timedSentences } from '../../../src/net-timing.js'
const rd = (p) => readFileSync(new URL('../../../' + p, import.meta.url)), [pros, feats] = process.argv.slice(2).map((p) => JSON.parse(readFileSync(p)))
loadLexicon(rd('data/cmudict.txt').toString()); const V = VOICES.man, T = vowelsFor(JSON.parse(rd('data/vowels.json')), V), P = new Prosody(JSON.parse(rd('data/prosody-man.json'))), b = rd('data/net-man2.bin'), M = new NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
let worst = [0, 0, 0]
for (const [id, r] of Object.entries(pros)) {
  const q = timedSentences(P, textToPhrases(r.text), V, T), s = q.sentences[0], u = new Utterance(M, s), F = feats[id]
  let g = 0, f = 0, p = 0, at = ''; s.gci.forEach((t, i) => (g = Math.max(g, Math.abs(t - F.gci[i]))))
  const col = {}, pc = {}
  for (let i = 0; i < u.n; i++) { const x = u.input(i); F.flt[i].forEach((v, j) => { const e = Math.abs(v - x[80 + j]); if (e > 0.001) col[j] = (col[j] || 0) + 1; f = Math.max(f, e) }); const y = u.plan(i); F.pr[i].forEach((v, j) => { const e = Math.abs(v - y[j]); if (e > 0.02) pc[j] = (pc[j] || 0) + 1; p = Math.max(p, e) }) }
  console.log(id, 'steps', u.n, F.flt.length, 'instants', g.toExponential(1), 'features', f.toExponential(1), JSON.stringify(col), 'planner', p.toExponential(1), JSON.stringify(pc), r.phrased)
  worst = [Math.max(worst[0], g), Math.max(worst[1], f), Math.max(worst[2], p)]
}
console.log('LARGEST: instants, features, planner', worst.map((v) => v.toExponential(1)).join(', '))
