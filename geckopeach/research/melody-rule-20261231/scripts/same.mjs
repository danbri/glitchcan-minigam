// The new engine folder against the old one: all older persons must give the same samples; the new persons must give finite samples at all speeds, pitches, sample rates and with odd texts.
// From ../../reader-melody-20261231/scripts/same.mjs; also: the questions of the new persons against those of today.
//   node same.mjs <folder of people-live-17> <new folder> [odd]        odd: only the second part.   WHO=manboth,womanclear
import { createHash } from 'node:crypto'
import { load } from '../../reader-melody-20261231/scripts/open.mjs'
const [before, after, only] = process.argv.slice(2)
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex').slice(0, 16)
const T = ['I left my keys on the kitchen table again.', 'She says that every fish in this pond is older than the house. Do you believe her?']
const NEW = (process.env.WHO || 'mantune,womantune').split(',')
let faults = 0
if (!only) {
  const [a, b] = [await load(before), await load(after)]
  const jobs = Object.keys(a.PEOPLE).flatMap((p) => [[p, 'none', 1, 1, T[1]], [p, 'breath', 1, 1, T[0]], ...(/sharp|correct|both|clear|stops|9$/.test(p) ? [[p, 'none', 1.25, 1.3, T[0]], [p, 'none', 0.8, 0.8, T[0]]] : [])])
  for (const [person, folds, rate, pitch, text] of jobs) {
    const [x, y] = [a, b].map((e) => sha(e.sayAll(text, { person, folds, rate, pitch }, [1])[0]))
    if (x !== y) { faults++; console.log('OTHER SAMPLES', person, folds, rate, pitch) }
  }
  console.log(Object.keys(a.PEOPLE).length, 'older persons,', jobs.length, 'comparisons,', faults, 'with other samples')
}
const about = (x, fs) => { let p = 0, e = 0, bad = 0; for (const v of x) { if (!Number.isFinite(v)) bad++; p = Math.max(p, Math.abs(v)); e += v * v } return { bad, peak: +p.toFixed(2), level: +(10 * Math.log10(e)).toFixed(1), seconds: +(x.length / fs).toFixed(2) } }
const odd = ['Yes.', 'A.', 'Shh!', 'Pop, tick, tock, dog.', 'Mmm.', 'The bus leaves at 7:45, and a ticket costs £3.20.', T[1]]
let n = 0
if (only !== 'questions')
for (const fs of [16000, 22050, 44100, 48000, 96000]) {
  const e = await load(after, fs)
  for (const person of NEW) for (const rate of [0.6, 1, 1.6]) for (const pitch of [0.7, 1, 1.5]) for (const text of fs === 48000 ? odd : [odd[3]]) {
    const without = e.PEOPLE[{ mantune: "manboth", womantune: "womanclear", maneven: "manboth", womaneven: "womanclear", manevenhalf: "manboth", womanevenhalf: "womanclear", manevenmean: "manboth", womanevenmean: "womanclear" }[person]]
    const [x, y] = [without, person].map((person) => about(e.sayAll(text, { person, rate, pitch }, [1])[0], fs))
    n++
    if (y.bad || y.seconds < 0.1 || y.peak > 1.5 * x.peak + 0.1 || Math.abs(x.level - y.level) > 4) console.log((y.bad || y.seconds < 0.1) && ++faults ? 'FAIL' : 'look', JSON.stringify({ person, fs, rate, pitch, text }), JSON.stringify(x), JSON.stringify(y))
  }
}
console.log(n, 'sounds of the new persons;', faults ? faults + ' FAULTS' : 'all finite')
if (only === 'questions') {
  const e = await load(after)
  const Q = ['Did anyone feed the rabbits this morning?', 'Is there a cash machine near the station?', 'Where did you put the scissors?', 'When the shop is closed, who takes the parcels?', 'Do you want tea, or would you like some coffee?', 'You sold the car?']
  let other = 0
  for (const [a, b] of [['manboth', 'maneven'], ['womanclear', 'womaneven'], ['manboth', 'manevenhalf'], ['womanclear', 'womanevenhalf']]) for (const t of Q) if (sha(e.sayAll(t, { person: a }, [1])[0]) !== sha(e.sayAll(t, { person: b }, [1])[0])) { other++; console.log('OTHER', b, t) }
  console.log(4 * Q.length, 'questions,', other, 'with other samples than today')
}
