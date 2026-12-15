// Geckopeach formant synthesis by rule: per-phone formant targets and
// rule-based transitions (after Holmes, Mattingly and Shearme 1964, and
// Klatt 1980 / Allen, Hunnicutt and Klatt 1987), on the Klatt cascade and
// parallel branch of formant.js. A diagnostic backend: it takes the planner's
// segment timings and F0 but not its articulators, so a comparison with the
// articulatory 'formant' backend shows how much of the intelligibility gap
// comes from the articulatory model. Method, results and what they imply: the
// geckopeach skill, "Backends" (synthesis by rule), and
// docs/geckopeach-20261215.md, "Synthesis by rule".
//
// Values are published values, not copied from any synthesiser's data files:
// vowels are the Hillenbrand et al. (1995) group means (data/
// hillenbrand1995-means.json); diphthong end points, consonant targets and
// bandwidths are rounded from Klatt (1980) Table III and the MITalk parameter
// tables (Allen, Hunnicutt and Klatt 1987, ch. 10); loci and their k factors
// (boundary = locus + k (vowel - locus)) follow Holmes, Mattingly and Shearme
// (1964), with velar loci split by vowel frontness (Delattre, Liberman and
// Cooper 1955; Ohman 1966).
import { FormantCore, FORMANT_KNOBS } from './formant.js'
import { VOWELS, CONS } from './phonemes.js'

const SCHWA = [500, 1500, 2500]

// Diphthongs: start and end targets (man), and when the glide runs (fraction of the vowel).
const DIPH = {
  AY: [[660, 1200, 2550], [400, 1880, 2500], 0.35, 0.9],
  AW: [[640, 1230, 2550], [420, 940, 2350], 0.35, 0.9],
  OY: [[550, 960, 2400], [360, 1820, 2450], 0.35, 0.9],
}

// Consonants. T: own steady target (sonorants), L: locus, k: boundary factor,
// tv: transition length into the vowel (ms, per formant), tc: inside the consonant,
// B: bandwidths. Man; other voices scale with 15.8 cm / tract length.
const LAB = { L: [200, 800, 2000], k: [0.25, 0.6, 0.6] }
const ALV = { L: [200, 1750, 2700], k: [0.25, 0.45, 0.5] }
const PAL = { L: [220, 1850, 2400], k: [0.3, 0.4, 0.4] }
const STOP = { tv: [25, 45, 45], tc: [10, 10, 10] }
const NAS = { tv: [30, 45, 45], tc: [15, 15, 15] }
const FRIC = { tv: [30, 50, 50], tc: [20, 20, 20] }
const SON = { tv: [60, 80, 80], tc: [40, 40, 40], k: [0.5, 0.5, 0.5] }
export const RULE_CONS = {
  P: { ...LAB, ...STOP }, B: { ...LAB, ...STOP }, M: { ...LAB, ...NAS },
  T: { ...ALV, ...STOP }, D: { ...ALV, ...STOP }, N: { ...ALV, ...NAS },
  DX: { ...ALV, tv: [20, 30, 30], tc: [8, 8, 8] },
  K: { velar: true, ...STOP }, G: { velar: true, ...STOP }, NG: { velar: true, ...NAS },
  F: { L: [220, 1000, 2100], k: [0.3, 0.5, 0.6], ...FRIC }, V: { L: [220, 1000, 2100], k: [0.3, 0.5, 0.6], ...FRIC },
  TH: { L: [220, 1400, 2600], k: [0.3, 0.5, 0.5], ...FRIC }, DH: { L: [220, 1400, 2600], k: [0.3, 0.5, 0.5], ...FRIC },
  S: { L: [220, 1700, 2600], k: [0.3, 0.45, 0.5], ...FRIC }, Z: { L: [220, 1700, 2600], k: [0.3, 0.45, 0.5], ...FRIC },
  SH: { ...PAL, ...FRIC }, ZH: { ...PAL, ...FRIC }, CH: { ...PAL, ...FRIC }, JH: { ...PAL, ...FRIC },
  L: { T: [310, 1050, 2880], B: [50, 100, 280], ...SON },
  R: { T: [310, 1060, 1380], B: [70, 100, 120], ...SON },
  W: { T: [290, 610, 2150], B: [50, 80, 60], ...SON },
  Y: { T: [260, 2070, 3020], B: [40, 250, 500], ...SON },
  HH: { transparent: true },
}
// Velar loci: front vowels (F2 > 1700 Hz) and back vowels.
const VELAR_FRONT = { L: [200, 2300, 2950], k: [0.25, 0.2, 0.3] }
const VELAR_BACK = { L: [200, 1600, 2100], k: [0.25, 0.45, 0.3] }

