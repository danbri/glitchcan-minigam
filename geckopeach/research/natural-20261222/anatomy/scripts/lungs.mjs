// Prototype B: a chest for a paragraph. Lung volume and pressure through breath groups, and an audible inhalation through the present tract. Research code.
//   node lungs.mjs <out dir> '<json: {"folds":true,"breath":true}>' [seed]     reads the text of TEXT; writes <tag>.wav and <tag>.body.json (100 Hz)
// The body state is one record at 100 Hz (lung volume, pressure in the lungs, air flow, glottis, jaw); the voice reads it, and a face can read the same record.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { textToPhrases } from '../../../../src/g2p.js'
import { plan } from '../../../../src/planner.js'
import { VOICES, vowelsFor } from '../../../../src/voices.js'
import { Engine } from '../../../../src/engine.js'
import { withFolds, withInhale, FOLDS } from './folds.mjs'
import { save, VT } from './render.mjs'
export const CHEST = {
  frc: 2.4, cl: 0.1, // l at rest; l/cmH2O (the numbers of lucidleangoose/tonguegym air.rs)
  flow: 0.16, // l/s that speech uses, mean
  spare: 0.25, // l over the rest volume at the end of a group
  inA: 0.2, inB: 0.075, // s: time of an inhalation = inA + inB * volume / 0.5 l, fitted to readers (breath.py)
  before: 0.1, after: 0.08, // s of silence before and after the inhalation
  fallP: 1.9, // cmH2O: fall of the lung pressure over one group
  f0P: 3.5, // Hz per cmH2O: passive effect of the lung pressure on pitch
  gapIn: 0.45, // cm: half gap of the folds at the peak of the inhalation
  jaw: { lipAp: 1.6 }, velum: 0.35,
  gain: 0.00017, // level of the inhalation noise, fitted to 39 readers (breath.py)
}
// groups: durations of speech, s. Returns the time line {t0,t1: speech; b0,b1: inhalation before it; vol: litres taken}
export function schedule(durs, q = CHEST) {
  let t = 0; return durs.map((d, i) => { const vol = d * q.flow, b = q.inA + q.inB * (vol / 0.5); if (i) t += q.before; const b0 = t, b1 = t + b; t = b1 + q.after; const t0 = t; t += d; return { b0, b1, t0, t1: t, vol } })
}
// Body state at time t.
export function body(G, t, q = CHEST) {
  let V = q.spare, ps = 0, U = 0, inh = 0, i = -1
  for (let k = 0; k < G.length; k++) {
    const g = G[k]; if (t < g.b0) break; i = k
    if (t < g.b1) { const u = (t - g.b0) / (g.b1 - g.b0), e = Math.sin(Math.PI * u); inh = e; U = (-(g.vol * Math.PI) / 2 / (g.b1 - g.b0)) * e; V = q.spare + (g.vol * (1 - Math.cos(Math.PI * u))) / 2 }
    else if (t < g.t1) { const u = Math.max(0, (t - g.t0) / (g.t1 - g.t0)); U = t > g.t0 ? q.flow : 0; V = q.spare + g.vol * (1 - u); ps = FOLDS.p0 + q.fallP * (0.5 - u); inh = 0 } else { V = q.spare; U = 0 }
  }
  const relax = V / q.cl // cmH2O that the elastic chest gives without muscles
  return { t, V: q.frc + V, ps, U, inhale: inh, muscle: ps - relax, group: i }
}
export function paragraph(sentences, o = {}, seed = 1, voice = 'man', fs = 48000) {
  const q = { ...CHEST, ...o.chest }, v = VOICES[voice], sc = sentences.map((s) => plan(textToPhrases(s), v, vowelsFor(VT, v), {})), e = new Engine(fs, v, seed)
  if (o.folds) withFolds(e, o.foldOpts || {}); else if (o.breath) withInhale(e)
  const ev = [], segs = [], speech = []; let G = null, total
  // speech span of a sentence score: first to last sounding segment
  const span = sc.map((s) => { const p = s.segments.filter((x) => x.p !== 'sil' && x.p !== '_' && x.p !== 'SIL' && x.p !== 'pau'); return [p[0].t0, p[p.length - 1].t1] })
  if (o.breath) G = schedule(span.map((s) => s[1] - s[0]), q)
  let t = 0
  sc.forEach((s, i) => {
    const off = G ? G[i].t0 - span[i][0] : t
    speech.push([span[i][0] + off, span[i][1] + off]); for (const x of s.events) ev.push({ ...x, t: x.t + off, i }); for (const x of s.segments) segs.push({ p: x.p, t0: x.t0 + off, t1: x.t1 + off }); t = off + s.duration + (G ? 0 : (o.gap ?? 0.35)) - 0.05
    if (G) { const g = G[i]; ev.push({ t: g.b0 - 0.05, i, a: { q0: 0, q1: 0, q2: 0, q3: 0, tipDeg: 0, bodyDeg: 0, lipAp: q.jaw.lipAp, lipLen: 0, velum: q.velum }, s: { jaw: 0.5, voicing: 0, aspiration: 0, abduct: 0, fricGain: 0 } }) }
  })
  total = t
  // a sentence's own opening events must not close the mouth during the inhalation: they start at its end
  if (G) for (const x of ev) { const g = G[x.i]; if (!(x.s && x.s.jaw === 0.5) && x.t < g.b1 - 0.06) x.t = g.b1 - 0.06 }
  ev.sort((a, b) => a.t - b.t); e.play({ events: ev, segments: segs, duration: total })
  const log = []
  if (G) {
    const set = e.core.setControl.bind(e.core); let last = -1
    e.core.setControl = (c) => {
      const B = body(G, e.time, q); if (e.time - last >= 0.01) { log.push({ ...B, jaw: Math.max(0, B.inhale) }); last = e.time }
      if (B.ps > 0) { const r = B.ps / FOLDS.p0; c.lung *= r; c.f0 += q.f0P * (B.ps - FOLDS.p0) }
      set(c); if (e.folds) e.folds.air = B.inhale > 0 ? { U: B.U, gap: q.gapIn * B.inhale ** 0.5, gain: q.gain } : null
    }
  }
  const out = new Float32Array(Math.ceil((total + 0.15) * fs)); e.render(out); return { out, segs, G, log, e, speech }
}
export const TEXT = ['The old harbour was quiet when we arrived, and the last ferry had already gone.', 'A man in a long coat was mending a net beside the wall.', 'He looked up, smiled, and asked us if we had come very far.']
// node lungs.mjs <out dir> '<options>' [seed] [tag] [file with a list of paragraphs, each a list of sentences]
if (process.argv[1]?.endsWith('lungs.mjs')) {
  const [dir, o = '{}', seed = 1, tag = 'par', file] = process.argv.slice(2), P = file ? JSON.parse(readFileSync(file, 'utf8')) : [TEXT]; mkdirSync(dir, { recursive: true }); const f3 = (g) => Object.fromEntries(Object.entries(g).map(([k, x]) => [k, +x.toFixed(4)]))
  P.forEach((text, i) => {
    const r = paragraph(text, JSON.parse(o), +seed + i), n = `${dir}/${tag}${file ? i : ''}`; save(n + '.wav', r.out); writeFileSync(n + '.body.json', JSON.stringify({ speech: r.speech, inhale: r.G?.slice(1).map((g) => [g.b0, g.b1]) || [], body: r.log.map(f3) }))
    console.log(n, 's', (r.out.length / 48000).toFixed(1))
  })
}
