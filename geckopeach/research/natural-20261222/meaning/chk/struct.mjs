// The sentences, words, syllables and phones of texts as the page makes them.   node struct.mjs <texts.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { loadLexicon, textToPhrases, wordVariants } from '../../../../src/g2p.js'
import { spoken } from '../../../../src/spoken.js'
import { wordsOf, analyse } from '../../../../src/prosody.js'
loadLexicon(readFileSync(new URL('../../../../data/cmudict.txt', import.meta.url), 'utf8'))
const o = {}
for (const [id, q] of Object.entries(JSON.parse(readFileSync(process.argv[2])))) {
  const ph = textToPhrases(spoken(q.text || q, (w) => wordVariants(w).length > 0)); o[id] = []
  for (let a = 0, b = 0; b < ph.length; b++) {
    if (!/[.?!]/.test(ph[b].end) && b < ph.length - 1) continue
    const w = wordsOf(ph.slice(a, b + 1)), A = analyse(w, w.map(() => 0)); a = b + 1
    o[id].push({ end: ph[b].end, w: w.map((x) => x.t), syl: A.syl, ph: A.ph })
  }
}
writeFileSync(process.argv[3], JSON.stringify(o))
