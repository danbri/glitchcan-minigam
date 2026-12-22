// Render worker for the CTC loss work (docs/geckopeach-loss-20261221.md). One JSON job per stdin line, one JSON answer.
//   {cmd: 'list'}                                  -> {knobs: {name: {value, range}}} for the man voice (effective values)
//   {cmd: 'plan', knobs, text, voice, seed}        -> {fp}   fingerprint of everything the render depends on (cheap)
//   {cmd: 'score', knobs, text, voice}             -> {fp, rfp, events, segments, wordPhones} (wordmap.mjs)
//   {cmd: 'render', knobs, text, voice, seed, out} -> {fp, n} writes Float32 mono 48 kHz, peak 0.7
// Knob names: '<TABLE>.<key>' for every *_KNOBS table of tools/knobs.mjs, plus ACOUSTIC.<key>, OMEGA.<art>, PLACE.<place>,
// DUR.<phone> (ms), VOWEL_MS.<vowel>.<0|1|2> (ms; 0 stressed, 1 unstressed, 2 function word), VOICE.<field> (a field of the
// voice: f0, Rd, jitter ...), SRC.<key> (the voice's own `source` override of SOURCE_KNOBS), SHAPE.<vowel>.<0..5> (offset
// added to that weight in p, p20 and p80 of the voice's vowel table).
// A knob that the voice's plan object holds is set IN THE PLAN: the plan overrides the global table, so a change of the
// global value alone does nothing for this voice (tools/knobs.mjs has that trap).
import { createInterface } from 'node:readline'
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { listKnobs, tables } from '../../../tools/knobs.mjs'
import { vowelTable } from '../../../tools/render.mjs'
import { textToPhrases } from '../../../src/g2p.js'
import { plan, VOWEL_MS } from '../../../src/planner.js'
import { renderScore } from '../../../src/engine.js'
import { VOICES, vowelsFor } from '../../../src/voices.js'
import { ACOUSTIC } from '../../../src/tract-core.js'
import { OMEGA, PLACE } from '../../../src/articulators.js'
import { DUR } from '../../../src/phonemes.js'

const lk = listKnobs()
const RENDER_K = 'aspBw aspGain aspHz aspLp burstGain burstLp fillTau floor fricGain glottisSpan lipJet nasalGain noiseTop openGlottisR outsideGain pkQ srcFront srcFrontMax teethArea velumBurst wallGain wallHz wallPoles'.split(' ')
const RENDER_V = ['vowelSpeed', 'f0Smooth', 'rdScale', 'returnPhase']

function setKnob(name, val, voice, undo) {
  const p = name.split('.')
  const put = (o, k, v) => {
    const had = k in o
    const old = o[k]
    undo.push(() => (had ? (o[k] = old) : delete o[k]))
    o[k] = v
  }
  const V = VOICES[voice]
  if (p[0] === 'VOICE') return put(V, p[1], val)
  if (p[0] === 'SRC') {
    if (!V.source) put(V, 'source', {})
    return put(V.source, p[1], val)
  }
  if (p[0] === 'ACOUSTIC' && p[1] in ACOUSTIC) return put(ACOUSTIC, p[1], val)
  if (p[0] === 'OMEGA' && p[1] in OMEGA) return put(OMEGA, p[1], val)
  if (p[0] === 'PLACE' && p[1] in PLACE) return put(PLACE, p[1], val)
  if (p[0] === 'DUR' && p[1] in DUR) return put(DUR, p[1], val)
  if (p[0] === 'VOWEL_MS' && p[1] in VOWEL_MS) return put(VOWEL_MS[p[1]], +p[2], val)
  if (p[0] === 'SHAPE') {
    const row = vowelsFor(vowelTable, V)[p[1]]
    for (const key of ['p', 'p20', 'p80']) if (row[key]) put(row, key, row[key].map((x, i) => (i === +p[2] ? x + val : x)))
    return
  }
  if (!tables[p[0]] || !(p[1] in tables[p[0]])) throw new Error('unknown knob ' + name)
  const ov = V.plan && V.plan[p[0]]
  put(ov && p[1] in ov ? ov : tables[p[0]], p[1], val)
}
function list(voice) {
  const o = {}
  const V = VOICES[voice]
  for (const [name, d] of Object.entries(lk.defaults)) {
    const [t, k] = name.split('.')
    const ov = V.plan && V.plan[t]
    o[name] = { value: ov && k in ov ? ov[k] : d, range: lk.ranges[name.replace('_KNOBS.', '_KNOB.')] || lk.ranges[name] || null, plan: !!(ov && k in ov) }
  }
  for (const [t, T] of [['ACOUSTIC', ACOUSTIC], ['OMEGA', OMEGA], ['PLACE', PLACE], ['DUR', DUR]]) for (const k in T) o[t + '.' + k] = { value: T[k], range: null }
  for (const k in VOWEL_MS) VOWEL_MS[k].forEach((x, i) => (o[`VOWEL_MS.${k}.${i}`] = { value: x, range: null }))
  for (const k in V) if (typeof V[k] === 'number') o['VOICE.' + k] = { value: V[k], range: null }
  return o
}
const sha = (s) => createHash('sha1').update(s).digest('hex').slice(0, 20)
const num = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'object' || v === null))
const rl = createInterface({ input: process.stdin })
for await (const line of rl) {
  if (!line.trim()) continue
  const undo = []
  let ans
  try {
    const j = JSON.parse(line)
    const vn = j.voice || 'man'
    if (j.cmd === 'list') ans = { knobs: list(vn) }
    else {
      for (const [k, v] of Object.entries(j.knobs || {})) setKnob(k, v, vn, undo)
      const V = VOICES[vn]
      const seed = j.seed ?? 7
      const ph = textToPhrases(j.text, {})
      const score = plan(ph, V, vowelsFor(vowelTable, V), {})
      const rend = [RENDER_K.map((k) => tables.CONS_KNOBS[k]), RENDER_V.map((k) => tables.VOICE_KNOBS[k]),
        tables.SOURCE_KNOBS, V.source || null, tables.ART_KNOBS, tables.LATERAL_KNOBS, ACOUSTIC, OMEGA, num(V)]
      const fp = sha(JSON.stringify([seed, score.duration, score.events, ...rend]))
      ans = { fp, dur: score.duration }
      if (j.cmd === 'score') Object.assign(ans, { rfp: sha(JSON.stringify(rend)), events: score.events, segments: score.segments, wordPhones: ph.flatMap((p) => p.words.map((w) => w.phones.length)) })
      if (j.cmd === 'render') {
        const a = renderScore(score, V, 48000, { seed, backend: 'tube' })
        let pk = 1e-9
        let bad = false
        for (const x of a) pk = Math.max(pk, Math.abs(x)), (bad = bad || !Number.isFinite(x))
        for (let i = 0; i < a.length; i++) a[i] *= 0.7 / pk
        let e = 0
        let c = 0
        for (const g of score.segments) if (/^[AEIOU]/.test(g.p)) for (let i = Math.floor(g.t0 * 48000); i < g.t1 * 48000; i++) (e += a[i] ** 2), c++
        ans.crest = 20 * Math.log10(0.7 / Math.sqrt(e / c)) // as tools/check.mjs: peak over vowel RMS, dB
        writeFileSync(j.out, Buffer.from(a.buffer, a.byteOffset, a.byteLength))
        ans.n = a.length
        ans.finite = !bad
      }
    }
  } catch (e) {
    ans = { error: String(e.stack || e) }
  }
  while (undo.length) undo.pop()()
  console.log(JSON.stringify(ans))
}
