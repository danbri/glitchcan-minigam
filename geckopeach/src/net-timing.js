// Times and pitch of the network voice: src/prosody.js (learned from the man of the recordings) -> the sentences for NetScore
// (net-voice.js). The rules of planner.js give only the planner tracks here, moved to the new phone times.
//   timedSentences(prosody, textToPhrases(text), VOICES.man, table, { seed, rate, pitch, physics }) -> { sentences, total, gci, segments, duration, physics }
// physics in: the switches of physics.js. physics out: undefined, or what NetScore and ControlVoice need: the switches, amp (ln strength of each pulse), breaths, effortLine (dB).
// The times agree with research/natural-20261222/pros/say.py (the Python tool). Record: docs/geckopeach-netvoice-20261223.md, part 2.
import { plan } from './planner.js'
import { wordsOf } from './prosody.js'
import { wordData, plannerTracks } from './net-voice.js'
import { physicsOf, breathLength, INHALE } from './physics.js'

const STEP = 0.01
const r4 = (v) => Math.round(v * 1e4) / 1e4 // the training data has 4 decimals; it decides which of two almost equal closures is the place
const PAUSE = 0.45 // s between the last phone of a sentence and the first phone of the next one

// Piecewise linear: the time of the rules -> the new time, with a knot at each edge of a phone.
function timeMap(from, to) {
  const x = from.flatMap((s) => [s.t0, s.t1])
  const y = to.flatMap((s) => [s.t0, s.t1])
  const n = x.length - 1
  return (t) => {
    if (t <= x[0]) return y[0] + t - x[0]
    if (t >= x[n]) return y[n] + t - x[n]
    let i = 1
    while (x[i] < t) i++
    return x[i] - x[i - 1] < 1e-9 ? y[i] : y[i - 1] + ((t - x[i - 1]) / (x[i] - x[i - 1])) * (y[i] - y[i - 1])
  }
}

// The rules' score of one sentence at the phone times of the timing model, as the training data had it (tools/ceiling.mjs
// planB): without the pitch of the rules and without the speed of the articulators.
export function movedPlan(phrases, phones, voice, table) {
  const sc = plan(phrases, voice, table)
  if (sc.segments.length !== phones.length) throw new Error('phones of the planner and of the timing model differ')
  // The planner makes a flap (DX) of the /d/ in "and a". The network never saw a DX, so its phone stays D.
  const map = timeMap(sc.segments, phones)
  const events = []
  for (const { f0, ...e } of sc.events) if (e.a || e.s || e.label) events.push({ ...e, t: Math.max(0, map(e.t)) })
  events.push({ t: 0, pri: 0, f0: 110 })
  events.sort((a, b) => a.t - b.t || a.pri - b.pri)
  return { events, segments: phones, duration: phones[phones.length - 1].t1 + 0.25 }
}

const said0 = (breaks) => 1 + breaks.slice(0, -1).filter(Boolean).length // phrases in a sentence

export function timedSentences(prosody, phrases, voice, table, { seed = 0, rate = 1, pitch = 1, dips, physics } = {}) {
  const px = physicsOf(physics)
  const amp = []
  const breaths = []
  const effort = { t: [], v: [] }
  const sentences = []
  const segments = []
  const gci = []
  let at = 0 // whole steps
  let end = 0
  for (let a = 0, b = 0; b < phrases.length; b++) {
    if (!/[.?!]/.test(phrases[b].end) && b < phrases.length - 1) continue
    const part = phrases.slice(a, b + 1)
    a = b + 1
    const words = part.flatMap((p) => p.words)
    const r = prosody.one(wordsOf(part), { seed, rate: 1 / rate, shift: 12 * Math.log2(pitch), dips, physics: px })
    const breath = px?.breath ? breathLength(words.reduce((a, w) => a + (w.phones.filter((q) => q.stress != null).length || 1), 0) / said0(r.breaks), 1 / rate) : 0
    // A breath before the sentence: the pause gets longer only if the breath does not fit.
    if (breath) at = Math.max(at, Math.ceil(((segments.length ? segments[segments.length - 1].t1 + 0.6 * INHALE.out : 0) + INHALE.before + breath + INHALE.after - r.phones[0].t0) / STEP))
    // The phrases that the man would make: from pause to pause.
    const said = [{ words: [], end: part[part.length - 1].end }]
    words.forEach((w, i) => {
      said[said.length - 1].words.push(w)
      if (r.breaks[i] && i < words.length - 1) {
        said[said.length - 1].end = ','
        said.push({ words: [], end: part[part.length - 1].end })
      }
    })
    const track = plannerTracks(movedPlan(said, r.phones, voice, table), voice)
    const al = []
    let e = 0
    r.phones.forEach((p, i) => {
      const gap = p.t0 - e > 0.02
      if (gap) al.push(['_', e, p.t0, -1])
      else if (al.length) al[al.length - 1][2] = p.t0
      al.push([p.p, gap || al.length ? p.t0 : 0, p.t1, i])
      e = p.t1
    })
    if (r.dur - e > 0.02) al.push(['_', e, r.dur, -1])
    const o = at * STEP
    if (px) {
      if (!gci.length) gci.push(-0.02), amp.push(0)
      const first = o + r.phones[0].t0 - INHALE.after
      if (breath) breaths.push({ from: first - breath, to: first, kind: 1 })
      for (const b of r.breaths) breaths.push({ ...b, from: b.from + o, to: b.to + o })
      if (breath) breaths.push({ from: o + e - 0.03, to: o + e + INHALE.out, kind: 0 })
      if (r.effort) effort.t.push(...r.effort.t.map((t) => t + o)), effort.v.push(...r.effort.v)
    }
    // Between two sentences the pulses go on (the voice is silent there), so no period is long.
    if (gci.length) for (let t = gci[gci.length - 1] + 0.01; t < o + r.pulses[0] - 0.004; t += 0.01) gci.push(t)
    r.pulses.forEach((g, i) => {
      if (o + g <= (gci[gci.length - 1] ?? -1) + 0.002) return
      gci.push(o + g)
      amp[gci.length - 1] = r.amp ? r.amp[i] : 0
    })
    sentences.push({ at, level: r.level, seed: seed * 1000 + sentences.length + 1, al, words: wordData(said), dur: r.dur, gci: r.pulses, planner: (i) => track(i * STEP).map((v) => v.map(r4)), breaks: r.breaks })
    for (const p of r.phones) segments.push({ ...p, t0: o + p.t0, t1: o + p.t1 })
    end = o + r.dur
    at += Math.round((e + PAUSE - r.phones[0].t0) / STEP)
  }
  if (!px) return { sentences, segments, gci, duration: end, total: Math.ceil(end * 100) + 2 }
  if (px.breath) for (end += INHALE.out; gci[gci.length - 1] < end + 0.02; ) gci.push(gci[gci.length - 1] + 0.01)
  return { sentences, segments, gci, duration: end, total: Math.ceil(end * 100) + 2, physics: { ...px, amp: Float32Array.from(gci, (_, i) => amp[i] || 0), breaths, effortLine: effort } }
}
