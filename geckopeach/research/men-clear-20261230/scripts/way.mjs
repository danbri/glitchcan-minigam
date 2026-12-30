// The parts of the way from the folds to the ear as curves, in the vowels of real texts: pulse, tube, filters.
//   node way.mjs <forms.json> <form> <texts.json> <out.json> [how many texts]
// It uses a copy of geckospeach-core.js that also gives out its inner parts (made beside the engine's file, then deleted).
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { renderer } from '../../../tools/new-voice-render.mjs'
const [forms, form, texts, out, many = 10] = process.argv.slice(2)
const person = JSON.parse(readFileSync(forms))[form]
const copy = new URL(`../../../way-${process.pid}.js`, import.meta.url)
writeFileSync(copy, readFileSync(new URL('../../../geckospeach-core.js', import.meta.url), 'utf8') + '\nexport { tubeStep, foldPulse, Tube, valueAt }\n')
const core = await import(copy)
unlinkSync(copy)
const fs = 48000, N = 4096
const r = await renderer('new')
const V = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW L N M NG W'.split(' '))
const power = (x, n = N) => { // spectrum of a short answer, 0 to 12 kHz in steps of fs / N
  const p = []
  for (let k = 0; k < n / 4; k++) { let [a, b] = [0, 0]; const w = (2 * Math.PI * k) / n; for (let i = 0; i < x.length; i++) { a += x[i] * Math.cos(w * i); b += x[i] * Math.sin(w * i) } p.push(a * a + b * b) }
  return p
}
const impulse = (run, n = 1024) => Array.from({ length: n }, (_, i) => run(i ? 0 : 1))
const rows = []
let fixed = null
for (const [id, text] of Object.entries(JSON.parse(readFileSync(texts))).slice(0, +many)) {
  const score = r.speaker.score(text, 1, 1, 'breath', person)
  const tracks = r.tracksOf(score)
  while (score.more());
  const empty = tracks.empty(score.steps)
  for (const name of Object.keys(empty.tracks)) empty.tracks[name] = new Float32Array(score.steps)
  let piece
  while ((piece = tracks.next(20))) {
    tracks.names.forEach((name, j) => empty.tracks[name].set(piece.rows.subarray(j * piece.count, (j + 1) * piece.count), piece.from))
    empty.pulses.slack.set(piece.slack, piece.firstPulse); empty.pulses.level.set(piece.level, piece.firstPulse); empty.pulses.weights.set(piece.weights, 5 * piece.firstPulse)
  }
  empty.pulses.times = Float64Array.from(tracks.closings)
  const voice = new core.Voice(fs, { ...empty, person })
  if (!fixed) {
    const f = (c) => c.map((d) => d)
    const chain = (list) => { const L = list.map((q) => { const g = new q.constructor(q.b0 === undefined ? q.taps : [q.b0, q.b1, q.b2, q.a1, q.a2]); return g }); return power(impulse((x) => L.reduce((v, g) => g.run(v), x))) }
    fixed = { microphone: chain([voice.microphone]), source: chain(voice.source), colour: chain(voice.colour), breath: chain([voice.breathColour]), hiss: chain([voice.hissColour]) }
  }
  for (const s of score.segments) {
    if (!V.has(s.p) || s.t1 - s.t0 < 0.05) continue
    const t = (s.t0 + s.t1) / 2
    const tube = new core.Tube(empty.slices, fs, person)
    const nose = core.valueAt(empty.tracks.velum, t)
    const areas = voice.mouth.areasAt(t)
    for (let k = 0; k < 2; k++) { tube.setShape(areas, nose < 1e-4 ? 0 : nose, core.valueAt(empty.tracks.lat, t)); tube.glide(1) }
    const h = impulse((x) => core.tubeStep(tube, x, 0, 0) + core.tubeStep(tube, x, 0, 0), 2400)
    // the pulse: 40 ms round t, with a window
    const v2 = new core.Voice(fs, { ...empty, person })
    const n = Math.min(1920, Math.floor((s.t1 - s.t0) * fs)), from = Math.floor(t * fs - n / 2)
    v2.folds.period = 0
    let p = []
    for (let i = from - 480; i < from + n; i++) { const y = core.foldPulse(v2.folds, i / fs); const z = v2.softer ? v2.softer.run(y) : y; if (i >= from) p.push(z) }
    p = p.map((y, i) => y * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)))
    rows.push({ id, p: s.p, tube: power(h).map((x) => +x.toPrecision(4)), pulse: power(p).map((x) => +x.toPrecision(4)), nose: +nose.toFixed(3) })
  }
}
writeFileSync(out, JSON.stringify({ step: fs / N, fixed, rows }))
console.log(rows.length, 'sounds')