// Frication level per phone and stop release levels, relative to the
// articulatory backend's parallel-branch drive (calibrated by
// tools/rule-variants.mjs --calibrate on the man voice, so both backends put
// the same noise energy into the same phones).
export const RULE_KNOBS = {
  // 90th-percentile parallel-branch drive of the 'formant' backend per phone, over 20 sentences, / fricScale.
  af: { S: 1, Z: 0.15, SH: 0.5, ZH: 0.15, F: 0.9, V: 0.05, TH: 0.5, DH: 0.15, CH: 2, JH: 0.3 },
  fricScale: 0.008, // parallel-branch frication drive for af = 1
  rel: { labial: 1.4, alveolar: 3.5, velar: 1.75 }, // release frication of voiceless stops (x fricScale; voiced: x 0.25)
  burst: 0.025, // burst drive at a stop release (the formant backend's mean)
  release: 0.025, // s of frication after a voiceless stop release (voiced: 0.6 of it)
  vot: 0.06, // s of aspiration after an aspirated voiceless stop
  votShort: 0.015,
  asp: 0.33, // glottal aspiration level of /h/ and of the VOT (the formant backend's 90th percentile)
  voiceBarAV: 0.7, // voicing during a voiced closure
  voicedFricAV: 0.6,
  voicedFricOpen: 0.25,
  sonOpen: { L: 0.75, R: 0.9, W: 0.8, Y: 0.9 },
  reduce: 0.35, // unstressed vowels move this far towards schwa (function words 0.5)
  nasalise: 0.04, // s of velum opening in a vowel before a nasal
  frameMs: 2,
}

const PLACE = {
  P: 'labial', B: 'labial', F: 'labiodental', V: 'labiodental', TH: 'dental', DH: 'dental',
  T: 'alveolar', D: 'alveolar', S: 'alveolar', Z: 'alveolar', SH: 'postalveolar', ZH: 'postalveolar',
  CH: 'postalveolar', JH: 'postalveolar', K: 'velar', G: 'velar',
}

const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * u))

// Segments for the rule track: the planner's (or another timing's) phones with
// stress, word and phrase facts. phrases: g2p textToPhrases output; times:
// [{p, t0, t1}] in the same order (score.segments).
export function ruleSegments(phrases, times) {
  const out = []
  let i = 0
  for (let pi = 0; pi < phrases.length; pi++) {
    const ws = phrases[pi].words
    for (let wi = 0; wi < ws.length; wi++)
      for (let k = 0; k < ws[wi].phones.length; k++) {
        const ph = ws[wi].phones[k]
        const t = times[i++]
        out.push({ p: ph.p, stress: ph.stress, func: ws[wi].func, first: k === 0, wordId: `${pi}.${wi}`, phrase: pi, t0: t.t0, t1: t.t1 })
      }
  }
  for (let j = 0; j < out.length; j++) {
    out[j].prev = out[j - 1] && out[j - 1].phrase === out[j].phrase ? out[j - 1] : null
    out[j].next = out[j + 1] && out[j + 1].phrase === out[j].phrase ? out[j + 1] : null
  }
  return out
}

