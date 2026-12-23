// What the front end and the present rules give for the text of each sentence. No recording is used.
//   node front.mjs <ref.json> <out.json> [ids.txt]     out: {id: {w, text, phones: [{p, t0, t1}], dur, gci, x, src, same}}
//   w: words {t, func, end: '' | ',' | '.' | '?' | '!', phones: [[p, stress]]}; phones, dur, gci: times of plan() for the man and the closure instants that the live engine makes (seed 7); x, src: planner tracks each 10 ms (as ../ctrl/plantracks.mjs)
//   node front.mjs --tracks <in.json> <out.json>       in: {id: {text, phrased, phones: [{p, t0, t1}]}}: the planner tracks and words at these times
import { readFileSync, writeFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { Engine } from '../../../src/engine.js'
import { VOICES } from '../../../src/voices.js'
import { planA, planB } from '../../../tools/ceiling.mjs'
loadLexicon(readFileSync(new URL('../../../data/cmudict.txt', import.meta.url), 'utf8'))
const V = VOICES.man, f = (v) => +v.toFixed(4)
export const words = (text) => textToPhrases(text).flatMap((p) => p.words.map((w, i) => ({ t: w.text, func: +w.func, end: i === p.words.length - 1 ? p.end : '', phones: w.phones.map((q) => [q.p, q.stress ?? -1]) })))
function tracks(sc, pulses) {
  const e = new Engine(48000, V, 7), x = [], src = [], gci = []
  e.play(sc)
  if (pulses) {
    // the exact closure instants: sample by sample, a new period begins when newPeriod() is called
    const g = e.core.glottis, np = g.newPeriod.bind(g), y = new Float32Array(1), n = Math.ceil((sc.duration + 0.1) * 48000)
    let i = 0
    g.newPeriod = () => { gci.push([i / 48000, g.periodF0, () => g.shape]); np() }
    const Te = []
    for (; i < n; i++) { const k = gci.length; e.render(y, 0, 1); if (gci.length > k) Te.push(gci[k][0] + (g.shape.Te - g.t) / g.periodF0) }
    return Te.map((v) => +v.toFixed(6))
  }
  const dt = e.core.blockLen / 48000, n = Math.ceil((sc.duration + 0.1) * 100)
  for (let i = 0, t = 0; i < n; i++) {
    while (t < i * 0.01) { e.control(); t += dt }
    const s = e.src, q = e.srcT
    x.push([...e.art.x].map(f)); src.push([s.voicing * s.effort, s.aspiration, s.abduct, s.fricGain, s.Rd, s.lateral, q.fricFreq, q.pkHz, q.pkDb, q.teeth, q.lips].map(f))
  }
  return { x, src }
}
const lastOf = (phrased) => textToPhrases(phrased).flatMap((p, k, a) => p.words.map((w, i) => ({ func: +w.func, phones: w.phones.map((q) => [q.p, q.stress ?? -1]), last: i === p.words.length - 1 ? (k === a.length - 1 ? 2 : 1) : 0 })))
if (process.argv[2] === '--tracks') {
  const o = {}
  for (const [id, r] of Object.entries(JSON.parse(readFileSync(process.argv[3], 'utf8')))) {
    let done = null
    for (const phrased of [r.phrased, r.text, r.text.replace(/[,;:]/g, '')]) try { done = done || { ...tracks(planB({ id, phrased, phones: r.phones, f0: [[0, 110]] })), w: lastOf(phrased) } } catch {}
    if (!done) console.log('no plan', id); else o[id] = done
  }
  writeFileSync(process.argv[4], JSON.stringify(o))
} else {
  const [ref, out, ids] = process.argv.slice(2), want = ids && new Set(readFileSync(ids, 'utf8').split(/\s+/)), o = {}
  let bad = 0
  for (const r of JSON.parse(readFileSync(ref, 'utf8'))) {
    const sc = planA(r), a = sc.segments.map((s) => s.p).join(' '), b = r.phones ? r.phones.map((s) => s.p).join(' ') : a
    if (a !== b) bad++
    o[r.id] = { text: r.text, w: words(r.text), phones: sc.segments.map((s) => ({ p: s.p, t0: f(s.t0), t1: f(s.t1) })), dur: f(sc.duration), same: a === b }
    if (want?.has(r.id)) { Object.assign(o[r.id], tracks(sc)); o[r.id].gci = tracks(sc, true); o[r.id].w2 = lastOf(r.text) }
  }
  console.log(Object.keys(o).length, 'sentences; phones differ from the reference in', bad)
  writeFileSync(out, JSON.stringify(o))
}
