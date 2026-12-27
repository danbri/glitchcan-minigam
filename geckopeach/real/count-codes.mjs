// Reads the result codes of a one-minute listening test: count.mjs here and ../which/count.mjs.
import { existsSync, readFileSync } from 'node:fs'

export function count({ ANSWERS, CLIPS, DEVICES, KINDS, decode, lines, orderOf, tally }) {
  const input = process.argv.slice(2).map((a) => (a === '-' ? readFileSync(0, 'utf8') : existsSync(a) ? readFileSync(a, 'utf8') : a)).join('\n')
  const { codes, bad } = decode(input)
  for (const b of bad) console.log('Not a code of this test:', b)
  const people = new Map()
  for (const c of codes) if (people.has(c.visit)) console.log('Not counted:', c.code, '(the first code of this person counts)'); else people.set(c.visit, c)
  console.log(people.size, 'person(s)')
  for (const c of people.values()) {
    console.log(`\n${c.code}  (${DEVICES[c.device]})`)
    const t = tally(c.answers)
    for (const k of KINDS) {
      const x = t[k.id]
      console.log(`  ${k.id}  ${x.answers.map((a) => ANSWERS[a]).join(', ').padEnd(28)} points ${x.points} of 10  heard as ${x.heard || '(missing answer)'}   ${k.what}`)
    }
    for (const x of lines(t)) console.log(`  ${x.rule}: ${x.text}`)
    orderOf(c.visit).forEach((i, k) => console.log(`  ${String(k + 1).padStart(2)}. ${CLIPS[i].kind} ${ANSWERS[c.answers[i]]}   "${CLIPS[i].text}"`))
  }
}
