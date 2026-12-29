// Time of the networks until the first piece of sound, and for all of it, in Node.   node speed.mjs <forms.json> <folder of make.py> <forms ...>
import { readFileSync } from 'node:fs'
import { renderer } from '../../../tools/new-voice-render.mjs'
const [forms, data, ...names] = process.argv.slice(2)
const F = JSON.parse(readFileSync(forms))
const r = await renderer('new')
const texts = ['I left my keys on the kitchen table again.', 'Why is it always so cold in your kitchen, even in July?', 'The bus leaves at 7:45, and a ticket costs £3.20.']
const middle = (v) => v.sort((a, b) => a - b)[v.length >> 1].toFixed(0)
for (const name of names) if (F[name].sound) {
  const t = performance.now()
  r.speaker.addRhythm(name, readFileSync(`${data}/new-voice-${name}.json`, 'utf8'), readFileSync(`${data}/new-voice-${name}.bin`).buffer.slice(0))
  console.log(name, 'files read in', (performance.now() - t).toFixed(0), 'ms')
}
for (let round = 0; round < 2; round++) for (const name of names) {
  const M = []
  for (let k = 0; k < 5; k++) for (const text of texts) M.push(r.say(text, { folds: 'breath', person: F[name].sound ? { ...F[name].person, rhythm: name } : F[name].person }).ms)
  if (round) console.log(name, Object.fromEntries(Object.keys(M[0]).map((k) => [k, middle(M.map((m) => m[k]))])), 'ms, middle of 15')
}
