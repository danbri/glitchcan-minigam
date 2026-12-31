// Older persons and questions: the same samples in the new engine as in people-live-23 (test I), other texts than the author; and the questions at a second and third place.   node same.mjs <people-live-23> <new folder>
import { createHash } from 'node:crypto'
import { load } from '../../../reader-melody-20261231/scripts/open.mjs'
const [before, after] = process.argv.slice(2), a = await load(before), b = await load(after), sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex')
let n = 0, bad = 0
const T = ['Turn left at the old mill, then ring the bell.', 'Is this seat free? I have a ticket for number 27.']
for (const person of Object.keys(a.PEOPLE)) for (const t of T) { n++; if (sha(a.sayAll(t, { person, folds: 'none' }, [33])[0]) !== sha(b.sayAll(t, { person, folds: 'none' }, [33])[0])) { bad++; console.log('OTHER', person, t) } }
console.log(Object.keys(a.PEOPLE).length, 'older persons', n, 'comparisons', bad, 'other')
const Q = ['Did you feed the cat?', 'Who left the gate open?', 'Tea or coffee?', 'Really?', 'You are coming tomorrow?', 'How much is it?', 'Could we meet on Friday, or is that too early?']
const pts = (e, t, person) => { const s = e.speaker.score(t, 1, 1, 'none', person); while (s.more()); return s.sentences }
for (const [o, w] of [['womanask2', 'womanends'], ['manask2', 'manends']]) {
  let [alone, inside, moved, st] = [0, 0, 0, 0]
  for (const q of Q) {
    alone += sha(a.sayAll(q, { person: o, folds: 'none' }, [34])[0]) !== sha(b.sayAll(q, { person: w, folds: 'none' }, [34])[0])
    const t = `The shop was shut. We waited for an hour. ${q} Nobody could say.`, x = pts(a, t, o), y = pts(b, t, w)
    x.forEach((s, i) => { const d = JSON.stringify([s.points, s.levels]) !== JSON.stringify([y[i].points, y[i].levels]); if (s.phrases.at(-1).end === '?') inside += d; else { st++; moved += d } })
  }
  console.log(w, Q.length, 'questions; alone with other samples', alone, '; in a paragraph with other points', inside, '; statements changed', moved, 'of', st)
}
