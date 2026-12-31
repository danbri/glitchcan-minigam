// The repair on the engine of people-live-22 (manask, womanask): older persons, questions, statements.   node base22.mjs <people-live-22> <the same after engine.py>
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { load } from '../../../reader-melody-20261231/scripts/open.mjs'
const [a, b] = [await load(process.argv[2]), await load(process.argv[3])]
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex').slice(0, 16)
const P = Object.keys(a.PEOPLE), T = 'Is it late? The bus has gone, so we must walk.'
let bad = 0
for (const person of P.slice(-14)) if (sha(a.sayAll(T, { person }, [3])[0]) !== sha(b.sayAll(T, { person }, [3])[0])) { bad++; console.log('OTHER', person) }
console.log('last 14 of', P.length, 'persons:', bad, 'with other samples')
const Q = JSON.parse(readFileSync(new URL('../data/texts-questions.json', import.meta.url)))
const points = (e, t, who) => { const s = e.speaker.score(t, 1, 1, 'none', who); while (s.more()); return s.sentences.map((q) => [q.phrases.at(-1).end, JSON.stringify(q.points)]) }
for (const w of ['manask', 'womanask']) {
  const who = { ...b.PEOPLE[w], even: 1, mean: true }
  let [n, q, s, o] = [0, 0, 0, 0]
  for (const t of Object.values(Q)) { const [x, y] = [points(b, t, w), points(b, t, who)]; x.forEach(([e, v], i) => { if (e === '?') { n++; q += v !== y[i][1] } else { s++; o += v !== y[i][1] } }) }
  console.log(w, n, 'questions,', q, 'with other points;', s, 'statements,', o, 'changed')
}
