// Two pages in Node: all persons of the page before give the same samples; the woman with her correction gives finite samples at other speeds, pitches, sample rates and with odd texts.
//   node same.mjs <folder of the page before> <folder of the page with her correction> [person: only this one in the first part]
import { createHash } from 'node:crypto'
import { FORMS, load } from './lib.mjs'
const [before, after, only] = process.argv.slice(2)
const sha = (x) => createHash('sha256').update(Buffer.from(x.buffer)).digest('hex').slice(0, 16)
const about = (x, fs) => { let p = 0, e = 0, bad = 0; for (const v of x) { if (!Number.isFinite(v)) bad++; p = Math.max(p, Math.abs(v)); e += v * v } return { bad, peak: +p.toFixed(2), level: +(10 * Math.log10(e / x.length)).toFixed(1), seconds: +(x.length / fs).toFixed(2) } }
const T = ['I left my keys on the kitchen table again.', 'She says that every fish in this pond is older than the house. Do you believe her?']
let faults = 0
{
  const [a, b] = [await load(before), await load(after)]
  for (const person of only ? [only] : Object.keys(a.PEOPLE)) for (const folds of ['none', 'breath']) {
    const [x, y] = [a.say(T[0], { person, folds }), b.say(T[0], { person, folds })].map(sha)
    if (x !== y) faults++
    console.log(x === y ? 'ok   same samples' : 'FAIL other samples', person, folds, x)
  }
}
const odd = ['Yes.', 'A.', 'Shh!', 'Six, six, six; psst.', 'Mmm.', 'I left my keys on the kitchen table again.', T[1]]
for (const fs of [16000, 22050, 44100, 48000, 96000]) {
  const e = await load(after, fs)
  for (const rate of [0.7, 1, 1.3]) for (const pitch of [0.8, 1, 1.3]) for (const text of fs === 48000 ? odd : [odd[4], odd[5]]) {
    const [x, y] = [FORMS.body33.person, { ...FORMS.body33.person, correct: 'woman' }].map((person) => about(e.say(text, { person, rate, pitch }), fs))
    const bad = x.bad || y.bad || y.peak > 1.5 * x.peak + 0.05 || Math.abs(x.level - y.level) > 4
    if (y.bad) faults++
    if (bad || (text === odd[5] && (rate !== 1) === (pitch !== 1))) console.log(y.bad ? 'FAIL not finite' : bad ? 'look' : 'ok  ', JSON.stringify({ fs, rate, pitch, text: text.slice(0, 20) }), '| without:', JSON.stringify(x), '| with:', JSON.stringify(y))
  }
}
console.log(faults ? faults + ' FAULTS' : 'all right')
