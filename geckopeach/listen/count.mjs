// Counts the answers of the listening test.
//   node count.mjs GL1-XXXXX-XXXXX-XXXXX ...        codes, or names of text files with codes in them; "-" reads the standard input
// For each question: the counts and an exact two-sided sign test. "No difference" is listed and not in the test. Rule: README.md, section 2.
import { existsSync, readFileSync } from 'node:fs'
import { DEVICES, PAIRS, QUESTIONS, decode, signTest, tally } from './code.js'

const LIMIT = 0.05 / 3 // three questions
const text = process.argv.slice(2).map((a) => (a === '-' ? readFileSync(0, 'utf8') : existsSync(a) ? readFileSync(a, 'utf8') : a)).join('\n')
const { codes, bad } = decode(text)
const people = []
let again = 0
for (const c of codes) {
  const old = people.find((p) => p.visit === c.visit)
  if (!old) people.push(c)
  else if (JSON.stringify([old.answers, old.device]) === JSON.stringify([c.answers, c.device])) again++
  else console.log(`Not counted: ${c.code} has the number of the visit of ${old.code}, so it is a second test of one person. The first code in the list counts.`)
}
for (const b of bad) console.log(`Not read (a letter is wrong or missing): ${b}`)
if (again) console.log(`${again} code(s) given more than one time; each is counted one time.`)
if (!people.length) {
  console.log('No result code found. Use: node count.mjs GL1-XXXXX-XXXXX-XXXXX ...')
  process.exit(1)
}
const T = people.map((p) => tally(p.answers))
const sum = (f) => T.reduce((s, t) => s + f(t), 0)
const round = (p) => (p < 0.001 ? 'under 0.001' : p.toFixed(3))
console.log(`${people.length} result(s). Listened with: ${DEVICES.map((d, i) => [d, people.filter((p) => p.device === i).length]).filter(([, n]) => n).map(([d, n]) => `${d} ${n}`).join(', ')}.`)

function verdict(a, b, A, B, forA, forB) {
  const p = signTest(a, b)
  const more = a > b ? A : B
  if (a + b < 7) return `TOO FEW ANSWERS to decide (${a + b} with a preference; 7 is the smallest number that can decide).`
  if (p < LIMIT && signTest(forA, forB) < LIMIT && forA > forB === a > b) return `DECIDED for "${more}" (limit 0.017, by answers and by persons), for these four sentences.`
  if (p < LIMIT) return `CLEAR FOR THESE ${people.length} LISTENER(S): "${more}". NOT DECIDED for other people: the count by persons is not clear yet. Ask more persons (7 with the same preference are the smallest number).`
  return `NOT DECIDED${p < 0.05 ? `, a hint for "${more}"` : ''}. ${a + b < 43 ? 'The number of answers is too small for a small difference: about 43 are necessary if 3 of 4 answers go one way.' : 'If there is a difference, it is small.'}`
}
for (const [q, { title, a: A, b: B }] of Object.entries(QUESTIONS)) {
  const a = sum((t) => t[q].a)
  const b = sum((t) => t[q].b)
  const forA = T.filter((t) => t[q].a > t[q].b).length
  const forB = T.filter((t) => t[q].b > t[q].a).length
  console.log(`\n${q}. ${title}`)
  console.log(`   ${A}: ${a}   ${B}: ${b}   no difference: ${sum((t) => t[q].none)}   not answered: ${sum((t) => t[q].missing)}`)
  console.log(`   sign test, two-sided: p = ${round(signTest(a, b))} (n = ${a + b}). ${verdict(a, b, A, B, forA, forB)}`)
  if (people.length > 1) console.log(`   each person as one vote: ${A} ${forA}, ${B} ${forB}, equal ${people.length - forA - forB}; p = ${round(signTest(forA, forB))}`)
  console.log(`   by sentence (${A} / ${B} / no difference): ${PAIRS.filter((x) => x.q === q).map((x) => {
    const one = people.map((c) => tally({ [x.id]: c.answers[x.id] })[q])
    return `${x.id} ${['a', 'b', 'none'].map((k) => one.reduce((s, t) => s + t[k], 0)).join('/')}`
  }).join('  ')}`)
}
const heard = sum((t) => t.same.heard)
const none = sum((t) => t.same.none)
console.log(`\nThe same file two times: a difference was heard ${heard} of ${heard + none} times.${heard + none ? ' This shows how often people choose one when there is nothing to hear.' : ''}`)
const [one, two] = [sum((t) => t.clip[0]), sum((t) => t.clip[1])]
console.log(`Clip 1 preferred ${one} times, clip 2 ${two} times (p = ${round(signTest(one, two))}); each version was clip 1 in half of the pairs of a question.`)
if (people.length > 1) console.log('The answers of one person are not independent. If the count of answers and the count of persons do not agree, believe the count of persons.')
