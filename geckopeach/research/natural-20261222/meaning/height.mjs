// Is the voice as high and as fast as before? Two timing files, statements without a comma of the Harvard set and of set M (no test text).   node height.mjs <old file> <new file>
// Prints the difference of the mean pitch without the last two syllables (semitones: the ends differ on purpose) and of the time of a sentence (ln).
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../src/g2p.js'
import { Prosody, wordsOf } from '../../../src/prosody.js'
const rd = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)))
loadLexicon(readFileSync(new URL('../../../data/cmudict.txt', import.meta.url), 'utf8'))
const T = [...rd('../../largeset-20261216/sentences.json'), ...Object.values(rd('../melody/texts-m.json'))].map((s) => s.text || s).filter((s) => /^[^,?.!]+\.$/.test(s)).map((s) => wordsOf(textToPhrases(s)))
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length
const [a, b] = process.argv.slice(2, 4).map((f) => { const P = new Prosody(JSON.parse(readFileSync(f))); return T.map((w) => { const r = P.one(w); return [mean(r.knots.slice(0, -8).map((k) => k[1])), Math.log(r.dur)] }) })
console.log(T.length, 'sentences; new minus old: pitch', mean(a.map((x, i) => b[i][0] - x[0])).toFixed(2), 'semitones, time', mean(a.map((x, i) => b[i][1] - x[1])).toFixed(3))
