// What makes the sound over 5 kHz? The parts of one voice, alone: the same text with all noise off but one source (the random numbers do not change, so the parts add up to the voice).
//   node parts.mjs <forms.json> <form> <folder with new-voice-away.*> <texts.json> <out folder> [how many texts, 12]   -> <out>/<part>/<id>.wav and .json
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav } from '../../../tools/new-voice-render.mjs'
const [forms, form, data, texts, out, many = 12] = process.argv.slice(2)
const person = JSON.parse(readFileSync(forms))[form]
const T = Object.entries(JSON.parse(readFileSync(texts))).slice(0, +many)
const r = await renderer('new')
r.speaker.addRhythm('away', readFileSync(`${data}/new-voice-away.json`, 'utf8'), readFileSync(`${data}/new-voice-away.bin`).buffer.slice(0))
const NOISE = ['asp', 'hf', 'n0', 'n1', 'n2', 'n3', 'n4', 'fr', 'fout', 'high0', 'high1']
const PARTS = { all: NOISE, pulses: [], aspiration: ['asp', 'hf'], lowbreath: ['n0', 'n1', 'n2'], topbreath: ['n3', 'n4'], tubehiss: ['fr'], outsidehiss: ['fout'], high: ['high0', 'high1'] }
const proto = Object.getPrototypeOf(r.tracksOf(r.speaker.score('Hello.', 1, 1, 'breath', person)))
const { next, empty } = proto
let on = null
proto.next = function (count) {
  const piece = next.call(this, count)
  if (piece) for (const n of NOISE) if (!on.includes(n) && this.names.includes(n)) piece.rows.fill(n.startsWith('high') ? -14 : -40, this.names.indexOf(n) * piece.count, (this.names.indexOf(n) + 1) * piece.count)
  return piece
}
proto.empty = function () { const e = empty.call(this); return on === NOISE ? e : { ...e, roomLevel: -40 } }
for (const [name, list] of Object.entries(PARTS)) {
  on = list
  mkdirSync(`${out}/${name}`, { recursive: true })
  for (const [id, text] of T) {
    const { sound, score } = r.say(text, { folds: 'breath', person })
    writeFileSync(`${out}/${name}/${id}.wav`, wav(sound, 48000))
    writeFileSync(`${out}/${name}/${id}.json`, JSON.stringify(score.segments.map(({ p, t0, t1 }) => ({ p, t0, t1 }))))
  }
}
