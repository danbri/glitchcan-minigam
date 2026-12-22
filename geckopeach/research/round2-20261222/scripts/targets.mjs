// What the live voice does and what a knob changes, from the tract itself (no tracker).
//   node targets.mjs <settings.json> [names] [sentences, 40]      settings: { name: { 'TABLE.key': value } }
// Prints for each setting, median over the segments of the swap2 sentences (man, own times; the first setting is the reference):
//   /l r w y/: F1, F2, F3 at the centre, where F2 is lowest (share of the segment, 0..1.3), half-way point of the F2 (y: F1) opening movement after the segment end (ms)
//   vowels: F1/F2 space against bdl's own numbers (range of the vowel means), context change (SD of the centre in % within one vowel), F2 change inside, undershoot
import { readFileSync } from 'node:fs'
import { setKnobs, score, track, at, median, mean, sd, sentences } from './probe.mjs'
const [file, names, n = '40'] = process.argv.slice(2)
const all = JSON.parse(readFileSync(file, 'utf8'))
const L = names ? names.split(',') : Object.keys(all)
const V = /^[AEIOU]/
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '-').padStart(6)
export function measure(knobs, count = +n, opts = {}) {
  const undo = setKnobs('man', knobs)
  const R = { C: {}, V: {}, half: {}, minAt: {}, areaMin: Infinity }
  for (const q of sentences.slice(0, count)) {
    const sc = score(q.text, 'man', opts)
    const tr = track(sc)
    const S = sc.segments
    const idx = (t) => { let i = Math.max(0, Math.round((t - tr.t[0]) / 0.005)); return Math.min(tr.t.length - 1, i) }
    for (let k = 1; k < S.length - 1; k++) {
      const s = S[k]
      const d = s.t1 - s.t0
      if (/^[LRWY]$/.test(s.p) && V.test(S[k + 1].p)) {
        const c = at(tr, s, 0.5)
        ;(R.C[s.p] ||= []).push(c)
        let b = [Infinity, 0]
        for (let u = 0; u <= 1.3; u += 0.05) { const x = at(tr, s, u)[1]; if (x < b[0]) b = [x, u] }
        ;(R.minAt[s.p] ||= []).push(b[1])
        // Half-way point of the movement from the centre of the consonant to 60 % of the vowel, F1 (all four open) and F2.
        const v = at(tr, S[k + 1], Math.min(0.6, 0.08 / (S[k + 1].t1 - S[k + 1].t0)))
        for (const j of [0, 1]) {
          if (Math.abs(v[j] - c[j]) < 0.08 * c[j]) continue
          for (let i = idx(s.t0 + 0.5 * d); i < tr.t.length; i++)
            if ((tr.F[i][j] - (v[j] + c[j]) / 2) * Math.sign(v[j] - c[j]) > 0) { (R.half[s.p + j] ||= []).push(1000 * (tr.t[i] - s.t1)); break }
        }
      }
      if (V.test(s.p)) (R.V[s.p] ||= []).push({ c: at(tr, s, 0.5), a: at(tr, s, 0.2), b: at(tr, s, 0.8), d, prev: S[k - 1].p, next: S[k + 1].p })
    }
  }
  undo()
  return R
}
export function vowelStats(R) {
  const mono = Object.entries(R.V).filter(([v, x]) => !/^(AY|AW|OY)$/.test(v) && x.length >= 6)
  const m = mono.map(([v, x]) => [v, median(x.map((y) => y.c[0])), median(x.map((y) => y.c[1]))])
  const range = (k) => Math.log(Math.max(...m.map((x) => x[k])) / Math.min(...m.map((x) => x[k])))
  const ctx = (k) => 100 * mean(mono.map(([, x]) => sd(x.map((y) => Math.log(y.c[k])))))
  const inside = (k) => 100 * mean(mono.flatMap(([, x]) => x.map((y) => Math.abs(Math.log(y.b[k] / y.a[k])))))
  return { F1range: range(1), F2range: range(2), F1sd: sd(m.map((x) => x[1])), F2sd: sd(m.map((x) => x[2])), ctx1: ctx(0), ctx2: ctx(1), in1: inside(0), in2: inside(1), m }
}
if (process.argv[1].endsWith('targets.mjs')) for (const name of L) {
  const R = measure(all[name])
  const o = [name.padEnd(12)]
  for (const p of 'LRWY') {
    const c = R.C[p] || []
    o.push(`${p} ${f(median(c.map((x) => x[0])))}${f(median(c.map((x) => x[1])))}${f(median(c.map((x) => x[2])))} min@${f(median(R.minAt[p] || []), 2)} half F1${f(median(R.half[p + 0] || []))} F2${f(median(R.half[p + 1] || []))} n${c.length}`)
  }
  const v = vowelStats(R)
  o.push(`V space sd F1${f(v.F1sd)} F2${f(v.F2sd)} context F1${f(v.ctx1, 1)}% F2${f(v.ctx2, 1)}% inside F1${f(v.in1, 1)}% F2${f(v.in2, 1)}%`)
  console.log(o.join('\n   '))
}
