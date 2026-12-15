// Geckopeach planner: phrases of phones -> a timed gestural score.
//
// A score is a list of events { t, pri, a, s, f0, label }:
//   a  - articulator targets (articulators.js ART names)
//   s  - source targets (voicing, aspiration, fricGain, fricFreq, fricBw, burstGain, Rd, lung, vibrato)
//   f0 - pitch target in Hz
// Events with equal t apply in pri order. The engine moves every articulator
// towards its latest target with its own dynamics, so overlap between
// neighbouring gestures is not scheduled here; it follows from the timing.
import { VOWELS, DIPHTHONGS, DUR, CONS, spectrum, constriction } from './phonemes.js'
import { NEUTRAL } from './articulators.js'

const LEAD_BODY = 0.07 // s: the tongue body heads for a vowel this early
const LEAD_LIPS = 0.04
const LEAD_VELUM = 0.07
const PAUSE = { ',': 0.2, '.': 0.38, '!': 0.38, '?': 0.38 }

// Vowel shape targets from the trained table, with reduction towards neutral.
export function vowelTargets(table, v, reduce = 0) {
  if (v === 'AX') return vowelTargets(table, 'AH', Math.max(0.5, reduce))
  const row = table[v] || table.AH
  const p = row.p
  const k = 1 - reduce
  return {
    q0: p[0] * k,
    q1: p[1] * k,
    q2: p[2] * k,
    q3: p[3] * k,
    lipAp: p[4] * k + NEUTRAL.lipAp * reduce,
    lipLen: p[5] * k + NEUTRAL.lipLen * reduce,
  }
}

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]))
const Q = ['q0', 'q1', 'q2', 'q3']
const LIPS = ['lipAp', 'lipLen']

// Flatten phrases into timed segments.
function segmentsOf(phrases, rate) {
  const segs = []
  for (let pi = 0; pi < phrases.length; pi++) {
    const ph = phrases[pi]
    const all = []
    ph.words.forEach((w, wi) => w.phones.forEach((p, k) => all.push({ ...p, word: w, wi, first: k === 0 })))
    // Last vowel of the phrase: its syllable lengthens.
    let lastV = -1
    all.forEach((s, i) => VOWELS.has(s.p) && (lastV = i))
    all.forEach((s, i) => {
      const isV = VOWELS.has(s.p)
      let d = (DUR[s.p] || 80) / 1000
      if (isV) {
        if (s.stress === 0) d *= s.p === 'AH' || s.p === 'IH' ? 0.55 : 0.65
        else if (s.stress === 2) d *= 0.85
        if (s.word.func) d *= 0.72
        if (i === lastV) d *= 1.45
      } else {
        const prevC = i > 0 && !VOWELS.has(all[i - 1].p)
        const nextC = i + 1 < all.length && !VOWELS.has(all[i + 1].p)
        if (prevC || nextC) d *= 0.82
        if (i > lastV && lastV >= 0) d *= 1.3
      }
      segs.push({ ...s, isV, dur: d / rate, phrase: pi, end: i === all.length - 1 ? ph.end : null })
    })
  }
  for (let i = 0; i < segs.length; i++) {
    segs[i].prev = segs[i - 1]
    segs[i].next = segs[i + 1]
  }
  return segs
}

