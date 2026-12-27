// Words of the corpus (collect.py) as our own front end has them, one item for each sentence, with the features of src/prosody.js.
//   node corpus.mjs <geckopeach/src folder> <words.json: [[{t, end, phones: [[p, stress, t0, t1]], pause}]]> <out.json>
// Stress and func come from our front end (weak forms); phones and pauses from the aligner.
import { readFileSync, writeFileSync } from 'node:fs'
const src = new URL('../../../src/', import.meta.url)
const { loadLexicon, textToPhrases } = await import(new URL('g2p.js', src)), { analyse, wordsOf, VOWELS, kindsOf, melodyFeatures } = await import(new URL('prosody.js', src))
loadLexicon(readFileSync(new URL('../data/cmudict.txt', src), 'utf8'))
const [inp, out] = process.argv.slice(2), V = new Set(VOWELS), plain = (t) => t.toLowerCase().replace(/[^a-z]/g, ''), o = []
let same = 0, all = 0
for (const S of JSON.parse(readFileSync(inp))) {
  const F = wordsOf(textToPhrases(S.map((w) => w.t + w.end).join(' ')))
  if (F.length !== S.length || F.some((w, i) => plain(w.t) !== plain(S[i].t))) { o.push(null); continue }
  const W = S.map((w, i) => {
    const a = w.phones.filter((q) => V.has(q[0])), b = F[i].phones.filter((q) => V.has(q[0])); all++
    if (a.length === b.length) { same++; let k = 0; return { ...F[i], phones: w.phones.map((q) => (V.has(q[0]) ? [q[0], b[k++][1]] : [q[0], -1])) } }
    return { ...F[i], phones: w.phones.map((q) => [q[0], V.has(q[0]) ? Math.max(0, q[1]) : -1]) }
  })
  const t = S.flatMap((w) => w.phones.map((q) => q.slice(2)))
  const A = analyse(W, S.map((w) => +!!w.pause))
  o.push({ kinds: kindsOf(W), syl: A.syl.map((s) => ({ w: s.w, v: s.v, ph: s.ph, stress: s.stress, acc: s.acc, pp: s.pp, tp: s.tp })), ph: A.ph.map((p) => p.p), x: melodyFeatures(A, A.syl.map((s) => t[s.ph[s.ph.length - 1]][1] - t[s.ph[0]][0])) })
}
writeFileSync(out, JSON.stringify(o)); console.log(o.length, 'sentences, not used', o.filter((x) => !x).length, '; words with the same number of vowels', (same / all).toFixed(3))