// Formant target function of a segment: T(u), u in [0,1] across the segment.
function vowelTarget(s, table, scale) {
  const red = s.stress === 0 ? (s.func ? 0.5 : RULE_KNOBS.reduce) : s.func ? 0.2 : 0
  const mix = (a) => a.map((x, i) => x + (SCHWA[i] * scale - x) * red)
  const hv = (v) => (table[v] ? table[v].slice(0, 3) : SCHWA.map((x) => x * scale))
  let a
  let b
  let g0 = 0
  let g1 = 1
  if (DIPH[s.p]) {
    ;[a, b, g0, g1] = DIPH[s.p]
    a = a.map((x) => x * scale)
    b = b.map((x) => x * scale)
  } else if (s.p === 'EY' || s.p === 'OW') {
    a = hv(s.p)
    const end = hv(s.p === 'EY' ? 'IY' : 'UW')
    b = a.map((x, i) => (x + end[i]) / 2)
    g0 = 0.5
  } else if (s.p === 'AX') a = SCHWA.map((x) => x * scale)
  else a = hv(s.p)
  a = mix(a)
  if (!b) return () => a
  b = mix(b)
  return (u) => {
    const w = smooth((u - g0) / Math.max(0.05, g1 - g0))
    return a.map((x, i) => x + (b[i] - x) * w)
  }
}

