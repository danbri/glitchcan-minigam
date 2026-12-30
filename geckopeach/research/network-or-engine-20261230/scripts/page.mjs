// The page's engine plays controls that fit.py found: new-voice.js and its audio thread, only the numbers of the mouth network are exchanged. Arms: ../README.md.
//   node page.mjs <in.json of inputs.py> <controls.json of export.py> <out folder> <arm,arm> [ids]
// arm "heard": the page's own network; the file may give it only the stops. The others: the controls of the file. Writes <out>/<arm>/<id>.wav, 48 kHz.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { renderer, wav, tag } from '../../../tools/new-voice-render.mjs'
const [input, controls, folder, arms, only = ''] = process.argv.slice(2)
const { VOWELS } = await import('../../../geckospeach.js' + tag)
const { Voice } = await import('../../../geckospeach-core.js' + tag)
const r = await renderer('new')
const person = process.env.VALVE === 'last' ? { lastValve: true } : {} // the body and the filters that the networks learned, as `heard` of where-lost-20261230/scripts/steps.mjs
const D = JSON.parse(readFileSync(input))
const F = JSON.parse(readFileSync(controls)) // { curves, fir, arms: { arm: { id: { raw, gci, am, br } } } }
const HALF = 0.0125
const LATE = 0.004
const FS = 48000

