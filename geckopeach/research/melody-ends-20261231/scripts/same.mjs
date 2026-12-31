// Older persons and all questions: the same samples in the new engine folder.   node same.mjs <people-live-23> <new folder> <questions.json>        then odd texts, speeds, pitches and sample rates of the new persons: finite?
// From ../../reader-melody-20261231/scripts/same.mjs.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { load } from '../../reader-melody-20261231/scripts/open.mjs'
const [before, after, questions] = process.argv.slice(2)
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex').slice(0, 16)
const [a, b] = [await load(before), await load(after)]
let [n, bad] = [0, 0]
const T = ['I left my keys on the kitchen table again.', 'She says that every fish in this pond is older than the house. Do you believe her?']
for (const person of Object.keys(a.PEOPLE)) for (const [text, rate, pitch] of [[T[1], 1, 1], ...(/ask|calm|drift|both|clear/.test(person) ? [[T[0], 1.25, 1.3], [T[0], 0.8, 0.8]] : [])]) {
  n++
  const [x, y] = [a, b].map((e) => sha(e.sayAll(text, { person, folds: 'none', rate, pitch }, [1])[0]))
  if (x !== y) { bad++; console.log('OTHER SAMPLES', person, rate, pitch) }
}
console.log(Object.keys(a.PEOPLE).length, 'older persons,', n, 'comparisons,', bad, 'with other samples')
// Questions alone: samples. In paragraphs the sentences before them change, so there: times and points.
const points = (e, t, who) => { const s = e.speaker.score(t, 1, 1, 'none', who); while (s.more()); return s.sentences.map((q) => [q.phrases.at(-1).end, JSON.stringify([q.points, q.levels, q.phones])]) }
for (const [old, now] of [['womanask2', 'womanends'], ['manask2', 'manends']]) {
  const c = { alone: 0, other: 0, questions: 0, changed: 0, statements: 0, moved: 0 }
  for (const t of Object.values(JSON.parse(readFileSync(questions)))) {
    const [x, y] = [points(b, t, old), points(b, t, now)]
    x.forEach(([end, v], i) => { const k = v !== y[i][1]; if (end === '?') { c.questions++; c.changed += k } else { c.statements++; c.moved += k } })
    if (x.length === 1 && x[0][0] === '?') { c.alone++; if (sha(a.sayAll(t, { person: old, folds: 'none' }, [2])[0]) !== sha(b.sayAll(t, { person: now, folds: 'none' }, [2])[0])) c.other++ }
  }
  console.log(now, JSON.stringify(c))
}
const odd = ['Yes.', 'A.', 'Shh!', 'Pop, tick, tock, dog.', 'Mmm.', 'The bus leaves at 7:45, and a ticket costs £3.20.', T[1]]
let [m, wrong] = [0, 0]
for (const fs of [16000, 48000, 96000]) {
  const e = await load(after, fs)
  for (const person of ['womanends', 'manends']) for (const rate of [0.6, 1, 1.6]) for (const pitch of [0.7, 1, 1.5]) for (const text of fs === 48000 ? odd : [odd[3]]) {
    const x = e.sayAll(text, { person, rate, pitch, folds: 'none' }, [1])[0]
    m++
    if (x.length < 0.1 * fs || !x.every(Number.isFinite) || Math.max(...Array.from({ length: 1000 }, (_, i) => Math.abs(x[Math.floor((i * x.length) / 1000)]))) > 1.5) { wrong++; console.log('FAIL', person, fs, rate, pitch, text) }
  }
}
console.log(m, 'sounds of the new persons with odd texts, speeds, pitches, sample rates;', wrong, 'faults')
