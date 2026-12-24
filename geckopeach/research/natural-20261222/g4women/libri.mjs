// Sentences of the corpus (../melody/prep.py: words with phone times) -> the length features of src/prosody.js.   node libri.mjs <words.json> <out.f32> <out.json>
import { readFileSync, writeFileSync, openSync, writeSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { analyse, wordsOf, VOWELS, phoneFeatures } from '../../../src/prosody.js'
loadLexicon(readFileSync(new URL('../../../data/cmudict.txt', import.meta.url), 'utf8'))
const [inp, bin, out] = process.argv.slice(2), V = new Set(VOWELS), plain = (t) => t.toLowerCase().replace(/[^a-z]/g, ''), o = [], fd = openSync(bin, 'w')
for (const S of JSON.parse(readFileSync(inp))) {
  const F = wordsOf(textToPhrases(S.map((w) => w.t + w.end).join(' ')))
  if (F.length !== S.length || F.some((w, i) => plain(w.t) !== plain(S[i].t))) { o.push(null); continue }
  const W = S.map((w, i) => {
    const a = w.phones.filter((q) => V.has(q[0])), b = F[i].phones.filter((q) => V.has(q[0]))
    if (a.length === b.length) { let k = 0; return { ...F[i], phones: w.phones.map((q) => (V.has(q[0]) ? [q[0], b[k++][1]] : [q[0], -1])) } }
    return { ...F[i], phones: w.phones.map((q) => [q[0], V.has(q[0]) ? Math.max(0, q[1]) : -1]) }
  })
  const A = analyse(W, S.map((w) => +!!w.pause)), X = phoneFeatures(A)
  writeSync(fd, new Uint8Array(new Float32Array(X.flat()).buffer))
  o.push({ n: X.length, m: X[0].length, ph: A.ph.map((p) => p.p), t: S.flatMap((w) => w.phones.map((q) => q.slice(2))), text: S.map((w) => plain(w.t)).join(' ') })
}
writeFileSync(out, JSON.stringify(o)); console.log(o.length, 'sentences, not used', o.filter((x) => !x).length)
