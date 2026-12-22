// Measures on the engine itself, without sound: formants F1-F3 from the tract areas (closed form, src/transfer.js, lateral branch included), every 5 ms.
// Library for the test scripts of this folder, and for the fit:
//   setKnobs(voice, { 'TABLE.key': value })  sets knobs of one voice (in its plan where the plan holds the knob, else in its `values`); returns undo()
//   score(text, voice, opts)                 the plan
//   track(score, voice)                      { t, F: [[F1, F2, F3]], A: areas, art: articulator states, segments }
//   at(track, seg, u)                        F1-F3 at the share u of a segment
import { readFileSync } from 'node:fs'
import { vowelTable } from '../../../tools/render.mjs'
import { textToPhrases } from '../../../src/g2p.js'
import { plan } from '../../../src/planner.js'
import { Engine, renderScore } from '../../../src/engine.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
import { formantsCPU, DEFAULTS } from '../../../src/transfer.js'
import { apply } from '../../lessrobotic-20261222/scripts/apply.mjs'
export const FS = 48000
export { VOICES, renderScore }
export const setKnobs = (voice, set) => apply(VOICES[voice], set)
export const score = (text, voice = 'man', opts = {}) => plan(textToPhrases(text), VOICES[voice], vowelsFor(vowelTable, VOICES[voice]), opts)
export function track(sc, voice = 'man', step = 0.005, formants = true) {
  const e = new Engine(FS, VOICES[voice], 7)
  e.play(sc)
  const o = { t: [], F: [], A: [], art: [], lat: [], speed: [], segments: sc.segments }
  let next = 0
  // The engine's own control loop, without the audio loop (Engine.render still sets the values of the voice).
  e.core.render = (out, offset, count, cb) => {
    for (let i = 0; i < count; i += e.core.blockLen) {
      cb()
      if (e.time < next) continue
      next += step
      o.t.push(e.time)
      o.A.push(Float64Array.from(e.areas))
      o.art.push(Float64Array.from(e.art.x))
      o.speed.push(e.art.speed)
      const lat = e.src.lateral > 1e-4 ? e.src.lateral : 0
      o.lat.push(lat)
      if (formants) o.F.push(Math.min(...e.areas.slice(8)) > 1e-4 ? formantsCPU(e.areas, FS, 3, { ...DEFAULTS, geom: e.geom, lat }) : [NaN, NaN, NaN])
    }
  }
  e.render({ length: Math.ceil((sc.duration + 0.05) * FS) })
  return o
}
export function at(tr, s, u) {
  const t = s.t0 + u * (s.t1 - s.t0)
  let i = 0
  while (i + 1 < tr.t.length && tr.t[i + 1] <= t) i++
  return tr.F[i]
}
export const mean = (a) => { const b = a.filter(Number.isFinite); return b.reduce((x, y) => x + y, 0) / b.length }
export const median = (a) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? (b[(b.length - 1) >> 1] + b[b.length >> 1]) / 2 : NaN }
export const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))) }
export const sentences = JSON.parse(readFileSync(new URL('../../swap2-20261222/sentences.json', import.meta.url), 'utf8'))
