// Texts {id: text} on stdin -> {id: [{ end, words: [{ text, func, phones: [[phone, stress or null]] }] }]} on stdout, by the front end of the page. A text with a word that is not in CMUdict gets `rules: true` on this word.
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases, wordVariants } from '../../../src/g2p.js'
import { spoken } from '../../../src/spoken.js'
loadLexicon(readFileSync(new URL('../../../data/cmudict.txt', import.meta.url)).toString())
const o = {}
for (const [id, t] of Object.entries(JSON.parse(readFileSync(0)))) o[id] = textToPhrases(spoken(t, (w) => wordVariants(w).length > 0)).map((p) => ({ end: p.end, words: p.words.map((w) => ({ text: w.text, func: +!!w.func, ...(w.source === 'rules' && { rules: true }), phones: w.phones.map((q) => [q.p, q.stress ?? null]) })) }))
process.stdout.write(JSON.stringify(o))
