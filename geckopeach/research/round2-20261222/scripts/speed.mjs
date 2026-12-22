// RATE_KNOBS artRateK, artLocalK: does the voice at a fast rate reach the positions that it has at its own rate?   node speed.mjs [sentences]
// For each setting: mean factor f and its range; distance of F1/F2 at 25, 50 and 75 % of each vowel and /l r w y/ to the same point of the live voice at rate 1
// (mean absolute log difference, %); largest step of f in 10 ms.
import { setKnobs, score, track, at, mean, sentences } from './probe.mjs'
const n = +(process.argv[2] || 12)
const S = sentences.slice(0, n)
const P = /^([AEIOU].*|[LRWY])$/
const run = (knobs, rate) => {
  const undo = setKnobs('man', knobs)
  const r = S.map((q) => track(score(q.text, 'man', { rate })))
  undo()
  return r
}
const ref = run({}, 1)
const K = (k, l = 0, o = {}) => ({ 'RATE_KNOBS.artRateK': k, 'RATE_KNOBS.artLocalK': l, ...o })
const base = ref[0].speed.at(-1)
const T = [['live', {}, 1], ['k 1', K(1), 1], ['local 0.3', K(0, 0.3), 1], ['local 0.6', K(0, 0.6), 1],
  ['live', {}, 1.35], ['k 0.5', K(0.5), 1.35], ['k 1', K(1), 1.35], ['k 1, artLeads 1', K(1, 0, { 'RATE_KNOBS.artLeads': 1 }), 1.35], ['k 1.5', K(1.5), 1.35], ['k 1 local 0.3', K(1, 0.3), 1.35], ['live', {}, 0.8], ['k 1', K(1), 0.8]]
for (const [name, k, rate] of T) {
  const r = run(k, rate)
  const D = { V: [], C: [] }
  let f = [], step = 0
  r.forEach((tr, i) => {
    const a = tr.speed.map((x) => x / base)
    f.push(...a)
    for (let j = 2; j < a.length; j++) if (tr.t[j] > 0.05) step = Math.max(step, Math.abs(a[j] - a[j - 2]))
    tr.segments.forEach((s, m) => {
      if (!P.test(s.p)) return
      for (const u of [0.25, 0.5, 0.75]) {
        const x = at(tr, s, u), y = at(ref[i], ref[i].segments[m], u)
        for (const j of [0, 1]) if (x[j] > 0 && y[j] > 0) D[/^[AEIOU]/.test(s.p) ? 'V' : 'C'].push(Math.abs(Math.log(x[j] / y[j])))
      }
    })
  })
  console.log(`rate ${rate} ${name.padEnd(16)} f mean ${mean(f).toFixed(3)} range ${Math.min(...f).toFixed(2)}-${Math.max(...f).toFixed(2)} largest step in 10 ms ${step.toFixed(3)} | distance to the own rate: vowels ${(100 * mean(D.V)).toFixed(2)} %, /l r w y/ ${(100 * mean(D.C)).toFixed(2)} %`)
}
