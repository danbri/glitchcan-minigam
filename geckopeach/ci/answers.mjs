// Reads the codes of the blind choice on progress.html ("GP1 XXXXXX XXXXXX ...") and counts the answers.
//   node geckopeach/ci/answers.mjs <index.json of ml/geckospeach-results> "GP1 ..."
// One answer = 30 bits: place of A in index.results 11, of B 11, sentence 3, answer 2 (1 = A, 2 = B, 3 = no difference), check 3. The list only grows, so old codes stay valid.
import { readFileSync } from 'node:fs'
const { results } = JSON.parse(readFileSync(process.argv[2]))
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const check = (v) => (v ^ (v >>> 3) ^ (v >>> 7) ^ (v >>> 12) ^ (v >>> 18) ^ (v >>> 23)) & 7
const name = (n) => results[n]?.path || 'not in the list'
const table = {}
for (const w of process.argv.slice(3).join(' ').toUpperCase().replace(/GP1/g, ' ').trim().split(/[\s,]+/)) {
  const all = [...w.replace(/O/g, '0').replace(/[IL]/g, '1')].reduce((s, c) => s * 32 + LETTERS.indexOf(c), 0)
  const v = Math.floor(all / 8)
  if (!/^[0-9A-Z]{6}$/.test(w) || check(v) !== all % 8) { console.log(w, 'is not a valid code'); continue }
  const [a, b, t, answer] = [v >>> 16, (v >>> 5) & 2047, (v >>> 2) & 7, v & 3]
  console.log(`${w}: t${t + 1}, A ${name(a)}, B ${name(b)}: ${['?', 'A', 'B', 'no difference'][answer]}`)
  for (const [me, my] of [[a, 1], [b, 2]]) { const x = (table[name(me)] ??= { pairs: 0, more_like_a_person: 0, no_difference: 0 }); x.pairs++; x.more_like_a_person += answer === my; x.no_difference += answer === 3 }
}
console.table(table)