export function plan(phrases, voice, table, opts = {}) {
  const rate = opts.rate || 1
  const base = voice.f0 * (opts.pitch || 1)
  const fs = voice.fricScale || 1
  const asp = voice.aspiration
  const ev = []
  const add = (t, pri, o) => ev.push({ t: Math.max(0, t), pri, ...o })
  const segs = segmentsOf(phrases, rate)
  let t = 0.06
  add(0, 0, { a: { ...NEUTRAL, lipAp: 0.5 }, s: { lung: 0, voicing: 0, aspiration: 0, fricGain: 0, Rd: voice.Rd }, f0: base })
  add(0.01, 0, { s: { lung: 1 } })
  // Timing pass.
  for (const s of segs) {
    s.t0 = t
    t += s.dur
    s.t1 = t
    if (s.end) t += PAUSE[s.end] || 0.3
  }
  // The lip setting each segment releases to: the next vowel's.
  const nextVowel = (s) => {
    for (let n = s.next; n; n = n.next) if (n.isV) return n
    return null
  }
  const lipsFor = (v) => (v ? pick(vowelTargets(table, DIPHTHONGS[v.p]?.[0] || v.p, v.stress === 0 ? 0.35 : 0), LIPS) : { lipAp: 0.6, lipLen: 0.06 })

  for (const s of segs) {
    const { t0, t1 } = s
    add(t0, 5, { label: s.p })
    if (s.isV) {
      const red = s.stress === 0 ? (s.word.func ? 0.45 : 0.3) : 0
      const [a, b, g] = DIPHTHONGS[s.p] || [s.p, null, 0]
      const tgt = vowelTargets(table, a, red)
      // The body leads; after /h/ the tract takes the vowel during the /h/.
      let lead = LEAD_BODY
      if (s.prev && s.prev.p === 'HH') lead = s.prev.dur
      else if (s.prev && !s.prev.isV && CONS[s.prev.p]?.manner === 'approx') lead = Math.min(lead, s.prev.dur * 0.4)
      add(t0 - lead, 1, { a: pick(tgt, Q) })
      // Lips: not before a labial consonant releases them.
      const labialBefore = s.prev && !s.prev.isV && ['labial', 'labiodental'].includes(CONS[s.prev.p]?.place)
      add(labialBefore ? t0 : t0 - LEAD_LIPS, 1, { a: pick(tgt, LIPS) })
      if (b) {
        const end = vowelTargets(table, b, Math.max(red, 0.2))
        add(t0 + g * s.dur, 1, { a: end })
      }
      add(t0, 1, { s: { voicing: 1, aspiration: asp, fricGain: 0 } })
      continue
    }
    const c = CONS[s.p]
    if (!c) continue
    const nv = nextVowel(s)
    const relLips = lipsFor(nv)
    const off = (g) => {
      const o = {}
      for (const [k, v] of Object.entries(g.off)) o[k] = v === null ? relLips[k] : v
      return o
    }
    const spec = spectrum(c.place, fs)
    const voicedNext = s.next && (s.next.isV || (CONS[s.next.p] && CONS[s.next.p].voiced))
    if (c.manner === 'stop' || c.manner === 'affr') {
      const g = constriction(c, c.flap ? 1.15 : 1.45)
      add(t0, 2, { a: { ...g.on, velum: 0 } })
      add(t0, 2, {
        s: {
          voicing: c.voiced ? 1 : 0,
          aspiration: 0,
          fricGain: 0,
          ...spec,
          burstGain: c.flap ? 0 : c.place === 'labial' ? 0.6 : 1,
        },
      })
      let rel = t1
      if (c.manner === 'affr') {
        rel = t0 + s.dur * 0.55
        const f = constriction(c, 0.88)
        add(rel, 2, { a: { ...f.on, lipAp: 0.9, lipLen: 0.1 } })
        add(rel, 2, { s: { fricGain: 0.9, voicing: c.voiced ? 0.7 : 0, aspiration: c.voiced ? 0 : 0.15 } })
      }
      add(t1, 2, { a: off(g) })
      if (c.manner === 'affr') add(t1, 2, { s: { fricGain: 0 } })
      if (!c.voiced && s.next && s.next.isV) {
        const aspirated = (s.first || s.next.stress === 1) && !(s.prev && s.prev.p === 'S')
        const vot = aspirated ? 0.06 : 0.018
        add(t1, 3, { s: { voicing: 0, aspiration: aspirated ? 0.55 : 0.2 } })
        add(t1 + vot, 3, { s: { voicing: 1, aspiration: asp } })
      }
      continue
    }
    if (c.manner === 'fric') {
      const isTip = !['labiodental', 'labial', 'velar', 'palatal', 'glottal'].includes(c.place)
      const g = constriction(c, isTip ? 0.9 : 0.85)
      const extra = c.place === 'postalveolar' ? { lipAp: 0.9, lipLen: 0.1 } : {}
      add(t0 - 0.012, 2, { a: { ...g.on, ...extra, velum: 0 } })
      add(t0, 2, { s: { voicing: c.voiced ? 0.75 : 0, aspiration: c.voiced ? 0 : 0.18, fricGain: c.gain, ...spec } })
      const offT = off(g)
      if (c.place === 'postalveolar') Object.assign(offT, relLips)
      add(t1, 2, { a: offT })
      add(t1, 2, { s: { fricGain: 0, voicing: voicedNext ? 1 : 0 } })
      continue
    }
    if (c.manner === 'nasal') {
      const g = constriction(c, 1.45)
      add(t0, 2, { a: g.on })
      add(t0 - LEAD_VELUM, 2, { a: { velum: 1.0 } })
      add(t0, 2, { s: { voicing: 1, aspiration: asp, fricGain: 0 } })
      add(t1, 2, { a: off(g) })
      if (!(s.next && CONS[s.next.p]?.manner === 'nasal')) add(t1 + 0.03, 2, { a: { velum: 0 } })
      continue
    }
    if (c.manner === 'approx') {
      add(t0, 2, { s: { voicing: 1, aspiration: asp, fricGain: 0 } })
      if (c.lateral) {
        add(t0 - 0.01, 2, { a: { tipPlace: 0.87, tipDeg: 0.8, ...pick(vowelTargets(table, 'AO', 0.3), Q) } })
        add(t1, 2, { a: { tipDeg: 0 } })
      } else if (c.rhotic) {
        add(t0 - 0.03, 2, { a: { ...vowelTargets(table, 'ER'), tipDeg: 0, lipAp: 0.85, lipLen: 0.11 } })
        add(t1, 2, { a: relLips })
      } else {
        const tgt = vowelTargets(table, c.glide)
        const extra = c.place === 'labial' ? { lipAp: 0.35, lipLen: 0.13, bodyPlace: 0.63, bodyDeg: 0.35 } : { bodyPlace: 0.73, bodyDeg: 0.4 }
        add(t0 - 0.02, 2, { a: { ...tgt, ...extra } })
        add(t1, 2, { a: { ...relLips, bodyDeg: 0 } })
      }
      continue
    }
    if (c.manner === 'aspirate') {
      add(t0, 2, { s: { voicing: 0, aspiration: 0.4, fricGain: 0 } })
    }
  }
  // Phrase ends: silence, relax.
  for (const s of segs) {
    if (!s.end) continue
    add(s.t1, 4, { s: { voicing: 0, aspiration: 0, fricGain: 0 } })
    add(s.t1 + 0.04, 4, { a: { ...NEUTRAL, lipAp: 0.6, tipDeg: 0, bodyDeg: 0, velum: 0 } })
  }
  // Pitch: declination per phrase, accents on stressed syllables of content
  // words, a boundary tone at the end.
  for (let p = 0; p < phrases.length; p++) {
    const ps = segs.filter((s) => s.phrase === p)
    if (!ps.length) continue
    const T0 = ps[0].t0
    const T1 = ps[ps.length - 1].t1
    const decl = (x) => base * (1.12 - 0.2 * ((x - T0) / Math.max(0.3, T1 - T0)))
    add(T0 - 0.05, 0, { f0: decl(T0) })
    const vs = ps.filter((s) => s.isV)
    vs.forEach((v, i) => {
      const accented = v.stress === 1 && !v.word.func
      if (accented) {
        const amp = (voice.accent || 0.2) * (i === 0 ? 1.15 : 1)
        add(v.t0, 0, { f0: decl(v.t0) })
        add(v.t0 + 0.35 * v.dur, 0, { f0: decl(v.t0) * (1 + amp) })
        add(v.t1 + 0.04, 0, { f0: decl(v.t1) })
      } else add(v.t0 + 0.5 * v.dur, 0, { f0: decl(v.t0) * (v.stress === 0 ? 0.97 : 1) })
    })
    const end = phrases[p].end
    const last = vs[vs.length - 1]
    if (last) {
      if (end === '?') add(last.t1, 0, { f0: base * 1.45 })
      else if (end === ',') add(last.t1, 0, { f0: base * 1.04 })
      else add(last.t1, 0, { f0: base * 0.8 })
    }
  }
  const total = t + 0.1
  add(total - 0.06, 6, { s: { lung: 0, voicing: 0 } })
  ev.sort((x, y) => x.t - y.t || x.pri - y.pri)
  return { events: ev, duration: total, segments: segs.map((s) => ({ p: s.p, t0: s.t0, t1: s.t1, word: s.word.text })) }
}

