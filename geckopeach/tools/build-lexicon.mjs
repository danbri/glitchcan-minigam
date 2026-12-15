// Build data/cmudict.txt for the Geckopeach front end from the npm package
// cmu-pronouncing-dictionary (CMUdict, BSD-style licence; npm wrapper ISC).
//   cd <scratch> && npm i cmu-pronouncing-dictionary
//   node geckopeach/tools/build-lexicon.mjs <scratch>/node_modules/cmu-pronouncing-dictionary
// Keeps every pronunciation of each plain word (letters and apostrophes): the
// first as "word PH ...", the others as "word(2) PH ...", in CMUdict's order.
// src/g2p.js reads the first; its homograph rules pick a variant by context.
// EXTRAS adds words that CMUdict lacks (the h-vowel-d test words). Why: the
// geckopeach skill, "Front end".
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const EXTRAS = {
  hayed: 'HH EY1 D',
  hod: 'HH AA1 D',
  hawed: 'HH AO1 D',
  hoed: 'HH OW1 D',
}

const pkg = process.argv[2]
if (!pkg) throw new Error('usage: build-lexicon.mjs <path to cmu-pronouncing-dictionary>')
const { dictionary } = createRequire(import.meta.url)(resolve(pkg))
const entries = { ...dictionary }
for (const [w, p] of Object.entries(EXTRAS)) if (!entries[w]) entries[w] = p
const words = Object.keys(entries).filter((w) => /^[a-z']+$/.test(w)).sort()
let out = ''
let n = 0
let v = 0
for (const w of words) {
  out += w + ' ' + entries[w] + '\n'
  n++
  for (let k = 2; entries[`${w}(${k})`]; k++) {
    out += `${w}(${k}) ${entries[`${w}(${k})`]}\n`
    v++
  }
}
writeFileSync(fileURLToPath(new URL('../data/cmudict.txt', import.meta.url)), out)
console.log('words', n, 'variants', v, 'bytes', out.length)
