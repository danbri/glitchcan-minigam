// Results of ladder.html.   node geckopeach/ladder/count.mjs GL2-XXXXX-XXXXX-XXXXX ...      or a text file with codes, or - for the standard input
// For each person and for all: points of each step, the rule of research/natural-20261222/ladder2/README.md, and the answers for each sentence in the order in which they came.
import { existsSync, readFileSync } from 'node:fs'
import { ANSWERS, CLIPS, DEVICES, STEPS, TEXTS, decode, meaning, orderOf, tally } from './code.js'
const input = process.argv.slice(2).map((a) => (a === '-' ? readFileSync(0, 'utf8') : existsSync(a) ? readFileSync(a, 'utf8') : a)).join('\n')
const { codes, bad } = decode(input)
for (const b of bad) console.log('Not a code of this test:', b)
const people = new Map()
for (const c of codes) if (people.has(c.visit)) console.log('Not counted:', c.code, '(the first code of this person counts)'); else people.set(c.visit, c)
console.log(people.size, 'person(s)')
const table = (t) => t.forEach((s, k) => console.log(`  step ${s.id.padEnd(2)} machine ${s.machine}  in between ${s.between}  person ${s.person}  points ${s.points} of ${2 * (s.machine + s.between + s.person)}${s.heard ? '  heard as ' + s.heard : ''}   ${STEPS[k].name}`))
for (const c of people.values()) {
  console.log(`\n${c.code}  (${DEVICES[c.device]})`)
  const t = tally(c.answers)
  table(t)
  console.log('  ' + meaning(t))
  const order = orderOf(c.visit)
  for (let i = 0; i < order.length; i += 5) console.log(`  "${TEXTS[CLIPS[order[i]].text]}": ` + order.slice(i, i + 5).map((k) => `${CLIPS[k].step} ${ANSWERS[c.answers[k]]}`).join(', '))
}
if (people.size > 1) {
  console.log('\nAll persons together (no rule was written for this; read it as a direction)')
  const all = [...people.values()].map((c) => tally(c.answers))
  table(STEPS.map(({ id }, k) => all.reduce((s, t) => ({ id, machine: s.machine + t[k].machine, between: s.between + t[k].between, person: s.person + t[k].person, points: s.points + t[k].points }), { machine: 0, between: 0, person: 0, points: 0 })))
}
