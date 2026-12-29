// The main word of eight readings (seeds) of one sentence, from the plan: does "another reading" change it?   node seeds.mjs <timing file> <texts.json>
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases, wordVariants } from '../../../../src/g2p.js'
import { spoken } from '../../../../src/spoken.js'
import { Prosody, wordsOf, analyse } from '../../../../src/prosody.js'
loadLexicon(readFileSync(new URL('../../../../data/cmudict.txt', import.meta.url), 'utf8'))
const P = new Prosody(JSON.parse(readFileSync(process.argv[2]))), mean = (v) => v.reduce((a, b) => a + b, 0) / v.length
let n = 0, ch = 0, d = [], dn = 0
for (const q of Object.values(JSON.parse(readFileSync(process.argv[3])))) {
  const ph = textToPhrases(spoken(q.text || q, (w) => wordVariants(w).length > 0))
  for (let a = 0, b = 0; b < ph.length; b++) {
    if (!/[.?!]/.test(ph[b].end) && b < ph.length - 1) continue
    const w = wordsOf(ph.slice(a, b + 1)); a = b + 1
    const R = [0, 1, 2, 3, 4, 5, 6, 7].map((seed) => {
      const Z = []; const rs = P.pulses.bind(P); const r = P.one(w, { seed, rate: 1 / 1.3, dips: 0 }), A = analyse(w, r.breaks), m = A.syl.map((_, i) => mean(r.knots.slice(4 * i, 4 * i + 4).map((k) => k[1]))), c = A.syl.map((s) => (r.phones[s.ph[0]].t0 + r.phones[s.ph.at(-1)].t1) / 2), mc = mean(c), mm = mean(m), sl = c.reduce((q, x, i) => q + (x - mc) * (m[i] - mm), 0) / c.reduce((q, x) => q + (x - mc) ** 2, 1e-9)
      const con = w.map((x, k) => k).filter((k) => A.syl.some((s) => s.w === k && s.acc)), v = con.map((k) => Math.max(...m.map((x, i) => (A.syl[i].w === k ? x - mm - sl * (c[i] - mc) : -99))))
      return { top: con[v.indexOf(Math.max(...v))], m }
    })
    n++; if (new Set(R.map((r) => r.top)).size > 1) ch++
    R[0].m.forEach((_, i) => { const v = R.map((r) => r.m[i]), u = mean(v); d.push(Math.sqrt(mean(v.map((x) => (x - u) ** 2)))) })
  }
}
console.log(process.argv[2].split('/').pop(), n, 'sentences; more than one main word in 8 readings:', (100 * ch / n).toFixed(0) + ' %; SD of the mean pitch of a syllable between readings', mean(d).toFixed(2), 'semitones')
