// The pitch at the end of the texts of a voice folder: last value and movement (last minus lowest of the last two syllables), semitones round the man's middle.
//   node ends.mjs <texts.json> <geckopeach folder> ...      prints share of ends that rise and the spread, for yes/no, wh and statement texts
import { readFileSync } from 'node:fs'
const [texts, ...F] = process.argv.slice(2), T = Object.entries(JSON.parse(readFileSync(texts)))
const ms = (v) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return m.toFixed(1) + ' (SD ' + Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1)).toFixed(1) + ')' }
for (const f of F) {
  const G = await import(f + '/src/g2p.js'), Q = await import(f + '/src/prosody.js'); G.loadLexicon(readFileSync(f + '/data/cmudict.txt', 'utf8')); const P = new Q.Prosody(JSON.parse(readFileSync(f + '/data/prosody-man.json'))), R = {}
  for (const [id, t] of T) for (let seed = 0; seed < 5; seed++) { const k = P.one(Q.wordsOf(G.textToPhrases(t)), { seed }).knots.map((q) => q[1] - 3.88), l = k.slice(-8); (R[id[0]] ||= []).push([l.at(-1), l.at(-1) - Math.min(...l), k.reduce((a, b) => a + b, 0) / k.length]) }
  console.log(f.split('/').at(-1), Object.entries(R).map(([k, v]) => `${k}: end ${ms(v.map((q) => q[0]))} move ${ms(v.map((q) => q[1]))} mean ${ms(v.map((q) => q[2]))} end over 1.5: ${(v.filter((q) => q[0] > 1.5).length / v.length).toFixed(2)} move over 2: ${(v.filter((q) => q[1] > 2).length / v.length).toFixed(2)}`).join('\n    '))
}
