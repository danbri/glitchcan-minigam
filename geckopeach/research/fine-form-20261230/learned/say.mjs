// Persons of a page say texts through the audio thread, with the engine of this branch.
//   node say.mjs <folder of people-live-8> <persons.json { name: { of: 'man8', ... } }> <texts.json { id: text }> <out folder> [names, a,b]        PULSES=<folder with new-voice-pulses.*>
// -> <out>/<name>/<id>.wav (48 kHz) and <id>.json (times of the sounds, closings). Prints the work of the audio thread and the largest sample.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { renderer, wav } from '../../../tools/new-voice-render.mjs'
const [page, persons, texts, out, only = ''] = process.argv.slice(2)
const { PEOPLE } = await import(pathToFileURL(`${page}/engine/new-voice.js`))
export const personOf = ({ of, ...more }) => ({ ...PEOPLE[of], ...more })
const r = await renderer('new')
const file = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const text = (f) => readFileSync(f, 'utf8')
const d = page + '/engine/data/'
r.speaker.addRhythm('away', text(d + 'new-voice-away.json'), file(d + 'new-voice-away.bin'))
r.speaker.addReadings(text(d + 'new-voice-readers.json'), file(d + 'new-voice-readers.bin'))
const p = process.env.PULSES || new URL('../../../data', import.meta.url).pathname
r.speaker.addPulses(text(p + '/new-voice-pulses.json'), file(p + '/new-voice-pulses.bin'))
const F = JSON.parse(text(persons))
const T = JSON.parse(text(texts))
for (const name of only ? only.split(',') : Object.keys(F)) {
  mkdirSync(`${out}/${name}`, { recursive: true })
  let [work, network, long, peak] = [0, 0, 0, 0]
  for (const [id, words] of Object.entries(T)) {
    if (existsSync(`${out}/${name}/${id}.json`)) continue
    const { sound, score, tracks, ms } = r.say(words, { folds: 'breath', person: personOf(F[name]) })
    for (const v of sound) if (!Number.isFinite(v)) throw new Error(`not finite: ${name} ${id}`)
      else if (Math.abs(v) > peak) peak = Math.abs(v)
    work += ms.audio
    network += ms.network
    long += ms.sound
    writeFileSync(`${out}/${name}/${id}.wav`, wav(sound, 48000))
    writeFileSync(`${out}/${name}/${id}.json`, JSON.stringify({ phones: score.segments.map(({ p, t0, t1 }) => ({ p, t0: +t0.toFixed(4), t1: +t1.toFixed(4) })), closings: (tracks.closings).map((t) => +t.toFixed(5)) }))
  }
  if (long) console.log(name, 'for 1 s of sound: audio thread', ((1000 * work) / long).toFixed(0), 'ms, networks', ((1000 * network) / long).toFixed(0), 'ms; largest sample', peak.toFixed(2))
}
