// Results of real.html.   node geckopeach/real/count.mjs GL3-XXXXX-XXXXX-XXXXX ...      or a text file with codes, or - for the standard input
// For each person: the answers for each kind, the rules of research/natural-20261222/real/README.md, and the clips in the order in which they came.
import { existsSync, readFileSync } from 'node:fs'
import { ANSWERS, CLIPS, DEVICES, KINDS, decode, meaning, orderOf, tally } from './code.js'
const input = process.argv.slice(2).map((a) => (a === '-' ? readFileSync(0, 'utf8') : existsSync(a) ? readFileSync(a, 'utf8') : a)).join('\n')
const { codes, bad } = decode(input)
for (const b of bad) console.log('Not a code of this test:', b)
const people = new Map()
for (const c of codes) if (people.has(c.visit)) console.log('Not counted:', c.code, '(the first code of this person counts)'); else people.set(c.visit, c)
console.log(people.size, 'person(s)')
for (const c of people.values()) {
  console.log(`\n${c.code}  (${DEVICES[c.device]})`)
  const t = tally(c.answers, c.wavers)
  for (const k of KINDS) {
    const x = t[k.id]
    console.log(`  ${k.id}  ${x.answers.map((a) => ANSWERS[a]).join(', ').padEnd(28)} points ${x.points} of 10  heard as ${x.heard || '(missing answer)'}  wavers ${x.wavers} of 2   ${k.what}`)
  }
  const m = meaning(t)
  for (const x of [m.people, ...m.computers, m.waver]) console.log(`  ${x.rule}: ${x.text}`)
  orderOf(c.visit).forEach((i, k) => console.log(`  ${String(k + 1).padStart(2)}. ${CLIPS[i].kind} ${ANSWERS[c.answers[i]]}${c.wavers[i] ? ', wavers' : ''}   "${CLIPS[i].text}"`))
}
