// The pitch of each word (semitones over the mean of the sentence, highest syllable) in two timing files.   node show.mjs <old file> <new file> <texts.json>
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { Prosody, wordsOf, analyse } from '../../../src/prosody.js'
const rd = (p) => JSON.parse(readFileSync(p))
loadLexicon(readFileSync(new URL('../../../data/cmudict.txt', import.meta.url), 'utf8'))
const P = process.argv.slice(2, 4).map((f) => new Prosody(rd(f)))
for (const [id, t] of Object.entries(rd(process.argv[4]))) for (const s of t.match(/[^.?!]+[.?!]/g)) {
  const w = wordsOf(textToPhrases(s))
  console.log(id, s.trim())
  P.forEach((p, n) => { const r = p.one(w, { rate: 1 / 1.3 }), A = analyse(w, r.breaks), m = A.syl.map((_, i) => r.knots.slice(4 * i, 4 * i + 4).reduce((a, k) => a + k[1], 0) / 4), mid = m.reduce((a, b) => a + b) / m.length, v = w.map((_, k) => Math.max(...m.filter((_, i) => A.syl[i].w === k)) - mid), top = Math.max(...v.filter((_, k) => !w[k].func)); console.log(n ? '  new  ' : '  today', w.map((q, k) => (v[k] === top ? q.t.toUpperCase() : q.t) + ' ' + v[k].toFixed(1)).join('  '), '| end', (m[m.length - 1] - mid).toFixed(1), '|', r.dur.toFixed(2), 's') })
}
