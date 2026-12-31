// All other persons give the same samples with and without the hooks of this record; the repaired woman gives finite samples at other speeds, pitches, sample rates and with odd texts.
//   node same.mjs <page folder before> <page folder with stops.js and hooks.py>      From ../../correction-woman-20261230/scripts/same.mjs
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { load, PERSONS } from './lib.mjs'
const [before, after, only] = process.argv.slice(2) // only = 'odd': only the second part
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex').slice(0, 16)
const about = (x, fs) => { let p = 0, e = 0, bad = 0; for (const v of x) { if (!Number.isFinite(v)) bad++; p = Math.max(p, Math.abs(v)); e += v * v } return { bad, peak: +p.toFixed(2), level: +(10 * Math.log10(e / x.length)).toFixed(1), seconds: +(x.length / fs).toFixed(2) } }
const T = ['I left my keys on the kitchen table again.', 'She says that every fish in this pond is older than the house. Do you believe her?']
let faults = 0
if (only !== 'odd') {
  const [a, b] = [await load(before), await load(after)]
  const all = { ...a.PEOPLE, 'plain woman': PERSONS.woman.person }
  for (const [name, who] of Object.entries(all)) for (const folds of ['none', 'breath']) {
    const person = a.PEOPLE[name] ? name : who
    const [x, y] = [a.sayAll(T[1], { person, folds }, [1])[0], b.sayAll(T[1], { person, folds }, [1])[0]].map(sha)
    if (x !== y) faults++
    console.log(x === y ? 'ok   same samples' : 'FAIL other samples', name, folds, x)
  }
}
const odd = ['Yes.', 'A.', 'Shh!', 'Pop, tick, tock, dog.', 'Mmm.', T[0], T[1]]
const form = { ...PERSONS.woman.person, stops: 'woman', melody: 0.5 }
let n = 0
for (const fs of [16000, 22050, 44100, 48000, 96000]) {
  const e = await load(after, fs)
  e.speaker.addStops('woman', readFileSync(after + '/engine/data/new-voice-stops-woman.json', 'utf8'))
  for (const rate of [0.7, 1, 1.3]) for (const pitch of [0.8, 1, 1.3]) for (const text of fs === 48000 ? odd : [odd[3], T[0]]) {
    const [x, y] = [PERSONS.woman.person, form].map((person) => about(e.sayAll(text, { person, rate, pitch }, [1])[0], fs))
    n++
    if (y.bad || y.seconds < 0.1) faults++
    if (y.bad || y.peak > 1.5 * x.peak + 0.05 || Math.abs(x.level - y.level) > 4) console.log(y.bad ? 'FAIL not finite' : 'look', JSON.stringify({ fs, rate, pitch, text }), JSON.stringify(x), JSON.stringify(y))
  }
}
console.log(n, 'sounds of the repaired woman;', faults ? faults + ' FAULTS' : 'all right')
