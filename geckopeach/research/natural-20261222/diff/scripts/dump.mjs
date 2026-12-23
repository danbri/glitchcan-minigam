// Data from the live JavaScript engine for the differentiable copy (model.py).
//   node dump.mjs <outdir> [<ref.json>]
// <outdir>/js.json: constants of the live man voice; 40 static shapes (areas, velum, lateral port) with the impulse response of the
// time-domain Tract (glottal source and noise source). With ref.json: <outdir>/A/<id>.wav (text to speech, live man) and the
// control state per 10 ms (tracks-A.json), for the self-test of the fit.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../../../../src/g2p.js'
import { plan } from '../../../../src/planner.js'
import { Engine } from '../../../../src/engine.js'
import { VOICES, VOICE_KNOBS, vowelsFor } from '../../../../src/voices.js'
import * as T from '../../../../src/tract-core.js'
import { shapeDiameters, diametersToAreas, ART, NEUTRAL, LARYNX, PLACE, OMEGA } from '../../../../src/articulators.js'
import { CONS_KNOBS as K } from '../../../../src/phonemes.js'
import { withValues } from '../../../../src/voice-values.js'
import { responseAt, formantsCPU } from '../../../../src/transfer.js'
import { planB } from '../../../../tools/ceiling.mjs'
import { writeWav } from '../../../../tools/analysis.mjs'

const [out, refFile] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const here = (p) => new URL(p, import.meta.url)
loadLexicon(readFileSync(here('../../../../data/cmudict.txt'), 'utf8'))
const V = VOICES.man
const TAB = vowelsFor(JSON.parse(readFileSync(here('../../../../data/vowels.json'), 'utf8')), V)
const FS = 48000
const n = T.sectionsFor(V.tractCm, FS)
const tables = { CONS_KNOBS: K, VOICE_KNOBS, SOURCE_KNOBS: T.SOURCE_KNOBS, ACOUSTIC: T.ACOUSTIC, LATERAL_KNOBS: T.LATERAL_KNOBS, OMEGA, PLACE }
withValues(V, tables, () => {
  const tr = new T.Tract(n, FS, {})
  const consts = {
    n, fs: FS, dx: T.sectionLength(FS), ACOUSTIC: { ...T.ACOUSTIC }, LARYNX, PLACE: { ...PLACE }, NEUTRAL, ART, OMEGA: { ...OMEGA },
    wj: [...tr.wj], sideAt: tr.sideAt, ns: tr.ns, latAt: tr.latAt, nl: tr.nl, velumAt: tr.velumAt, nn: tr.nn, NA: [...tr.NA],
    noseReflection: tr.noseReflection, rg: tr.glottalReflection, K: { ...K }, SK: { ...T.SOURCE_KNOBS }, VK: { ...VOICE_KNOBS },
    voice: { ...V, plan: undefined, values: undefined },
  }
  // static shapes
  const shapes = []
  const add = (name, o, velum = 0, lat = 0) => shapes.push({ name, art: { ...NEUTRAL, ...o }, velum, lat })
  for (const p in TAB) {
    const w = TAB[p].p
    if (!Array.isArray(w)) continue
    add(p, { q0: w[0], q1: w[1], q2: w[2], q3: w[3], lipAp: w[4] ?? 1.4, lipLen: w[5] ?? 0.06 })
  }
  const base = shapes.length
  for (let i = 0; i < 6; i++) shapes.push({ ...shapes[i * 2 % base], name: 'nas' + i, velum: [0.1, 0.4, 0.9, 0.2, 0.6, 1.2][i] })
  for (let i = 0; i < 4; i++) shapes.push({ ...shapes[i * 3 % base], name: 'lat' + i, lat: [0.1, 0.3, 0.5, 0.7][i] })
  add('s', { tipDeg: 0.93, tipPlace: PLACE.alveolar }); add('sh', { tipDeg: 0.85, tipPlace: PLACE.postalveolar, lipAp: 1 })
  add('k', { bodyDeg: 0.9, bodyPlace: PLACE.velar }); add('n', { tipDeg: 1.05 }, 0.8); add('m', { lipAp: 0 }, 0.8); add('f', { lipAp: 0.3, lipLen: 0.05 })
  const L = 6144
  for (const s of shapes) {
    const d = shapeDiameters(s.art, n)
    s.areas = [...diametersToAreas(d)]
    const run = (src, noiseAt) => {
      const t = new T.Tract(n, FS, {})
      t.setAreas(s.areas, s.velum, s.lat); t.interpolate(1)
      const y = new Float64Array(L)
      for (let i = 0; i < L; i++) {
        const x = i === 0 ? 1 : 0
        y[i] = 0.5 * (t.step(src ? x : 0, src ? 0 : x, noiseAt) + t.step(src ? x : 0, 0, 0))
      }
      return [...y].map((v) => +v.toPrecision(8))
    }
    s.ir = run(true, 0)
    s.noiseAt = 38
    s.irn = run(false, 38)
    if (!s.velum && !s.lat) s.formants = formantsCPU(s.areas, FS, 5, undefined, { fMin: 80, fMax: 6500, df: 10 })
  }
  writeFileSync(out + '/js.json', JSON.stringify({ consts, shapes, vowels: TAB }))
  console.log('shapes', shapes.length, 'n', n, 'velumAt', tr.velumAt, 'openR', T.SOURCE_KNOBS.openR, 'returnPhase', VOICE_KNOBS.returnPhase)
})
if (refFile) {
  mkdirSync(out + '/A', { recursive: true })
  for (const cond of ['A', 'B']) { // B: the planner with the recorded phone times and f0 (tools/ceiling.mjs)
  mkdirSync(out + '/' + cond, { recursive: true })
  const tracks = {}
  for (const r of JSON.parse(readFileSync(refFile, 'utf8'))) {
    const sc = cond === 'A' ? plan(textToPhrases(r.text), V, TAB) : planB(r)
    const e = new Engine(FS, V, 7)
    e.play(sc)
    const y = new Float32Array(Math.ceil((sc.duration + 0.1) * FS))
    const tk = { x: [], src: [], f0: [], srcT: [], burst: [] }
    for (let i = 0; i < y.length; i += 480) {
      e.render(y, i, Math.min(480, y.length - i))
      tk.x.push([...e.art.x].map((v) => +v.toFixed(5))); tk.f0.push(+e.f0.toFixed(3))
      tk.src.push({ ...e.src }); tk.srcT.push({ fricFreq: e.srcT.fricFreq, pkHz: e.srcT.pkHz, pkDb: e.srcT.pkDb })
    }
    writeWav(out + '/' + cond + '/' + r.id + '.wav', y, FS)
    tracks[r.id] = { ...tk, segments: sc.segments }
  }
  writeFileSync(out + '/tracks-' + cond + '.json', JSON.stringify(tracks))
  }
}
