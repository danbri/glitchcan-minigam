// even.js against rule.py on real statements.   node parity.mjs <page folder> <file of parity.py> 
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const { evenMelody } = await import(pathToFileURL(process.argv[2] + '/engine/even.js').href)
let [n, most] = [0, 0]
for (const { reading, amount, s, own, out } of JSON.parse(readFileSync(process.argv[3]))) {
  const r = evenMelody(s, own.map((y) => y.map((v) => v / 3)), { reading, amount })
  r.forEach((y, i) => y.forEach((v, j) => { n++; most = Math.max(most, Math.abs(3 * v - out[i][j])) }))
}
console.log(n, 'values, largest difference', most.toFixed(4), 'semitones')
