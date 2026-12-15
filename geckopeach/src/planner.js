// Geckopeach planner: phrases of phones -> a timed gestural score.
//
// A score is a list of events { t, pri, a, s, f0, label }:
//   a  - articulator targets (articulators.js ART names)
//   s  - source targets (voicing, aspiration, abduct, fricGain, fricFreq, teeth, jaw, lips, burstGain, Rd, lung, vibrato)
//   f0 - pitch target in Hz
// Events with equal t apply in pri order. The engine moves every articulator
// towards its latest target with its own dynamics, so overlap between
// neighbouring gestures is not scheduled here; it follows from the timing.
import { VOWELS, DIPHTHONGS, DUR, CONS, CONS_KNOBS as K, spectrum, constriction } from './phonemes.js'
import { NEUTRAL, PLACE, OMEGA } from './articulators.js'
import { VOICE_KNOBS as V } from './voices.js'
import { AIR } from './tract-core.js'

const LEAD_BODY = 0.07 // s: the tongue body heads for a vowel this early
const LEAD_LIPS = 0.04
// Articulator keys the gesture of segment s.next sets (empty if it is a vowel or /h/).
const TIP = ['tipPlace', 'tipDeg']
const BODY = ['bodyPlace', 'bodyDeg']
const LIPK = ['lipAp', 'lipLen']
function nextUses(s) {
  const n = s.next
  const c = n && !n.isV && CONS[n.p]
  if (!c || c.manner === 'aspirate') return []
  if (c.manner === 'approx') return c.lateral ? TIP : c.rhotic ? [...TIP, ...LIPK] : [...LIPK, ...BODY]
  const keys = Object.keys(constriction(c, 1).on)
  if (c.manner === 'affr' || (c.manner === 'fric' && (c.place === 'postalveolar' || c.teeth))) keys.push(...LIPK)
  return keys
}
const VOT_PLACE = { labial: 0.7, alveolar: 1, velar: 1.1 }
// Velar fronting (coarticulation): /k g ng/ next to a front vowel close further forward, so the release excites
// a shorter front cavity. CMU ARCTIC /k/ bursts before /i I e E ae/ peak at 3.0-3.2 kHz (b24 dominant), before back
// vowels at 1.6-2.3 kHz; without it the engine's "cat" burst peaked at 1.9 kHz like its /p/ and was heard as "pet".
const FRONT = new Set(['IY', 'IH', 'EY', 'EH', 'AE', 'Y'])
function fronted(g, c, s) {
  if (c.place !== 'velar' || !g.on.bodyPlace) return g
  const v = s.next && (s.next.isV || s.next.p === 'Y') ? s.next : s.prev && s.prev.isV ? s.prev : null
  if (!v || !FRONT.has(v.p)) return g
  return { ...g, on: { ...g.on, bodyPlace: g.on.bodyPlace + (PLACE.palatal - PLACE.velar) * K.velFront } }
}
// Gesture timing and shape knobs owned by the planner (tools/knobs.mjs finds them). Measured against the rule
// tracks (tools/rule-variants.mjs tracks); record: the geckopeach skill, "Transitions".
export const GESTURE_KNOBS = {
  contact: 1, // a closing gesture after a vowel starts this share of its time-to-contact before the segment
  contactLips: 0.8, // and per articulator, times contact (lips 0.8: at 1 F1 fell 65 Hz 25 ms before a labial, rule 4-28)
  contactTip: 1.3,
  contactBody: 1,
  contactShare: 0.6, // but at most this share of the preceding vowel
  fricReach: 0.8, // a fricative's constriction gesture leads by its time to reach this share of the target degree
  velarBack: 0.67, // body place of /k g ng/ next to a back vowel (velar 0.63 put the closure behind the pinch)
  velarRelax: 0.6, // share of the vowel's mode weights the tongue body gives up in a back-vowel velar (pharynx widens)
  lDeg: 0.85, // /l/: tongue tip degree at the alveolar place (0.8 left F1 at 470 Hz, rule 310)
  lReduce: 0.15, // /l/: the dark-l body shape is the AO shape reduced this much towards neutral (was 0.3: F2 1306, rule 1050)
  rTip: 0.73, // /r/: bunched tongue constriction place and degree, with lip rounding (F3 near 1500 Hz, man)
  rDeg: 0.7,
  rLipAp: 0.6,
  rLipLen: 0.13,
}
export const GESTURE_KNOB_RANGES = {
  contact: [0, 1.5], contactLips: [0.5, 1.5], contactTip: [0.5, 1.5], contactBody: [0.5, 1.5], contactShare: [0.3, 1], fricReach: [0.5, 0.95], velarBack: [0.6, 0.72], velarRelax: [0, 1],
  lDeg: [0.7, 0.95], lReduce: [0, 0.5], rTip: [0.68, 0.8], rDeg: [0, 0.9], rLipAp: [0.4, 1], rLipLen: [0.06, 0.16],
}
const GK = GESTURE_KNOBS
// Time (s) for a critically damped articulator (OMEGA, rad/s) to cover share f of a step: (1 + u) e^-u = 1 - f.
function reachTime(omega, f) {
  let lo = 0
  let hi = 20
  for (let i = 0; i < 40; i++) {
    const u = (lo + hi) / 2
    if ((1 + u) * Math.exp(-u) > 1 - f) lo = u
    else hi = u
  }
  return lo / omega
}
// Time-to-contact of a closing gesture g.on (stops and nasals), from an open vowel tract.
function contactTime(g, lipFrom) {
  const o = g.on
  if ('lipAp' in o && o.lipAp < 0) return GK.contactLips * reachTime(OMEGA.lipAp, Math.min(0.95, lipFrom / (lipFrom - o.lipAp)))
  if ('bodyDeg' in o) return GK.contactBody * reachTime(OMEGA.bodyDeg, Math.min(0.95, 1 / o.bodyDeg))
  if ('tipDeg' in o) return GK.contactTip * reachTime(OMEGA.tipDeg, Math.min(0.95, 1 / o.tipDeg))
  return 0
}
// Velars next to a back vowel: further forward than the velar place, and the tongue body leaves the pharynx (the
// vowel's mode weights relax towards neutral). With the plain velar bump on a back-vowel shape F2 did not rise and
// F3 fell to 1.4-1.6 kHz: no F2-F3 pinch (rule locus 1600/2100 Hz). Front vowels: fronted() (palatal place).
function velarShape(g, c, s, table) {
  if (c.place !== 'velar' || !g.on.bodyPlace) return g
  const v = s.next && (s.next.isV || s.next.p === 'Y') ? s.next : s.prev && s.prev.isV ? s.prev : null
  if (!v || FRONT.has(v.p) || !v.isV) return g
  const vt = vowelTargets(table, DIPHTHONGS[v.p]?.[0] || v.p)
  const q = Object.fromEntries(Q.map((k) => [k, vt[k] * (1 - GK.velarRelax)]))
  return { ...g, on: { ...g.on, bodyPlace: GK.velarBack, ...q }, relaxed: true }
}
const LEAD_VELUM = 0.07
const PAUSE = { ',': 0.2, '.': 0.38, '!': 0.38, '?': 0.38 }

