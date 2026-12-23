// From text only: phones, times and pitch of the live man's planner, and its control tracks. node textplan.mjs <ref.json> <out.json> [scale of the durations]
import { readFileSync, writeFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { plan } from '../../../src/planner.js'
import { Engine } from '../../../src/engine.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
const [ref, out] = process.argv.slice(2), V = VOICES.man, o = {}, here = (p) => new URL(p, import.meta.url)
loadLexicon(readFileSync(here('../../../data/cmudict.txt'), 'utf8')); const TAB = vowelsFor(JSON.parse(readFileSync(here('../../../data/vowels.json'), 'utf8')), V)
for (const r of JSON.parse(readFileSync(ref, 'utf8'))) {
  const ph = textToPhrases(r.text), sc = plan(ph, V, TAB), e = new Engine(48000, V, 7), x = [], src = [], f0 = []
  e.play(sc)
  const dt = e.core.blockLen / 48000, n = Math.ceil((sc.duration + 0.1) * 100), f = (v) => +v.toFixed(4)
  for (let i = 0, t = 0; i < n; i++) { while (t < i * 0.01) { e.control(); t += dt } const s = e.src, q = e.srcT; f0.push(f(e.f0)); x.push([...e.art.x].map(f)); src.push([s.voicing * s.effort, s.aspiration, s.abduct, s.fricGain, s.Rd, s.lateral, q.fricFreq, q.pkHz, q.pkDb, q.teeth, q.lips].map(f)) }
  const w = ph.flatMap((p, k, a) => p.words.map((w, i) => ({ func: +w.func, phones: w.phones.map((q) => [q.p, q.stress ?? -1]), last: i === p.words.length - 1 ? (k === a.length - 1 ? 2 : 1) : 0 })))
  o[r.id] = { x, src, w, f0, dur: sc.duration, phones: sc.segments.map((s) => ({ p: s.p, t0: s.t0, t1: s.t1 })) }
}
writeFileSync(out, JSON.stringify(o))
