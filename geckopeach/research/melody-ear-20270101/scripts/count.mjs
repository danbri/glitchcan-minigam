// Which form did the owner choose, how often, and what do we do next? The rule was written before the answer: ../README.md, section 6.
//   node count.mjs "ME1: A C - B B A" [key.json]
import { readFileSync } from 'node:fs'
const [text, file = new URL('../../../snapshots/melody-ear-1/key.json', import.meta.url)] = process.argv.slice(2)
const line = (text ?? '').split(/\n|Wrong:/i)[0].replace(/no difference/gi, '-').replace(/[–—−]/g, '-').replace(/^.*ME1\s*:/i, '').replace(/["'“”‘’]/g, '').toUpperCase()
const answers = line.match(/[ABC?-]/g) ?? []
if (answers.length !== 6 || /[^ABC?\-\s,.]/.test(line)) { console.error('I need six answers, for example "ME1: A C - B B A". I found: ' + answers.join(' ')); process.exit(1) }
const { questions } = JSON.parse(readFileSync(file))
const count = { T: 0, M: 0, R: 0, '-': 0, '?': 0 }
questions.forEach((q, i) => {
  const form = q[answers[i]] ?? answers[i]
  count[form]++
  console.log(`${q.question} ${q.person.padEnd(5)} ${answers[i]} = ${{ T: 'T today', M: 'M melody of the readers', R: 'R melody and rhythm of the readers', '-': 'no difference', '?': 'no answer' }[form]}   (${q.text})`)
})
const { T, M, R } = count
const same = count['-']
console.log(`\nT ${T}, M ${M}, R ${R}, no difference ${same}, no answer ${count['?']}`)
// 4 or more: a difference of 2 comes by guessing in 69 of 100 cases, 4 in 22 (../check.md)
const part = R - M >= 4 ? 'the rhythm first' : M - R >= 4 ? 'the melody only' : 'melody and rhythm together (M and R are too near to each other to say which)'
if (count['?']) console.log('Not all questions have an answer. The rule needs six.')
else if (M + R >= 5 && !T) console.log(`YES (by guessing 9 %). Work on it: ${part}.`)
else if (M + R >= 4) console.log(`PERHAPS (by guessing 59 %). No training. One more page with six new pairs, T against ${R > M ? 'R' : M > R ? 'M' : 'R (equal, so the form with both changes)'}. Work on it only if that form wins 5 of 6.`)
else if (T + same >= 4) console.log('NO (by guessing 10 %). No more work on melody or rhythm. The time goes to the sound itself.')
else console.log('NOT CLEAR (by guessing 22 %). If there is a gain, it is small. No training, no second page.')