// Arm b: what rich.py adds to the pulses of the folds.
class Richer {
  constructor(voice, fit) {
    Object.assign(this, { voice, fit, seed: 3, memory: new Float64Array(2 * 257), i: 0 })
    this.index = Array.from(voice.score.pulses.times, (t) => fit.gci.reduce((best, x, k) => (Math.abs(x - t) < Math.abs(fit.gci[best] - t) ? k : best), 0))
  }
  noise() {
    if (process.env.QUIET) return 0
    this.seed ^= this.seed << 13
    this.seed ^= this.seed >>> 17
    this.seed ^= this.seed << 5
    return ((this.seed >>> 0) / 4294967296) * 2 - 1
  }
  run(pulse) {
    const { voice, fit, memory: z, index } = this
    const { times, level } = voice.score.pulses
    const t = voice.sample / FS
    const k = voice.folds.period
    const f = Math.max(0, Math.min(0.9999, (t - times[k]) / (times[k + 1] - times[k])))
    const size = (n) => Math.exp(Math.max(-12, Math.min(3, level[n])))
    const [a, b] = [size(k), size(k + 1)]
    const [am, next] = [fit.am[index[k]], fit.am[index[k + 1]]]
    const p = f * 1024
    const i = Math.floor(p)
    let more = 0
    for (let j = 0; j < 16; j++) more += (am[j] * a * (1 - f) + next[j] * b * f) * (F.curves[j][i] + (p - i) * (F.curves[j][i + 1] - F.curves[j][i]))
    this.i = (this.i || 257) - 1
    z[this.i] = z[this.i + 257] = this.noise()
    const voiced = Math.min(1, 5 * a) * (1 - f) + Math.min(1, 5 * b) * f
    if (voiced < 1e-3) return pulse + more
    const s = Math.min(fit.br.length - 2, Math.floor(t * 100))
    const g = t * 100 - s
    const q = Math.floor(4 * f)
    const e = (x) => Math.exp(Math.max(-9, Math.min(2, x)))
    for (let n = 0; n < 4; n++) {
      const at = (c) => e(fit.br[s][4 * n + c]) * (1 - g) + e(fit.br[s + 1][4 * n + c]) * g
      const loud = at(q) * (1 - 4 * f + q) + at((q + 1) % 4) * (4 * f - q)
      if (loud < 2e-4) continue
      let x = 0
      for (let c = 0; c < 257; c++) x += F.fir[n][c] * z[this.i + c]
      more += voiced * loud * x
    }
    return pulse + more
  }
}
// VALVE=last: the stops shut the mouth after the microphone filter, as in the training (LastValve in geckospeach-core.js)
const { nextShape, valve } = Voice.prototype
let fit = null
Voice.prototype.nextShape = function () {
  if (fit?.am && !this.softer) this.softer = new Richer(this, fit)
  if (process.env.SEED && !this.otherNoise) for (let k = (this.otherNoise = +process.env.SEED * 1e5); k--; ) this.random()
  if (process.env.QUIET) this.random = () => 0 // no noise: to compare the pulses alone with the training copy
  nextShape.call(this)
}
// STOPS=rule: the stops open when the page's rule says. Otherwise when they open in the teacher's sound, as in the training copy.
Voice.prototype.valve = function () {
  if (fit?.stops && process.env.STOPS !== 'rule') this.score.stops = fit.stops
  return valve.call(this)
}
const timer = r.speaker.timerOf(person)
const usual = timer.say
for (const arm of arms.split(',')) {
  mkdirSync(`${folder}/${arm}`, { recursive: true })
  for (const [id, d] of Object.entries(D)) {
    if (only && !only.split(',').includes(id)) continue
    fit = F.arms[arm]?.[id] ?? null
    if (arm !== 'heard' && !fit) continue
    const pitch = d.hz.map((hz, i) => [(i + 0.5) * HALF - LATE, hz]).filter(([, hz]) => hz > 0)
    const hers = d.p.map((p, i) => ({ p, t0: d.t0[i], t1: d.t1[i] }))
    const level = hers.map(({ p, t0, t1 }) => (VOWELS.has(p) ? d.en[Math.min(d.en.length - 1, Math.max(0, Math.round(((t0 + t1) / 2 + LATE) / HALF - 0.5)))] : null))
    const known = level.filter((v) => v !== null)
    const mean = known.reduce((a, b) => a + b, 0) / known.length
    timer.say = function (...all) {
      const own = usual.apply(this, all)
      if (own.phones.length !== hers.length || own.phones.some(({ p }, i) => p !== hers[i].p)) throw new Error(id + ': other sounds')
      const voiced = Array.from({ length: Math.floor(d.dur / HALF) + 2 }, (_, i) => (d.hz[i] > 0 ? 1 : 0))
      const levels = hers.flatMap(({ t0, t1 }, i) => (level[i] === null ? [] : [[(t0 + t1) / 2, ((level[i] - mean) * 0.8686) / 2]]))
      return { ...own, phones: hers.map((q, i) => ({ ...q, strong: own.phones[i].strong })), duration: d.dur, levels, closings: fit?.gci ?? d.gci, voiced }
    }
    const mouth = Object.getPrototypeOf(r.tracksOf(r.speaker.score(d.text, 1, 1, 'none', person)).mouths[0])
    const Picture = r.tracksOf(r.speaker.score(d.text, 1, 1, 'none', person)).mouths[0].picture.constructor
    const { at } = Picture.prototype
    const own = Object.getOwnPropertyDescriptor(mouth, 'smooth')
    Picture.prototype.at = (i) => d.heard[Math.min(i, d.heard.length - 1)]
    if (fit?.raw) mouth.smooth = (i) => fit.raw[Math.max(0, Math.min(i, fit.raw.length - 1))]
    if (process.env.RAW) {
      // the controls of the page's own network, to compare with the training copy
      const m = r.tracksOf(r.speaker.score(d.text, 1, 1, 'none', person)).mouths[0]
      writeFileSync(`${process.env.RAW}/${id}.json`, JSON.stringify(Array.from({ length: m.steps }, (_, i) => Array.from(m.smooth(i), (v) => +v.toFixed(4)))))
    }
    const { sound } = r.say(d.text, { folds: 'none', person })
    Picture.prototype.at = at
    Object.defineProperty(mouth, 'smooth', own)
    if (!sound.every(Number.isFinite)) throw new Error('not finite ' + id)
    writeFileSync(`${folder}/${arm}/${id}.wav`, wav(sound, FS))
  }
  console.log(arm, 'ready')
}
timer.say = usual