// Build the rule track: per frame F1-F3, B1-B3 and the source and gating
// parameters, from segments. voice: VOICES entry; table: Hillenbrand means of the voice's group.
export function ruleTrack(segs, voice, table, duration) {
  const RK = RULE_KNOBS
  const scale = 15.8 / voice.tractCm
  const dt = RK.frameMs / 1000
  const N = Math.ceil(duration / dt) + 2
  const tr = { dt, N, F: [new Float32Array(N), new Float32Array(N), new Float32Array(N)], B: [new Float32Array(N), new Float32Array(N), new Float32Array(N)] }
  for (const k of ['AV', 'AH', 'AF', 'open', 'velum']) tr[k] = new Float32Array(N)
  tr.place = new Array(N).fill('alveolar')
  tr.bursts = [] // [t, place]
  // Steady targets per segment.
  for (const s of segs) {
    s.isV = VOWELS.has(s.p)
    s.c = RULE_CONS[s.p] || null
    if (s.isV) s.T = vowelTarget(s, table, scale)
  }
  const nearV = (s, dir) => {
    for (let n = dir > 0 ? s.next : s.prev; n; n = dir > 0 ? n.next : n.prev) if (n.isV) return n
    return null
  }
  for (const s of segs) {
    if (s.isV) continue
    const c = s.c || {}
    if (c.T) s.T = () => c.T.map((x) => x * scale)
    else {
      // Obstruents and nasals: the locus (velars: by the neighbouring vowel); /h/: the next vowel.
      const v = nearV(s, 1) || nearV(s, -1)
      const vt = v ? v.T(s === v.prev ? 0 : 1) : SCHWA.map((x) => x * scale)
      if (c.transparent) s.T = () => vt
      else {
        const loc = c.velar ? (vt[1] > 1700 * scale ? VELAR_FRONT : VELAR_BACK) : c
        s.loc = loc
        s.T = () => loc.L.map((x) => x * scale)
      }
    }
  }
  // Boundaries: value and transition lengths on each side.
  for (const s of segs) {
    const n = s.next
    if (!n) continue
    const a = s.T(1)
    const b = n.T(0)
    let B
    let tl
    let tr2
    const cv = (cons, vow, consLeft) => {
      const c = cons.c || {}
      const loc = cons.loc || { L: cons.T(0).map((x) => x), k: c.k || [0.5, 0.5, 0.5] }
      const vt = consLeft ? vow.T(0) : vow.T(1)
      const L = c.T ? cons.T(0) : loc.L.map((x) => x * scale)
      const k = c.T ? c.k || [0.5, 0.5, 0.5] : loc.k
      B = L.map((x, i) => x + k[i] * (vt[i] - x))
      const tv = (c.tv || [40, 50, 50]).map((x) => x / 1000)
      const tc = (c.tc || [15, 15, 15]).map((x) => x / 1000)
      if (consLeft) (tl = tc), (tr2 = tv)
      else (tl = tv), (tr2 = tc)
    }
    if (s.isV && n.isV) {
      B = a.map((x, i) => (x + b[i]) / 2)
      tl = tr2 = [0.05, 0.05, 0.05]
    } else if (n.c && n.c.transparent) {
      B = s.T(1)
      tl = [0.01, 0.01, 0.01]
      tr2 = [0.005, 0.005, 0.005]
    } else if (s.c && s.c.transparent) {
      B = n.T(0)
      tl = [0.005, 0.005, 0.005]
      tr2 = [0.01, 0.01, 0.01]
    } else if (s.isV) cv(n, s, false)
    else if (n.isV) cv(s, n, true)
    else {
      B = a.map((x, i) => (x + b[i]) / 2)
      tl = tr2 = [0.02, 0.02, 0.02]
    }
    s.BR = B
    s.dR = tl
    n.BL = B
    n.dL = tr2
  }
  // Formant tracks.
  const fill = (s) => {
    const d = s.t1 - s.t0
    const i0 = Math.max(0, Math.floor(s.t0 / dt))
    const i1 = Math.min(N - 1, Math.ceil(s.t1 / dt))
    for (let i = i0; i <= i1; i++) {
      const t = i * dt
      const u = Math.min(1, Math.max(0, (t - s.t0) / d))
      const T = s.T(u)
      for (let f = 0; f < 3; f++) {
        let dl = s.BL ? s.dL[f] : 0
        let dr = s.BR ? s.dR[f] : 0
        if (dl + dr > d) {
          const r = d / (dl + dr)
          dl *= r
          dr *= r
        }
        let y = T[f]
        if (dl > 0) y += (s.BL[f] - T[f]) * smooth(1 - (t - s.t0) / dl)
        if (dr > 0) y += (s.BR[f] - T[f]) * smooth(1 - (s.t1 - t) / dr)
        tr.F[f][i] = y
      }
      const c = s.c || {}
      const bw = c.B ? c.B : [FORMANT_KNOBS.b1, FORMANT_KNOBS.b2, FORMANT_KNOBS.b3]
      for (let f = 0; f < 3; f++) tr.B[f][i] = bw[f] * (f === 0 && c.transparent ? 3 : 1)
    }
  }
  for (const s of segs) fill(s)
  // Hold the edges of each phrase through the pauses.
  let lastI = -1
  for (const s of segs) {
    const i0 = Math.max(0, Math.floor(s.t0 / dt))
    if (lastI >= 0 && i0 > lastI + 1) for (let i = lastI + 1; i < i0; i++) for (let f = 0; f < 3; f++) (tr.F[f][i] = tr.F[f][lastI]), (tr.B[f][i] = tr.B[f][lastI])
    if (lastI < 0) for (let i = 0; i < i0; i++) for (let f = 0; f < 3; f++) (tr.F[f][i] = tr.F[f][i0]), (tr.B[f][i] = tr.B[f][i0])
    lastI = Math.min(N - 1, Math.ceil(s.t1 / dt))
  }
  for (let i = lastI + 1; i < N; i++) for (let f = 0; f < 3; f++) (tr.F[f][i] = tr.F[f][lastI]), (tr.B[f][i] = tr.B[f][lastI])
  // Sources and gating.
  const set = (k, t0, t1, v) => {
    for (let i = Math.max(0, Math.floor(t0 / dt)); i < Math.min(N, Math.ceil(t1 / dt)); i++) tr[k][i] = v
  }
  const setPlace = (t0, t1, p) => {
    for (let i = Math.max(0, Math.floor(t0 / dt)); i < Math.min(N, Math.ceil(t1 / dt)); i++) tr.place[i] = p
  }
  for (const s of segs) {
    const { t0, t1 } = s
    const cons = CONS[s.p]
    if (s.isV) {
      set('AV', t0, t1, 1)
      set('open', t0, t1, 1)
      set('AH', t0, t1, voice.aspiration)
      continue
    }
    if (!cons) continue
    const next = s.next
    if (cons.manner === 'stop' || cons.manner === 'affr') {
      const place = PLACE[s.p] || 'alveolar'
      const rel = cons.manner === 'affr' ? t0 + (t1 - t0) * 0.55 : t1
      if (cons.flap) {
        set('AV', t0, t1, 1)
        set('open', t0, t1, 0.35)
        continue
      }
      set('AV', t0, rel, cons.voiced ? RK.voiceBarAV : 0)
      set('open', t0, rel, 0)
      tr.bursts.push([rel, place])
      setPlace(rel, t1 + 0.03, place)
      if (cons.manner === 'affr') {
        set('AF', rel, t1, RK.af[s.p] * RK.fricScale)
        set('AV', rel, t1, cons.voiced ? RK.voicedFricAV : 0)
        set('open', rel, t1, cons.voiced ? RK.voicedFricOpen : 0)
      } else {
        // Release frication, then aspiration (voiceless) before the vowel.
        const ra = (RK.rel[place] || 1) * RK.fricScale * (cons.voiced ? 0.25 : 1)
        set('AF', rel, rel + RK.release * (cons.voiced ? 0.6 : 1), ra)
        if (!cons.voiced && next && next.isV) {
          const aspirated = (s.first || next.stress === 1) && !(s.prev && s.prev.p === 'S')
          const vot = aspirated ? RK.vot : RK.votShort
          // The aspiration runs into the vowel: no voicing for the VOT.
          set('AV', t1, t1 + vot, 0)
          set('AH', t1, t1 + vot, RK.asp)
        }
      }
      continue
    }
    if (cons.manner === 'fric') {
      const place = PLACE[s.p]
      setPlace(t0, t1, place)
      set('AF', t0, t1, RK.af[s.p] * RK.fricScale)
      set('AV', t0, t1, cons.voiced ? RK.voicedFricAV : 0)
      set('open', t0, t1, cons.voiced ? RK.voicedFricOpen : 0)
      continue
    }
    if (cons.manner === 'nasal') {
      set('AV', t0, t1, 1)
      set('open', t0, t1, 0)
      set('velum', t0, t1, 1)
      if (s.prev && s.prev.isV) set('velum', t0 - RK.nasalise, t0, 0.6)
      if (next && next.isV) set('velum', t1, t1 + 0.02, 0.6)
      continue
    }
    if (cons.manner === 'approx') {
      set('AV', t0, t1, 1)
      set('open', t0, t1, RK.sonOpen[s.p] ?? 0.8)
      set('AH', t0, t1, voice.aspiration)
      continue
    }
    if (cons.manner === 'aspirate') {
      const between = s.prev && s.prev.isV && next && next.isV
      set('AV', t0, t1, between ? 0.3 : 0)
      set('AH', t0, t1, RK.asp)
      set('open', t0, t1, 1)
    }
  }
  return tr
}

