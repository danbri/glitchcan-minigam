// Older persons in the new engine against people-live-19, on other texts, speeds and pitches than same.mjs; and the new persons: the same text two times, faults at the ends of the dials.   node same2.mjs <people-live-19> <new folder>
import { createHash } from 'node:crypto'
import { load } from '../../scripts/open.mjs'
const [before, after] = process.argv.slice(2)
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex').slice(0, 16)
const [a, b] = [await load(before), await load(after)]
const T = ['An orange cat sleeps on the roof.', 'Is that all?', 'Take the stairs, the second door, and then the lift. Nobody lives there.\n\nWho left the gate open?']
let [n, faults] = [0, 0]
const people = Object.keys(a.PEOPLE)
people.forEach((person, k) => {
  const late = /both|clear|sharp|present|correct/.test(person)
  for (const [t, rate, pitch, noise] of late ? [[0, 0.7, 1.1, 3], [1, 1.3, 0.85, 4], [2, 1, 1, 7]] : [[k % 3, [0.7, 1.15, 1][k % 3], [1.2, 0.9, 1][k % 3], 3]]) {
    const [x, y] = [a, b].map((e) => sha(e.sayAll(T[t], { person, rate, pitch }, [noise])[0]))
    n++
    if (x !== y) { faults++; console.log('OTHER SAMPLES', person, t, rate, pitch) }
  }
})
console.log(people.length, 'older persons', n, 'comparisons', faults, 'with other samples')
for (const person of ['mantune', 'womantune']) {
  const [x, y] = [1, 2].map(() => sha(b.sayAll(T[2], { person }, [5])[0]))
  const old = { mantune: 'manboth', womantune: 'womanclear' }[person]
  const [p, q] = [person, old].map((w) => b.speaker.score(T[2], 1, 1, 'none', w))
  while (p.more());
  while (q.more());
  console.log(person, 'two times the same:', x === y, '| the times of the sounds as', old + ':', JSON.stringify(p.segments) === JSON.stringify(q.segments), '| seconds', p.end.toFixed(2), q.end.toFixed(2), '| paragraphs left:', p.paragraphs?.length, JSON.stringify(p.paragraphs?.[0]?.index))
}
