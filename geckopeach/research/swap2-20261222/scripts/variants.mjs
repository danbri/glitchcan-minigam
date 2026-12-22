// Engine variants at the recorded phone times and f0 (added after the first scores; nothing in src/ changes):
//   node variants.mjs <repo> <dir> <name>[,<name>...] [A]  -> <dir>/B-<name>/<id>.wav; with A: at the engine's own (rule) times and f0, <dir>/A-<name>/
// fast15, fast20: every articulator's natural frequency x1.5, x2 (the leads of the planner follow, they read OMEGA)
// fastq15: only the four vowel shape modes x1.5. fastc15: only the consonant articulators x1.5.
// hyper12, hyper08: the shape-mode targets (q0-q3 of every event) x1.2, x0.8: vowels farther from, nearer to the neutral tract.
// rate12, rate12fast15 (with A): the planner's rate 1.2, without and with the faster articulators.
// relL, relF, relLF: the opening movement of /l r w y/, of the fricatives and affricates, or of both, 20 ms earlier. The planner starts
//   it at the end of the segment (stops and nasals already start early by their break time, GESTURE_KNOBS relLead).
// lead10: every articulator event 10 ms earlier, the source events unchanged.
import { readFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
const [root, dir, names, mode = 'B'] = process.argv.slice(2)
const G = (p) => import(join(resolve(root), 'geckopeach', p))
const { VOICES } = await G('src/voices.js')
const { planA, planB } = await G('tools/ceiling.mjs')
const { renderScore } = await G('src/engine.js')
const { writeWav } = await G('tools/analysis.mjs')
const base = VOICES.man.values
const om = (f, keys) => ({ ...base, ...Object.fromEntries(keys.map((k) => ['OMEGA.' + k, base['OMEGA.' + k] * f])) })
const Q = ['q0', 'q1', 'q2', 'q3'], C = ['lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg', 'velum']
const V = { fast15: om(1.5, [...Q, ...C]), fast20: om(2, [...Q, ...C]), fastq15: om(1.5, Q), fastc15: om(1.5, C), rate12: { ...base, 'RATE_KNOBS.rate': 1.2 }, rate12fast15: { ...om(1.5, [...Q, ...C]), 'RATE_KNOBS.rate': 1.2 } }
const scale = (f) => (sc) => ({ ...sc, events: sc.events.map((e) => (e.a ? { ...e, a: Object.fromEntries(Object.entries(e.a).map(([k, v]) => [k, Q.includes(k) ? v * f : v])) } : e)) })
const lead = (d) => (sc) => ({ ...sc, events: sc.events.flatMap((e) => (e.a ? [{ t: Math.max(0, e.t - d), pri: e.pri, a: e.a }, { ...e, a: undefined }] : [e])).sort((x, y) => x.t - y.t || x.pri - y.pri) })
const { CONS } = await G('src/phonemes.js')
let moved = 0
const early = (d, man) => (sc) => {
  const S = sc.segments.filter((x) => CONS[x.p] && man.includes(CONS[x.p].manner)), ev = []
  for (const e of sc.events) {
    const g = e.a && S.find((x) => e.t > x.t0 + 0.3 * (x.t1 - x.t0) && e.t <= x.t1 + 0.002), open = g && (e.a.tipDeg === 0 || e.a.bodyDeg === 0 || (CONS[g.p].place.startsWith('labi') && e.a.lipAp > 0.5))
    if (!open) { ev.push(e); continue }
    moved++; ev.push({ t: Math.max(g.t0, e.t - d), pri: e.pri, a: e.a }, { ...e, a: undefined })
  }
  return { ...sc, events: ev.sort((x, y) => x.t - y.t || x.pri - y.pri) }
}
const E = { relL: early(0.02, ['approx']), relF: early(0.02, ['fric', 'affr']), relLF: early(0.02, ['approx', 'fric', 'affr']),  hyper12: scale(1.2), hyper08: scale(0.8), lead10: lead(0.01) }
const norm07 = (a) => { let pk = 1e-9; for (const v of a) pk = Math.max(pk, Math.abs(v)); return Float32Array.from(a, (v) => (v * 0.7) / pk) }
const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8')), bad = new Set(JSON.parse(readFileSync(join(dir, 'bad.json'), 'utf8')).map((x) => x[0]))
for (const n of names.split(',')) {
  VOICES.man.values = V[n] || base
  mkdirSync(join(dir, mode + '-' + n), { recursive: true })
  for (const r of refs) if (!bad.has(r.id)) writeWav(join(dir, mode + '-' + n, r.id + '.wav'), norm07(renderScore((E[n] || ((s) => s))(mode === 'A' ? planA({ text: r.phrased }) : planB(r)), VOICES.man, 48000)), 48000)
  console.log(n, moved, 'openings moved'); moved = 0
}