// Singing: notes [{ lyric, midi, beats }] at bpm. Onset consonants come
// before the beat, the vowel holds the note, coda consonants close it.
export function planSong(notes, voice, table, g2pWord, opts = {}) {
  const bpm = opts.bpm || 90
  const beat = 60 / bpm
  const phrases = []
  const timing = []
  for (const n of notes) {
    if (!n.lyric) {
      timing.push({ rest: true, dur: n.beats * beat })
      continue
    }
    const { phones } = g2pWord(n.lyric)
    phrases.push({ words: [{ text: n.lyric, phones, func: false }], end: null })
    timing.push({ dur: n.beats * beat, midi: n.midi, phones })
  }
  // Build segments directly: vowels stretch to fill the note.
  const ev = []
  const add = (t, pri, o) => ev.push({ t: Math.max(0, t), pri, ...o })
  add(0, 0, { a: { ...NEUTRAL, lipAp: 0.5 }, s: { lung: 0, voicing: 0, aspiration: 0, fricGain: 0, Rd: Math.max(0.6, voice.Rd - 0.25) } })
  add(0.01, 0, { s: { lung: 1.15, vibratoHz: 5.6, vibratoDepth: 0 } })
  let t = 0.35
  const flat = []
  for (const n of timing) {
    if (n.rest) {
      flat.push({ rest: true, t0: t, t1: t + n.dur })
      t += n.dur
      continue
    }
    const vi = n.phones.findIndex((p) => VOWELS.has(p.p))
    const onset = vi < 0 ? n.phones : n.phones.slice(0, vi)
    const coda = vi < 0 ? [] : n.phones.slice(vi + 1)
    let ct = t
    for (let k = onset.length - 1; k >= 0; k--) ct -= (DUR[onset[k].p] || 70) / 1000
    for (const p of onset) {
      const d = (DUR[p.p] || 70) / 1000
      flat.push({ ...p, t0: ct, t1: ct + d })
      ct += d
    }
    const codaDur = coda.reduce((a, p) => a + (DUR[p.p] || 70) / 1000, 0)
    if (vi >= 0) flat.push({ ...n.phones[vi], stress: 1, t0: t, t1: t + n.dur - codaDur, midi: n.midi })
    let tt = t + n.dur - codaDur
    for (const p of coda) {
      const d = (DUR[p.p] || 70) / 1000
      flat.push({ ...p, t0: tt, t1: tt + d })
      tt += d
    }
    t += n.dur
  }
  // Reuse the speech planner per segment by building a one-phrase plan for
  // the consonant gestures, then override pitch and voicing for singing.
  const words = [{ text: 'song', func: false, phones: flat.filter((s) => !s.rest) }]
  const sp = plan([{ words, end: '.' }], voice, table, { rate: 1 })
  // Retime: map the speech plan's segment times onto the sung times.
  const segTimes = sp.segments
  const sung = flat.filter((s) => !s.rest)
  const mapT = (x) => {
    for (let i = 0; i < segTimes.length; i++) {
      const a = segTimes[i]
      if (x <= a.t1 || i === segTimes.length - 1) {
        const b = sung[i]
        const u = (x - a.t0) / Math.max(1e-6, a.t1 - a.t0)
        return b.t0 + u * (b.t1 - b.t0)
      }
    }
    return x
  }
  for (const e of sp.events) {
    if (e.f0 !== undefined && !e.a && !e.s) continue // pitch comes from the notes
    if (e.s && 'lung' in e.s) continue
    const o = { ...e, t: mapT(e.t) }
    delete o.f0
    add(o.t, o.pri, o)
  }
  for (const s of flat) {
    if (s.rest) {
      add(s.t0, 4, { s: { voicing: 0, aspiration: 0 } })
      continue
    }
    if (s.midi === undefined) continue
    const hz = 440 * 2 ** ((s.midi - 69) / 12)
    add(s.t0 - 0.03, 0, { f0: hz })
    add(s.t0, 0, { s: { vibratoDepth: 0 } })
    if (s.t1 - s.t0 > 0.35) add(s.t0 + 0.25, 0, { s: { vibratoDepth: 0.35 } })
  }
  add(t + 0.1, 6, { s: { lung: 0, voicing: 0 } })
  ev.sort((x, y) => x.t - y.t || x.pri - y.pri)
  return { events: ev, duration: t + 0.25, segments: sung.map((s) => ({ p: s.p, t0: s.t0, t1: s.t1 })) }
}
