// Build data/cmudict.txt for the Geckopeach front end from the npm package
// cmu-pronouncing-dictionary (CMUdict, BSD-style licence; npm wrapper ISC).
//   cd <scratch> && npm i cmu-pronouncing-dictionary
//   node geckopeach/tools/build-lexicon.mjs <scratch>/node_modules/cmu-pronouncing-dictionary
// Keeps the first pronunciation of each plain word (letters and apostrophes).
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const pkg = process.argv[2]
if (!pkg) throw new Error('usage: build-lexicon.mjs <path to cmu-pronouncing-dictionary>')
const { dictionary } = createRequire(import.meta.url)(resolve(pkg))
let out = ''
let n = 0
for (const w of Object.keys(dictionary).sort()) {
  if (/\(\d\)$/.test(w) || !/^[a-z']+$/.test(w)) continue
  out += w + ' ' + dictionary[w] + '\n'
  n++
}
writeFileSync(fileURLToPath(new URL('../data/cmudict.txt', import.meta.url)), out)
console.log('words', n, 'bytes', out.length)
