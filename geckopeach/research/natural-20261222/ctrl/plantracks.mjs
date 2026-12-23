// Control tracks of our planner (every 10 ms) and stress and word information for the sentences of a ref.json. No sound.
//   node plantracks.mjs <ref.json> <out.json>      planner at the recorded times (tools/ceiling.mjs planB)
import { readFileSync, writeFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { Engine } from '../../../src/engine.js'
import { VOICES } from '../../../src/voices.js'
import { withValues } from '../../../src/voice-values.js'
import { planB } from '../../../tools/ceiling.mjs'
const [ref, out] = process.argv.slice(2), V = VOICES.man, o = {}
loadLexicon(readFileSync(new URL('../../../data/cmudict.txt', import.meta.url), 'utf8'))
for (const r of JSON.parse(readFileSync(ref, 'utf8'))) {
  let sc = null
  for (const q of [r, { ...r, phrased: r.text }, { ...r, phrased: r.text.replace(/[,;:]/g, '') }]) try { sc = sc || planB(q) } catch {}
  if (!sc) { console.log('no plan', r.id); continue }
  const e = new Engine(48000, V, 7), x = [], src = []
  e.play(sc)
  const dt = e.core.blockLen / 48000, n = Math.ceil((sc.duration + 0.1) * 100)
  for (let i = 0, t = 0; i < n; i++) {
    while (t < i * 0.01) { e.control(); t += dt }
    const s = e.src, q = e.srcT, f = (v) => +v.toFixed(4)
    x.push([...e.art.x].map(f)); src.push([s.voicing * s.effort, s.aspiration, s.abduct, s.fricGain, s.Rd, s.lateral, q.fricFreq, q.pkHz, q.pkDb, q.teeth, q.lips].map(f))
  }
  const w = textToPhrases(r.phrased).flatMap((p, k, a) => p.words.map((w, i) => ({ func: +w.func, phones: w.phones.map((q) => [q.p, q.stress ?? -1]), last: i === p.words.length - 1 ? (k === a.length - 1 ? 2 : 1) : 0 })))
  o[r.id] = { x, src, w }
}
writeFileSync(out, JSON.stringify(o))
