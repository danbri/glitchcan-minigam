// What two or more timing files say for texts, without sound.   node say.mjs <phrases.json {id: {phrases}}> <out.json> <name>=<timing.json>[;{"spread":[0,0,0]}] ...
// out: {name: {id: {t0, t1, br, y: [four pitch values of each syllable, semitones over 100 Hz], syl: [[vowel index or -1, main stress, function word, first phone, last phone]], lev: [units of 4 dB for each syllable or null]}}}
import { readFileSync, writeFileSync } from 'node:fs'
import { Prosody, wordsOf, analyse } from '../../../src/prosody.js'
const [inp, out, ...files] = process.argv.slice(2), T = JSON.parse(readFileSync(inp)), o = {}, r = (v) => Math.round(v * 1e4) / 1e4
for (const f of files) {
  const [name, rest] = f.split('='), [file, set] = rest.split(';'), q = JSON.parse(readFileSync(file)), P = new Prosody({ ...q, choice: { ...q.choice, ...JSON.parse(set || '{}') } })
  o[name] = {}
  for (const [id, { phrases }] of Object.entries(T)) {
    const words = wordsOf(phrases.map((p) => ({ ...p, words: p.words.map((w) => ({ ...w, phones: w.phones.map(([p, stress]) => ({ p, stress })) })) }))), s = P.one(words, { seed: 0 }), A = analyse(words, s.breaks), y = []
    for (let k = 0; k < A.syl.length; k++) y.push(s.knots.slice(4 * k, 4 * k + 4).map((v) => r(v[1])))
    let j = 0
    o[name][id] = { t0: s.phones.map((p) => r(p.t0)), t1: s.phones.map((p) => r(p.t1)), br: s.breaks, y, kn: s.knots.map((v) => [r(v[0]), r(v[1])]), syl: A.syl.map((z) => [z.v, z.stress, words[z.w].func, z.ph[0], z.ph[z.ph.length - 1]]), lev: A.syl.map((z) => (z.v < 0 || !s.level ? null : r(s.level.v[2 * j++]))) }
  }
}
writeFileSync(out, JSON.stringify(o))
