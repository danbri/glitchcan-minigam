// Render the sentences of <refdir>/ref.json (tools/ceiling-ref.py) with the man voice at 48 kHz, with a geometry (name or candidate) and
// knobs, in the format of tools/obstruents.mjs.   node render48.mjs <refdir> <out> <cand spec or -> [knobs JSON] [n]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { vowelTable } from '../../tools/render.mjs'
import { applyKnobs, tables } from '../../tools/knobs.mjs'
import { textToPhrases } from '../../src/g2p.js'
import { plan } from '../../src/planner.js'
import { renderScore } from '../../src/engine.js'
import { VOICES, vowelsFor } from '../../src/voices.js'
import { CONS } from '../../src/phonemes.js'
import { writeWav } from '../../tools/analysis.mjs'
import { candidate } from './cand.mjs'
import { GEOMETRIES } from '../../src/articulators.js'
const [ref, out, cand, kj, cnt] = process.argv.slice(2), V = VOICES.man
if (kj) for (const [k, v] of Object.entries(JSON.parse(kj))) {
  const [t, a, b] = k.split('.')
  if (t === 'CONS') CONS[a][b] = v
  else if (V.plan[t] && a in V.plan[t]) V.plan[t][a] = v
  else applyKnobs({ [k]: v })
}
if (cand && cand !== '-') V.geometry = GEOMETRIES[cand] ? cand : candidate(cand, vowelTable)
mkdirSync(out, { recursive: true })
const res = []
for (const r of JSON.parse(readFileSync(ref + '/ref.json')).slice(0, +(cnt || 1e9))) {
  const sc = plan(textToPhrases(r.text), V, vowelsFor(vowelTable, V)), y = renderScore(sc, V, 48000)
  let pk = 1e-9; for (const x of y) pk = Math.max(pk, Math.abs(x)); for (let i = 0; i < y.length; i++) y[i] *= 0.7 / pk
  writeWav(out + '/' + r.id + '.wav', y, 48000)
  res.push({ id: r.id, text: r.text, wav: r.id + '.wav', phones: sc.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4), word: s.word })) })
}
writeFileSync(out + '/ref.json', JSON.stringify(res)); console.log(out, res.length)