// Vowel shape targets from the trained table, with reduction towards neutral.
// key: 'p' (steady state), 'p20' or 'p80' (shape at 20% or 80% of the vowel).
export function vowelTargets(table, v, reduce = 0, key = 'p') {
  if (v === 'AX') return vowelTargets(table, 'AH', Math.max(0.5, reduce), key)
  const row = table[v] || table.AH
  const p = row[key] || row.p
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

// Shape between the steady state and the 80% shape: share x of the way.
function towards(a, b, x) {
  const o = {}
  for (const k in a) o[k] = a[k] + (b[k] - a[k]) * x
  return o
}

// Inherent vowel duration (s): the measured mean duration of the vowel in
// h-V-d words (Hillenbrand 1995, data in vowels.json), with the tense/lax
// contrast scaled about the mean of the 12 vowels. Klatt's table (DUR) for
// vowels with no measurement (diphthongs AY AW OY, AX).
function vowelDur(table, v) {
  const row = table && table[v]
  if (!row || !row.durMs) return ((DUR[v] || 150) / 1000) * (V.vowelDur / 0.69)
  let sum = 0
  let n = 0
  for (const r of Object.values(table)) if (r.durMs) (sum += r.durMs), n++
  const mean = sum / n
  return (mean * Math.pow(row.durMs / mean, V.tenseLax) * V.vowelDur) / 1000
}

// Flatten phrases into timed segments.
function segmentsOf(phrases, rate, table) {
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
        d = vowelDur(table, s.p)
        if (s.stress === 0) d *= s.p === 'AH' || s.p === 'IH' || s.p === 'AX' ? V.durUnstressedLax : V.durUnstressed
        else if (s.stress === 2) d *= V.durSecondary
        if (s.word.func) d *= V.durFunc
        if (i === lastV) d *= 1.45
        // Consonant cue: a vowel is shorter before a voiceless obstruent in its
        // syllable (Klatt 1979; 'cap' vs 'cab'). Owned by the consonant work.
        const nc = all[i + 1] && CONS[all[i + 1].p]
        if (nc && !nc.voiced && ['stop', 'affr', 'fric'].includes(nc.manner) && all[i + 1].wi === s.wi) d *= K.preVoiceless
      } else {
        const prevC = i > 0 && !VOWELS.has(all[i - 1].p)
        const nextC = i + 1 < all.length && !VOWELS.has(all[i + 1].p)
        if (prevC || nextC) d *= 0.82
        if (i > lastV && lastV >= 0) d *= 1.3
        if (CONS[s.p]?.manner === 'fric') d *= K.fricDur
        if (s.p === 'DH') d = Math.max(d, K.dhMin)
        // VOT goes on the time line: an onset voiceless stop gets its aspiration added to its own duration,
        // and the release moves that much earlier. Taken out of the vowel, a 65 ms VOT left "canoe" 8% voiced
        // (docs/geckopeach-comprehension-20261215.md, finding 3). Aligners count aspiration in the stop too.
        const c = CONS[s.p]
        const nx = all[i + 1]
        if (c && c.manner === 'stop' && !c.voiced && nx && VOWELS.has(nx.p)) {
          const aspirated = (s.first || nx.stress === 1) && !(i > 0 && all[i - 1].p === 'S')
          // Longer the further back the closure (Lisker and Abramson 1964: /p t k/ 58, 70, 80 ms; CMU ARCTIC
          // word-initial /p t k/ 25-32, 45-47, 50-55 ms by tools/obstruents.py).
          s.vot = (aspirated ? K.vot : K.votShort) * (VOT_PLACE[c.place] || 1)
          d += s.vot
        }
      }
      if (s.vot) s.vot /= rate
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
  const asp = voice.aspiration * V.breathiness
  const ev = []
  const add = (t, pri, o) => ev.push({ t: Math.max(0, t), pri, ...o })
  const segs = segmentsOf(phrases, rate, table)
  let t = 0.06
  // Start with the lips set for the first vowel: from nearly closed lips
  // (0.5 cm), an initial /s/ came out 16 dB weaker than a final one.
  const firstV = segs.find((s) => s.isV)
  const lips0 = firstV ? pick(vowelTargets(table, DIPHTHONGS[firstV.p]?.[0] || firstV.p), LIPS) : { lipAp: 0.5 }
  // A phrase-initial stop, nasal or fricative leads by initLead (0.06 s: from 0 here, as after a pause), so the
  // sound starts from the closure or constriction, not from an open tract.
  add(0, 0, { a: { ...NEUTRAL, ...lips0 }, s: { lung: 0, voicing: 0, aspiration: 0, abduct: 0, fricGain: 0, Rd: voice.Rd }, f0: base })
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
      const red = s.stress === 0 ? (s.word.func ? V.reduceFunc : V.reduceUnstressed) : 0
      const traj = !DIPHTHONGS[s.p] || table[s.p]?.p80
      const [a, b, g] = traj ? [s.p, null, 0] : DIPHTHONGS[s.p]
      const tgt = vowelTargets(table, a, red)
      // The body leads; after /h/ the tract takes the vowel during the /h/.
      let lead = LEAD_BODY
      if (s.prev && s.prev.p === 'HH') lead = s.prev.dur + (!s.prev.prev || s.prev.prev.phrase !== s.prev.phrase ? K.hLead : 0)
      else if (s.prev && !s.prev.isV && CONS[s.prev.p]?.manner === 'approx') lead = Math.min(lead, s.prev.dur * 0.4)
      // After a back-vowel velar the body holds its raised shape to the release (velarShape), or the pinch is gone.
      else if (s.prev && CONS[s.prev.p]?.place === 'velar' && !FRONT.has(s.p) && GK.velarRelax > 0) lead = 0.01
      add(t0 - lead, 1, { a: pick(tgt, Q) })
      // Lips: not before a labial consonant releases them.
      const labialBefore = s.prev && !s.prev.isV && ['labial', 'labiodental'].includes(CONS[s.prev.p]?.place)
      add(labialBefore ? t0 : t0 - LEAD_LIPS, 1, { a: pick(tgt, LIPS) })
      if (b) {
        const end = vowelTargets(table, b, Math.max(red, 0.2))
        add(t0 + g * s.dur, 1, { a: end })
      } else if (traj && table[s.p]?.p80 && V.visc > 0) {
        // Vowel-inherent spectral change (Hillenbrand 1995: formants at 20%
        // and 80% of the vowel differ, most in /eI oU/ and the lax vowels).
        const end = towards(tgt, vowelTargets(table, s.p, red, 'p80'), V.visc)
        add(t0 + V.viscAt * s.dur, 1, { a: pick(end, Q) })
        // Not the lips when a labial follows: in a short vowel this event came after the consonant's lip
        // gesture and undid it (/v/ in "the vase" never narrowed; found by tools/obstruents.py, 2026-12-15).
        const labialAfter = s.next && !s.next.isV && ['labial', 'labiodental'].includes(CONS[s.next.p]?.place)
        if (!labialAfter) add(t0 + V.viscAt * s.dur, 1, { a: pick(end, LIPS) })
      }
      add(t0, 1, { s: { voicing: 1, aspiration: asp, fricGain: 0 } })
      continue
    }
    const c = CONS[s.p]
    if (!c) continue
    const nv = nextVowel(s)
    const relLips = lipsFor(nv)
    // A release must not undo the next consonant's gesture on the same articulator: that gesture starts
    // before this segment ends, and a later event wins. /nd st ns dsh/ opened the second closure or
    // constriction (/sh/ after /d/ had 1 cm^2 at the tongue tip; found by tools/obstruents.py, 2026-12-15).
    const keep = nextUses(s)
    const rel = (o) => {
      for (const k of keep) delete o[k]
      return o
    }
    const off = (g) => {
      const o = {}
      for (const [k, v] of Object.entries(g.off)) o[k] = v === null ? relLips[k] : v
      return rel(o)
    }
    const spec = spectrum(c.place, fs)
    // Noise of a jet out of the lips (/f v/, /p b/ release) per voice (voices.js lipNoise): the woman's /f p v/ were
    // 6, 3 and 2 dB under CMU ARCTIC slt while the man's matched bdl (tools/obstruents.py, 2026-12-15).
    const lipN = c.place === 'labial' || c.place === 'labiodental' ? voice.lipNoise || 1 : 1
    const relG = c.release * K.stopRelease * lipN
    // Phrase-initial: the closure is made before the sound starts, or the
    // first 30 ms of /b/ or /m/ are an open-lipped vowel.
    // Elsewhere the articulator leads by closureLead (half again for the
    // slower tongue body), so the closure is complete near the segment start.
    const body = c.place === 'velar' || c.place === 'palatal'
    const phraseInit = !s.prev || s.prev.phrase !== s.phrase
    // After a vowel: the closing gesture starts its time-to-contact (from OMEGA) before the segment, so the
    // closing transition (F1 fall, F2 to the locus) is in the vowel, as in speech, and contact comes at the
    // segment start. With closureLead 0.02 s alone it came 10-30 ms inside the silent closure.
    const pv = s.prev && s.prev.isV && s.prev.phrase === s.phrase ? s.prev : null
    const lipFrom = pv ? vowelTargets(table, DIPHTHONGS[pv.p]?.[1] || pv.p).lipAp : 1.4
    const leadFor = (g) => (phraseInit ? K.initLead : Math.max(K.closureLead * (body ? 1.5 : 1), pv ? Math.min(GK.contact * contactTime(g, lipFrom), GK.contactShare * pv.dur) : 0))
    const initLead = phraseInit ? K.initLead : K.closureLead * (body ? 1.5 : 1)
    const voicedNext = s.next && (s.next.isV || (CONS[s.next.p] && CONS[s.next.p].voiced))
    if (c.manner === 'stop' || c.manner === 'affr') {
      const g = velarShape(fronted(constriction(c, c.flap ? 1.15 : 1.45), c, s), c, s, table)
      add(t0 - leadFor(g), 2, { a: { ...g.on, velum: 0 } })
      // Voiceless: the glottis opens during the closure (Lofqvist 1980), so
      // pressure builds fast, and the release brings frication at the opening
      // and then aspiration. Turbulence follows from areas and pressure in
      // tract-core.js; fricGain is the place's noise efficiency.
      add(t0, 2, {
        s: {
          voicing: c.voiced ? 1 : 0,
          aspiration: 0,
          abduct: c.voiced ? 0 : 1,
          fricGain: c.flap ? 0 : relG,
          ...spec,
          burstGain: c.flap ? 0 : c.burst * lipN,
        },
      })
      let rel = t1
      // Onset voiceless stop: the release is VOT before the segment end (VOT was added to its duration).
      const tr = s.vot ? t1 - s.vot : t1
      if (c.manner === 'affr') {
        rel = t0 + s.dur * 0.55
        const f = constriction(c, 0.88)
        add(rel, 2, { a: { ...f.on, lipAp: 0.9, lipLen: 0.1 } })
        add(rel, 2, { s: { fricGain: c.gain, voicing: c.voiced ? K.vFricVoicing : 0, abduct: c.voiced ? K.vFricAbduct : K.fricAbduct } })
      }
      add(tr, 2, { a: off(g) })
      if (c.manner === 'affr') add(t1, 2, { s: { fricGain: 0 } })
      if (s.next && s.next.isV) {
        // Onset: the vowel's events at t1 would stop the release noise; keep it.
        if (!c.voiced) {
          const vot = s.vot || 0
          add(tr, 3, { s: { voicing: 0, aspiration: 0, abduct: 1, fricGain: relG } })
          add(tr + vot * K.relFric, 3, { s: { abduct: 0, fricGain: 0 } })
          add(t1, 3, { s: { voicing: 1, aspiration: asp } })
        } else {
          add(t1, 3, { s: { fricGain: relG * 0.6, abduct: 0 } })
          add(t1 + 0.015, 3, { s: { fricGain: 0 } })
        }
      }
      continue
    }
    if (c.manner === 'fric') {
      const isTip = !['labiodental', 'labial', 'velar', 'palatal', 'glottal'].includes(c.place)
      const g = constriction(c, c.place === 'dental' ? K.dentalDeg : isTip ? 0.9 : 0.85)
      // Lips: /sh zh/ protrude; /s z/ keep at least a medium opening even before
      // /u/, or the teeth source radiates through a 0.3 cm^2 hole and /su/
      // turned into /hu/ (lips anticipating /u/ fully).
      const extra = c.place === 'postalveolar' ? { lipAp: 0.9, lipLen: 0.1 } : c.teeth ? { lipAp: Math.max(relLips.lipAp, K.sLips) } : {}
      // The constriction is formed when the noise starts, not 30 ms later.
      const gain = c.gain * (c.teeth ? 1 : K.nonSibGain) * lipN
      // /th dh/: the tongue tip needs about 48 ms to reach a constriction (OMEGA.tipDeg); with the plain lead
      // /dh/ stayed at 0.07 cm^2 (finding 4 of the comprehension audit).
      // Phrase-initial: the constriction is made in the silence before the air flows. With the plain lead the
      // lips were still 0.3-2 cm^2 open while the glottis opened, so "fat" began with 40 ms of [h] (heard as
      // "that", "four" as "bye"; tools/obstruents.py onset, 2026-12-15).
      // After a vowel, also at least the time to reach fricReach of the degree (tip or lips), within contactShare.
      const om = c.place === 'labiodental' ? OMEGA.lipAp : OMEGA.tipDeg
      const reach = pv ? Math.min(GK.contact * (c.place === 'labiodental' ? GK.contactLips : GK.contactTip) * reachTime(om, GK.fricReach), GK.contactShare * pv.dur) : 0
      const fLead = Math.max(phraseInit ? K.initLead : 0, c.place === 'dental' ? K.dentalLead : K.fricLead, reach)
      add(t0 - fLead, 2, { a: { ...g.on, ...extra, velum: 0 } })
      add(t0 - (phraseInit ? 0 : Math.min(0.02, K.fricLead)), 2, { s: { abduct: c.voiced ? K.vFricAbduct : K.fricAbduct } })
      add(t0, 2, { s: { voicing: c.voiced ? K.vFricVoicing : 0, aspiration: 0, fricGain: gain, ...spec } })
      const offT = off(g)
      if (c.place === 'postalveolar') Object.assign(offT, rel({ ...relLips }))
      add(t1, 2, { a: offT })
      if (s.next && s.next.isV) {
        add(t1, 3, { s: { fricGain: gain, abduct: voicedNext ? 0 : 1 } })
        add(t1 + 0.012, 3, { s: { fricGain: 0 } })
      } else add(t1, 2, { s: { fricGain: 0, voicing: voicedNext ? 1 : 0, abduct: voicedNext ? 0 : c.voiced ? K.vFricAbduct : K.fricAbduct } })
      continue
    }
    if (c.manner === 'nasal') {
      const g = velarShape(fronted(constriction(c, 1.45), c, s), c, s, table)
      add(t0 - leadFor(g), 2, { a: g.on })
      add(t0 - LEAD_VELUM, 2, { a: { velum: 1.0 } })
      add(t0, 2, { s: { voicing: 1, aspiration: asp, fricGain: 0, abduct: 0 } })
      add(t1, 2, { a: off(g) })
      // Before an obstruent the velum must be shut by the nasal's end, or the oral pressure of the stop or
      // fricative leaks through the nose (/nsh/ in "ten shook" had half the pressure and loud aspiration).
      const obsNext = s.next && ['stop', 'fric', 'affr'].includes(CONS[s.next.p]?.manner)
      if (!(s.next && CONS[s.next.p]?.manner === 'nasal')) add(obsNext ? t1 - K.velumLead : t1 + 0.03, 2, { a: { velum: 0 } })
      continue
    }
    if (c.manner === 'approx') {
      // After a vowel the approximant's gesture leads by its time to reach fricReach of the target (tip for /l r/,
      // lips for /w/, body for /y/), within contactShare of the vowel: at a fixed 10-30 ms the VC transition into
      // /r l/ was nearly absent (F1 -6 Hz 25 ms before /r/, rule -106).
      const aOm = c.lateral || c.rhotic ? OMEGA.tipDeg : c.place === 'labial' ? OMEGA.lipAp : OMEGA.bodyDeg
      const aLead = (base) => (pv ? Math.max(base, Math.min(GK.contact * reachTime(aOm, GK.fricReach), GK.contactShare * pv.dur)) : base)
      add(t0, 2, { s: { voicing: 1, aspiration: asp, fricGain: 0, abduct: 0 } })
      if (c.lateral) {
        add(t0 - aLead(0.01), 2, { a: { tipPlace: 0.87, tipDeg: GK.lDeg, ...pick(vowelTargets(table, 'AO', GK.lReduce), Q) } })
        add(t1, 2, { a: rel({ tipDeg: 0 }) })
      } else if (c.rhotic) {
        // Bunched /r/: the ER shape, a palatal tongue constriction and rounded lips. With the lips of 0.85 cm and
        // no constriction F3 fell only 239 Hz at a vowel onset (rule 553; the ER shape alone gives 1.94 kHz).
        add(t0 - aLead(0.03), 2, { a: { ...vowelTargets(table, 'ER'), tipPlace: GK.rTip, tipDeg: GK.rDeg, lipAp: GK.rLipAp, lipLen: GK.rLipLen } })
        add(t1, 2, { a: rel({ ...relLips, tipDeg: 0 }) })
      } else {
        const tgt = vowelTargets(table, c.glide)
        const extra = c.place === 'labial' ? { lipAp: 0.35, lipLen: 0.13, bodyPlace: 0.63, bodyDeg: 0.35 } : { bodyPlace: 0.73, bodyDeg: 0.4 }
        add(t0 - aLead(0.02), 2, { a: { ...tgt, ...extra } })
        add(t1, 2, { a: rel({ ...relLips, bodyDeg: 0 }) })
      }
      continue
    }
    if (c.manner === 'aspirate') {
      // Between voiced sounds /h/ is breathy voiced (Pierrehumbert and Talkin 1992): CMU ARCTIC /h/ has most of
      // its energy below 1 kHz and is 4-7 dB louder than a voiceless /h/ here (tools/obstruents.py).
      const vPrev = s.prev && (s.prev.isV || CONS[s.prev.p]?.voiced) && s.prev.phrase === s.phrase
      const hInit = !s.prev || s.prev.phrase !== s.phrase
      if (hInit) {
        // After silence the glottis opens slowly: a staircase (10 ms steps, smoothed in engine.js) so the turbulence,
        // about abduct * sqrt(Ag), rises evenly in dB by hRiseDb over hRise (skill: "/h/ onset").
        const t = t0 - K.hLead
        const n = Math.max(1, Math.round(K.hRise / 0.01))
        const amp = (a) => a * Math.sqrt(AIR.glottisMin + K.glottisSpan * a)
        const top = amp(K.hAbduct)
        add(t, 2, { s: { voicing: 0, aspiration: 0, fricGain: 0 } })
        for (let j = 0; j < n; j++) {
          const want = top * Math.pow(10, (-K.hRiseDb * (1 - (j + 1) / n)) / 20)
          let lo = 0
          let hi = K.hAbduct
          for (let it = 0; it < 30; it++) amp((lo + hi) / 2) < want ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2)
          add(t + (j * K.hRise) / n, 2, { s: { abduct: hi } })
        }
      } else add(t0 - 0.01, 2, { s: { voicing: vPrev ? K.hVoicing : 0, aspiration: 0, fricGain: 0, abduct: K.hAbduct } })
      if (s.next && s.next.isV) add(t1, 3, { s: { abduct: 0 } })
    }
  }
  // Prominence: a vocal effort per syllable (dB re an accented syllable), set
  // at the syllable's onset and held to the next one. Effort moves lung
  // pressure, the vocal-fold excitation and Rd together, so a weak syllable is
  // quieter AND has a steeper spectral tilt, and its consonants are weaker
  // too. Values and the real-speaker measurement: the geckopeach skill,
  // "Prominence". Songs drop these events (planSong skips 'lung').
  for (const s of segs) {
    if (!s.isV) continue
    const E = s.word.func ? V.promFunc : s.stress === 1 ? 0 : s.stress === 2 ? V.promSecondary : V.promUnstressed
    let o = s
    while (o.prev && !o.prev.isV && o.prev.word === s.word) o = o.prev
    add(o.t0 - 0.02, 0, {
      s: {
        lung: Math.pow(10, (E * V.effortLung) / 10),
        effort: Math.pow(10, (E * (1 - V.effortLung)) / 20),
        Rd: voice.Rd * (1 - V.effortRd * E),
      },
    })
  }
  // Phrase ends: silence, relax.
  for (const s of segs) {
    if (!s.end) continue
    // A final obstruent keeps its release noise and aspiration for a while.
    const obs = !s.isV && ['stop', 'affr', 'fric'].includes(CONS[s.p]?.manner)
    const unvoiced = obs && !CONS[s.p].voiced
    add(s.t1, 4, { s: { voicing: 0, aspiration: 0, ...(obs ? { abduct: unvoiced ? K.codaAbduct : K.codaAbduct / 2 } : { fricGain: 0, abduct: 0 }) } })
    if (obs) add(s.t1 + K.codaNoise, 4, { s: { fricGain: 0, abduct: 0 } })
    add(s.t1 + 0.04, 4, { a: { ...NEUTRAL, lipAp: 0.6, tipDeg: 0, bodyDeg: 0, velum: 0 } })
  }
  // Pitch. One continuous contour per phrase, in semitones about the voice's
  // f0, sampled every 10 ms (so the engine's f0 lag never shows as steps, and
  // the pitch runs on through voiceless gaps): a falling baseline
  // (declination), a smooth rise-fall bump for each accent (H*), peak late in
  // the stressed vowel, each accent a little lower than the one before
  // (downstep), overlapping bumps joined by their maximum (a hat, not a saw
  // tooth), and a final fall that runs to the end of the voicing of a
  // statement. Microprosody: the vowel after a voiceless obstruent starts a
  // little higher. History (geckopeach skill, "Prosody"): v1 rose through each
  // accented vowel and reset at the next word; v2 put the peak early, jumped to
  // it and sat on a low plateau at the end; the owner judged both unnatural.
  const ST = (x) => Math.pow(2, x / 12)
  const step = 0.01
  for (let p = 0; p < phrases.length; p++) {
    const ps = segs.filter((s) => s.phrase === p)
    const vs = ps.filter((s) => s.isV)
    if (!vs.length) continue
    const end = phrases[p].end
    const T0 = ps[0].t0
    // End of voicing: the last vowel and any voiced sonorants after it.
    let lastV = vs[vs.length - 1]
    let TV = lastV.t1
    for (let n = lastV.next; n && n.phrase === p; n = n.next) {
      const c = CONS[n.p]
      if (!c || !c.voiced || !['nasal', 'approx'].includes(c.manner)) break
      TV = n.t1
    }
    const span = Math.max(0.3, TV - T0)
    // Later phrases of a sentence start a little lower.
    const top = V.pitchTop - 0.5 * Math.min(p, 2)
    const decl = Math.min(V.declination, V.declinationRate * span)
    const baseLine = (x) => top - decl * Math.min(1, Math.max(0, (x - T0) / span))
    const accents = vs.filter((v) => v.stress === 1 && !v.word.func)
    const nuclear = accents[accents.length - 1]
    const onsetOf = (v) => {
      let o = v
      while (o.prev && !o.prev.isV && o.prev.word === v.word) o = o.prev
      return o.t0
    }
    const A = 12 * Math.log2(1 + (voice.accent || 0.2) * V.accent)
    const bumps = accents.map((v, k) => {
      const isNuc = v === nuclear && accents.length > 1
      // Tonal crowding: a nuclear accent on the last vowel peaks earlier.
      const align = v === lastV ? Math.min(V.accentAlign, 0.35) : V.accentAlign
      const peak = v.t0 + align * v.dur
      const rise = Math.max(onsetOf(v) - 0.03, peak - 0.22)
      // A yes/no question has a low nuclear accent (L* H-H%): no peak, the rise follows.
      const h = v === nuclear && end === '?' ? 0 : A * Math.pow(V.accentStep, k) * (isNuc ? V.nuclear : 1)
      return { v, peak, rise, h, fall: 0.2 }
    })
    const cosStep = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * u))
    // The phrase-final movement: from the nuclear peak (or the last vowel) to the end of voicing.
    const nb = bumps[bumps.length - 1]
    const finStart = nb ? nb.peak : lastV.t0
    const finTarget = end === '?' ? 12 * Math.log2(V.questionRise) : end === ',' ? V.continuation : V.finalLow
    const microAt = vs.filter((v) => v.prev && CONS[v.prev.p] && !CONS[v.prev.p].voiced && ['stop', 'affr', 'fric'].includes(CONS[v.prev.p].manner))
    const bumpsAt = (x) => {
      let acc = 0
      for (const b of bumps) {
        let y
        if (x < b.peak) y = b.h * cosStep((x - b.rise) / (b.peak - b.rise))
        else if (b === nb) y = b.h
        else y = b.h * (1 - cosStep((x - b.peak) / b.fall))
        acc = Math.max(acc, y)
      }
      return acc
    }
    const from = baseLine(finStart) + bumpsAt(finStart)
    const contour = (x) => {
      let st = baseLine(x) + bumpsAt(x)
      if (x > finStart) {
        // Glide from the contour at the nucleus to the final target, reached
        // at the end of voicing.
        const u = cosStep((x - finStart) / Math.max(0.08, TV - finStart))
        const to = end === '?' || end === ',' ? baseLine(TV) + finTarget : finTarget
        st = from + (to - from) * u
      }
      for (const v of microAt) if (x >= v.t0) st += V.microprosody * Math.exp(-(x - v.t0) / 0.04)
      return st
    }
    const lag = V.f0Smooth
    for (let x = T0 - 0.05; x <= TV + 0.06; x += step) add(x - lag, 0, { f0: base * ST(contour(Math.min(x, TV))) })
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
