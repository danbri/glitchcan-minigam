// Closure instants of texts for a list of settings of the irregularity (for onset.py).   node onset.mjs <texts.json> <irr list.json> <out.json> [seeds]
import { readFileSync, writeFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { Prosody, wordsOf, VOICED, rng } from '../../../src/prosody.js'
const rd = (p) => readFileSync(new URL('../../../data/' + p, import.meta.url), 'utf8'); loadLexicon(rd('cmudict.txt'))
const [texts, list, out, seeds = 5] = process.argv.slice(2), P = new Prosody(JSON.parse(rd('prosody-man.json'))), T = Object.values(JSON.parse(readFileSync(texts))).map((t) => P.one(wordsOf(textToPhrases(t))))
writeFileSync(out, JSON.stringify(JSON.parse(readFileSync(list)).map((irr) => T.flatMap((r, i) => Array.from({ length: +seeds }, (_, s) => {
  const g = P.pulses(r.phones, r.knots, r.dur, rng(1000 * s + i), { irr: { ...P.q.irr, ...irr } }).pulses.map((v) => +v.toFixed(7)); return { g, v: g.map((t) => +r.phones.some((p) => VOICED.has(p.p) && t >= p.t0 && t < p.t1)) }
})))))