// The formant backend with F1-F3 (and B1-B3) from a rule track. mode:
// 'formants' - only the formant frequencies and bandwidths come from the
//   track; sources, gating, nasality and noise stay on the planner's
//   articulators and the air model (as the 'formant' backend);
// 'full' - formants AND sources (voicing, aspiration, frication, bursts,
//   cascade opening, velum) from the track; the score supplies only F0 and Rd.
export class RuleCore extends FormantCore {
  constructor(fs, n, seed, track, mode = 'full') {
    super(fs, n, seed)
    this.track = track
    this.mode = mode
    this.t = 0
    this.bi = 0
    this.sm = { AV: 0, AH: 0, AF: 0, open: 0, velum: 0 }
    this.formantLog = null // [t, F1, F2, F3] per control block when set to an array
  }
  setControl(c) {
    const pb = this.par.burst
    super.setControl(c)
    const tr = this.track
    const dt = this.blockLen / this.fs
    const i = Math.min(tr.N - 1, Math.max(0, Math.round(this.t / tr.dt)))
    const fs = this.fs
    const F = [tr.F[0][i], tr.F[1][i], tr.F[2][i]]
    const k = 1 - Math.exp(-dt / 0.004)
    for (let f = 0; f < 3; f++) this.Fs[f] += (F[f] - this.Fs[f]) * k
    if (this.mode === 'full') {
      const ks = 1 - Math.exp(-dt / 0.003)
      for (const key in this.sm) this.sm[key] += (tr[key][i] - this.sm[key]) * ks
      const g = this.glottis.target
      g.voicing = this.sm.AV
      g.aspiration = this.sm.AH
      this.par.place = tr.place[i]
      this.par.fric = this.sm.AF
      this.par.burst = pb
      while (this.bi < tr.bursts.length && tr.bursts[this.bi][0] <= this.t) {
        this.par.burst = RULE_KNOBS.burst
        this.par.burstPlace = tr.bursts[this.bi][1]
        this.bi++
      }
      const v = Math.min(1, this.sm.velum)
      this.velum = v
      this.nasZero.set((270 + 180 * v) * this.scale, 100, fs)
      this.open = Math.sqrt(Math.max(0, this.sm.open))
      this.murmurMix = v * (1 - this.open)
    }
    const [F1, F2, F3] = this.Fs
    const F4 = Math.max(this.f456[0], F3 + 300)
    const F5 = Math.max(this.f456[1], F4 + 400)
    const F6 = Math.max(this.f456[2], F5 + 500)
    const FK = FORMANT_KNOBS
    const closeness = this.mode === 'full' ? 1 - this.open : Math.max(0, 1 - this.air.m / 0.3)
    this.cas[0].set(F1, tr.B[0][i] + 80 * closeness, fs)
    this.cas[1].set(F2, tr.B[1][i], fs)
    this.cas[2].set(F3, tr.B[2][i], fs)
    this.cas[3].set(F4, FK.b4, fs)
    this.cas[4].set(F5, FK.b5, fs)
    this.cas[5].set(F6, FK.b6, fs)
    if (this.formantLog) this.formantLog.push([this.t, F1, F2, F3])
    this.t += dt
  }
}


// The articulatory formant backend with F1-F3 multiplied by a constant: tests
// whether a uniform formant-scale error of the area model (F1-F3 about 9% low
// in h-V-d words, 2026-12-15) explains the gap to the rule formants.
export class ScaledFormantCore extends FormantCore {
  constructor(fs, n, seed, factor = 1.1) {
    super(fs, n, seed)
    this.factor = factor
  }
  setControl(c) {
    super.setControl(c)
    if (this.parallelOnly) return
    const fs = this.fs
    const FK = FORMANT_KNOBS
    const [F1, F2, F3] = this.Fs.map((f) => f * this.factor)
    const F4 = Math.max(this.f456[0], F3 + 300)
    const F5 = Math.max(this.f456[1], F4 + 400)
    const F6 = Math.max(this.f456[2], F5 + 500)
    this.cas[0].set(F1, FK.b1 + 80 * Math.max(0, 1 - this.air.m / 0.3), fs)
    this.cas[1].set(F2, FK.b2, fs)
    this.cas[2].set(F3, FK.b3, fs)
    this.cas[3].set(F4, FK.b4, fs)
    this.cas[4].set(F5, FK.b5, fs)
    this.cas[5].set(F6, FK.b6, fs)
  }
}
