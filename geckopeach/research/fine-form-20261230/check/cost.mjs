// Work for 1 s of sound, the forms in turn, the least of all runs: audio thread, networks in the page; time to the first piece.
//   node cost.mjs <folder of people-live-8> <persons.json> <texts.json> <runs>
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { renderer } from '../../../tools/new-voice-render.mjs'
const [page, persons, texts, runs] = process.argv.slice(2)
const { PEOPLE } = await import(pathToFileURL(`${page}/engine/new-voice.js`))
const r = await renderer('new')
const file = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const text = (f) => readFileSync(f, 'utf8')
const [d, p] = [page + '/engine/data/', new URL('../../../data', import.meta.url).pathname]
r.speaker.addRhythm('away', text(d + 'new-voice-away.json'), file(d + 'new-voice-away.bin'))
r.speaker.addReadings(text(d + 'new-voice-readers.json'), file(d + 'new-voice-readers.bin'))
r.speaker.addPulses(text(p + '/new-voice-pulses.json'), file(p + '/new-voice-pulses.bin'))
const F = Object.entries(JSON.parse(text(persons))).filter(([n]) => /now|physics|learned/.test(n))
const T = Object.values(JSON.parse(text(texts))).slice(0, 3)
const least = F.map(() => T.map(() => ({ audio: Infinity, network: Infinity, first: Infinity })))
for (let k = 0; k < +runs; k++)
  for (const [t, words] of T.entries())
    for (const [i, [, { of, ...more }]] of F.entries()) {
      const { ms } = r.say(words, { folds: 'breath', person: { ...PEOPLE[of], ...more } })
      const now = { audio: (1000 * ms.audio) / ms.sound, network: (1000 * ms.network) / ms.sound, first: ms.first }
      for (const key in now) least[i][t][key] = Math.min(least[i][t][key], now[key])
    }
const mean = (i, key) => least[i].reduce((a, b) => a + b[key], 0) / T.length
for (const [i, [n]] of F.entries()) { const b = 3 * Math.floor(i / 3); console.log(n, ...['audio', 'network', 'first'].map((k) => `${k} ${mean(i, k).toFixed(0)} ms (x ${(mean(i, k) / mean(b, k)).toFixed(2)})`)) }
