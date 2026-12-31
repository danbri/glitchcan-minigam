// The whole chain from text through the real audio thread, with and without the correction (data/new-voice-correction.*).
// As text.mjs of the first correction, for any correction.
//   node text2.mjs <folder of a page with engine/data> <texts.json> <out folder> <now|correct|name of a correction> <noises 1,2,3,4> [person as JSON]     -> <out>/<noise>/<id>.wav (16 kHz); prints the cost
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, tag, wav } from '../../../tools/new-voice-render.mjs'
const [page, input, folder, what, noises, who = '{"reading":"man","lastValve":true}'] = process.argv.slice(2)
const { Voice } = await import('../../../geckospeach-core.js' + tag)
const data = (f) => readFileSync(`${page}/engine/data/${f}`).slice().buffer
const mine = (f) => readFileSync(new URL('../../../data/' + f, import.meta.url))
const r = await renderer('new', 48000)
const { speaker } = r
speaker.addReadings(new TextDecoder().decode(data('new-voice-readers.json')), data('new-voice-readers.bin'))
const which = what === 'correct' || what
const file = 'new-voice-correction' + (which === true ? '' : '-' + what)
if (what !== 'now') speaker.addCorrection(mine(file + '.json').toString(), mine(file + '.bin').slice().buffer, which)
const person = { ...JSON.parse(who), ...(what !== 'now' ? { correct: which } : {}) }
let noise = 0
const { nextShape } = Voice.prototype
Voice.prototype.nextShape = function () { if (this.sample === 0 && !this.moved) { this.moved = true; for (let j = noise * 1e5; j--; ) this.random() } return nextShape.call(this) }
const H = 90
const taps = Float64Array.from({ length: 2 * H + 1 }, (_, i) => { const t = i - H; return (0.5 + 0.5 * Math.cos((Math.PI * t) / (H + 1))) * (t ? Math.sin((2 * Math.PI * 7700 * t) / 48000) / (Math.PI * t) : (2 * 7700) / 48000) })
const third = (x) => Float32Array.from({ length: Math.floor(x.length / 3) }, (_, i) => { let s = 0; for (let j = -H; j <= H; j++) s += taps[j + H] * (x[3 * i + j] || 0); return s })
const T = { audio: 0, network: 0, sound: 0 }
for (const [id, text] of Object.entries(JSON.parse(readFileSync(input)))) for (noise of noises.split(',').map(Number)) {
  const { sound, ms } = r.say(text, { folds: 'none', person })
  for (const k in T) T[k] += ms[k]
  if (sound.some((v) => !Number.isFinite(v))) throw new Error('not finite')
  const y = third(sound); const z = new Float32Array(y.length); z.set(y.subarray(82))
  mkdirSync(`${folder}/${noise}`, { recursive: true })
  writeFileSync(`${folder}/${noise}/${id}.wav`, wav(z, 16000))
}
console.log(what, (T.sound / 1000).toFixed(1), 's of sound; audio thread', (T.audio / T.sound).toFixed(3), 'networks', (T.network / T.sound).toFixed(3), 'of real time')
