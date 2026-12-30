// Texts {id: text} on stdin -> {id: [{ end, words: [{ text, func, phones: [[sound, stress]] }] }]}: the words of the page (geckospeach.js).
import { readFileSync } from 'node:fs'
import * as G from '../../../geckospeach.js'
const dictionary = new G.Dictionary(readFileSync(new URL('../../../data/words.txt', import.meta.url), 'utf8'))
const o = {}
for (const [id, t] of Object.entries(JSON.parse(readFileSync(0)))) o[id] = G.readText(t, dictionary).map((p) => ({ end: p.end, words: p.words.map((w) => ({ text: w.text, func: +!!w.func, phones: w.phones.map((q) => [q.p, q.stress ?? null]) })) }))
process.stdout.write(JSON.stringify(o))
