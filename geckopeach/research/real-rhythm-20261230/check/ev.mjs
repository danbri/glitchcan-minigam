// The man with less difference between the lengths of strong and weak vowels; the woman slower. node ev.mjs <texts.json> <out folder> <name=person:strong:weak:rate> ...
// eng/ is a copy of the engine in which the length of each sound in new-voice.js (0.08 * slow * exp) goes through globalThis.__len(length, 1 strong vowel, 0 other vowel, -1 consonant).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from './eng/tools/new-voice-render.mjs'
const K = new URL('.', import.meta.url).pathname, F = JSON.parse(readFileSync('/home/user/wt-rhythm2chk/geckopeach/research/real-rhythm-20261230/repair/forms.json')), [texts, out, ...N] = process.argv.slice(2), T = JSON.parse(readFileSync(texts))
const buf = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, D = K + 'data2/'
const r = await renderer('new'); r.speaker.addRhythm('away', readFileSync(D + 'new-voice-away.json', 'utf8'), buf(D + 'new-voice-away.bin')); r.speaker.addReadings(readFileSync(D + 'new-voice-readers.json', 'utf8'), buf(D + 'new-voice-readers.bin'))
for (const n of N) {
  const [name, rest] = n.split('='), [person, a, b, rate] = rest.split(':'); mkdirSync(`${out}/${name}`, { recursive: true }); globalThis.__len = (v, k) => v * (k === 1 ? +a : k === 0 ? +b : 1)
  for (const [id, t] of Object.entries(T)) { const { sound } = r.say(t, { folds: 'breath', person: F[person], rate: +rate }); writeFileSync(`${out}/${name}/${id}.wav`, wav(sound, 48000)) }
  console.log(name)
}
