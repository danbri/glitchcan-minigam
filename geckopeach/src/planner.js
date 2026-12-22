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
import { withValues } from './voice-values.js'
import { NEUTRAL, PLACE, OMEGA, shapeDiameters, diametersToAreas, geometryOf } from './articulators.js'
import { formantsCPU, DEFAULTS } from './transfer.js'
import { sectionsFor } from './tract-core.js'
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
  // A velar before a dark /l/ releases its body itself when lVelarGap > 0 (the /l/ body follows; see the /l/ branch).
  const velarHere = ['velar', 'palatal'].includes(CONS[s.p]?.place)
  if (c.manner === 'approx') return c.lateral ? (GK.lBodyDeg > 0 && !(velarHere && GK.lVelarGap > 0) ? [...TIP, ...BODY] : TIP) : c.rhotic ? (AK.rBodyDeg > 0 ? [...TIP, ...LIPK, ...BODY] : [...TIP, ...LIPK]) : [...LIPK, ...BODY]
  const keys = Object.keys(constriction(c, 1).on)
  if (c.manner === 'affr' || (c.manner === 'fric' && (c.place === 'postalveolar' || c.teeth))) keys.push(...LIPK)
  return keys
}
const FRIC_GAIN = { F: 'fGain', V: 'vGain', S: 'sGain', Z: 'zGain' }
// An unstressed "a" right after a voiced consonant (prev: the segment before it in the phrase).
const aAfter = (s, prev) => s.stress === 0 && s.word.func && s.word.text.toLowerCase() === 'a' && !!prev && !VOWELS.has(prev.p)
const aMed = (s, prev) => s.stress === 0 && s.word.func && s.word.text.toLowerCase() === 'a' && !!prev && !VOWELS.has(prev.p) && !!CONS[prev.p]?.voiced
// The velum target of a nasal before obstruent n (CONS_KNOBS velumShut, velumShutOn, velumShutFunc): < 0 = overshoot.
function velumShutFor(n) {
  const nc = n && !n.isV && CONS[n.p]
  if (!nc || K.velumShut >= 0 || !['stop', 'fric', 'affr'].includes(nc.manner)) return 0
  const on = K.velumShutOn === 0 || (nc.manner === 'stop' && (K.velumShutOn === 1 || nc.voiced))
  return on && (K.velumShutFunc > 0 || !n.word.func) ? K.velumShut : 0
}
// Release command time of a /k g/ stop just before segment s (null if s.prev is not one): the tip of a following /l s z/
// waits for it (GESTURE_KNOBS.velarTipL, velarTipF).
function velarRelease(s) {
  const p = s.prev
  const c = p && !p.isV && p.phrase === s.phrase && CONS[p.p]
  return c && c.manner === 'stop' && ['velar', 'palatal'].includes(c.place) ? p.t1 - (p.vot || 0) : null
}
// CONS_KNOBS.relOwn: segment s starts while the closure of a stop at another place (s.prev) opens.
const PLACE_ART = { labial: 'lips', labiodental: 'lips', dental: 'tip', alveolar: 'tip', postalveolar: 'tip', palatal: 'body', velar: 'body' }
function relOwnFor(s) {
  const p = s.prev
  const c = p && !p.isV && p.phrase === s.phrase && CONS[p.p]
  return !!c && c.manner === 'stop' && !c.flap && PLACE_ART[c.place] !== PLACE_ART[CONS[s.p].place]
}
const VOT_PLACE = { labial: 0.7, alveolar: 1, velar: 1.1 }
// Velar fronting (coarticulation): /k g ng/ next to a front vowel close further forward, so the release excites
// a shorter front cavity. CMU ARCTIC /k/ bursts before /i I e E ae/ peak at 3.0-3.2 kHz (b24 dominant), before back
// vowels at 1.6-2.3 kHz; without it the engine's "cat" burst peaked at 1.9 kHz like its /p/ and was heard as "pet".
const FRONT = new Set(['IY', 'IH', 'EY', 'EH', 'AE', 'Y'])
// Vowels that take part of the dark /l/ body before it (VOWEL_KNOBS.preL); bdl IY before /l/ is hardly retracted.
const PRE_L = new Set(['IH', 'EH', 'AE'])
const frontVelar = (c, s) => {
  if (c.place !== 'velar') return false
  const v = s.next && (s.next.isV || s.next.p === 'Y') ? s.next : s.prev && s.prev.isV ? s.prev : null
  return !!v && FRONT.has(v.p)
}
function fronted(g, c, s) {
  if (c.place !== 'velar' || !g.on.bodyPlace) return g
  if (!frontVelar(c, s)) return g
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
  contactShareWeak: 0.6, // the same after an unstressed vowel or a function word's vowel (short; gestures overlap more)
  fricReach: 0.8, // a fricative's constriction gesture leads by its time to reach this share of the target degree
  velarBack: 0.67, // body place of /k g ng/ next to a back vowel (velar 0.63 put the closure behind the pinch)
  velarRelax: 0.6, // share of the vowel's mode weights the tongue body gives up in a back-vowel velar (pharynx widens)
  lDeg: 0.85, // /l/: tongue tip degree at the alveolar place (0.8 left F1 at 470 Hz, rule 310)
  lReduce: 0.15, // /l/: the dark-l body shape is the AO shape reduced this much towards neutral (was 0.3: F2 1306, rule 1050)
  // /l/ velarisation and timing (CMU ARCTIC bdl mid-/l/ F2 about 900-970 Hz; skill: "Consonants after the plateau").
  lBodyDeg: 0, // tongue body constriction degree of /l/ at lBodyPlace (0: none, the old /l/)
  lBodyPlace: 0.45,
  lLead: 0.01, // lead of the /l/ gesture when no vowel precedes (s)
  lDur: 1, // /l/ duration factor
  // After /k g/ the dark /l/ body waited for the release but took the velar's body over at once (keys kept out of
  // the release): the closure slid to the /l/ place and opened slowly, 40-60 ms late with no burst ("glue" heard
  // as "blue"). lVelarGap s > 0: the velar releases its body first, the /l/ body gesture starts this much later.
  lVelarGap: 0.02, // 2026-12-16 (with velumBurst 0, preL 0.5; skill "Word-final stops")
  glideBodyWait: 0, // 1: after /k g/ the body part of a /w y/ gesture starts at the release (the lips still lead)
  // After a /k g/ stop a following /l/ (velarTipL) or tongue-tip fricative /s z/ (velarTipF) raised its tip during the
  // velar closure, so the velar burst went into the short cavity between the closure and the tip (a 3-4 kHz peak, no
  // compact 1-2 kHz velar burst; CMU ARCTIC bdl G+L, final /g z/; "glue" heard as "blue", "hogs" as "odds"). The tip
  // gesture starts no earlier than the velar release command plus this (s; -1: off, the old timing). Skill: "Voiced stops 2".
  velarTipL: -1,
  velarTipF: -1,
  rTip: 0.73, // /r/: bunched tongue constriction place and degree, with lip rounding (F3 near 1500 Hz, man)
  rDeg: 0.7,
  rLipAp: 0.6,
  rLipLen: 0.13,
  // Glides /w y/ (CMU ARCTIC bdl and slt, mid-glide F1/F2; skill: "Fricatives and glides"): lip aperture and length,
  // tongue body place and degree; the lead of the gesture when no vowel precedes; the duration factor.
  // /y/: was 0.73, 0.4 (F1 man 396 Hz, bdl 287); length was 53-57 ms (bdl 70-90). /w/ is kept: at bdl's F2 it is heard as /l/.
  wLipAp: 0.35,
  wLipLen: 0.13,
  wBodyPlace: 0.63,
  wBodyDeg: 0.35,
  yBodyPlace: 0.76,
  yBodyDeg: 0.65,
  glideLead: 0.04,
  glideDur: 1.3,
  contactAfterC: 0, // a stop or nasal after a fricative leads by this times its time-to-contact (0: closureLead only)
  glideRelease: 0, // the glide's lips and body are released this share of the glide before its end
  glideVowelLead: 0.4, // the next vowel's tongue body starts this share of the glide before its end (as /l r/)
  // /w/ release before a vowel (CMU ARCTIC bdl/slt; skill: "/w/ release"): the lips and body open in 10 ms steps over
  // wRamp s, starting wRelease of the glide before its end. wRamp 0 = the old /w/ (one step at the glide end: level
  // and F1 held, then a jump, heard as /l/ or /m/: wire > liar, was > must). Was 0, 0 until 2026-12-16.
  wRamp: 0.07,
  wRelease: 0.5,
  // /p b/ release before a rounded vowel, /r/ or /l/: the lips first open towards labRelAp cm^2 for labRelDur s, then
  // take the rounded target. The opening speed of a critically damped articulator scales with its target, so a release
  // to a 0.4-0.6 cm^2 rounded aperture took 24-38 ms to come within 6 dB of the vowel (CMU ARCTIC bdl /b/ before /r/
  // 15 ms, before a rounded vowel 9 ms): heard as /w/ ("books" > "whoops", "broke" > "rode"). 0: off. Skill: "Coda /d/".
  labRelV: 0, // cm^2/s: lip opening speed given at a /p b/ release (0: none, the old rule); skill "Stop releases"
  labRelAp: 0,
  labRelDur: 0.015,
  labRelOn: 0, // 0: /p b/; 1: /b/ only (a /p/ opens during its aspiration, before the vowel's voicing)
  // Fitted /l r/ targets per allophone (LIQUID_KNOBS below; skill "Lateral channel", 2026-12-21): share of the
  // way from the rule's target to the fitted one, branch port area included. 0 = off (the rule).
  lFit: 0,
  rFit: 0,
  // Physics audit (2026-12-21; docs/geckopeach-physics-20261221.md; skill "Physics audit"). 0 = off (the old rules).
  // relLead: a stop or nasal release command leads the release time by this share of the articulator's own time to break
  // contact (tip 16 ms, body 23 ms): closures were made on time but opened late, 27 to 36 ms too long.
  relLead: 0,
  // corBody: /t d n s z/ move the tongue body (mode weights) this share towards the IH shape until their release; with a
  // tip bump alone F2 at the release is the vowel's (locus slope 0.97; bdl 0.53): no coronal locus.
  corBody: 0,
  // /th/ into /r/ (2026-12-22; docs/geckopeach-pulse-20261222.md): the tip first opens where it is and moves back to the /r/ place this many
  // seconds later. With one command it slid back along the palate nearly closed under full pressure: a pulse of noise. 0 = off (the old rule).
  rTipWait: 0,
}
// Movement plan and targets of /l r w y/ (2026-12-22; research/round2-20261222/README.md). Keys: the sound (l, r, w, y) plus
//   On      factor on the lead of the closing gesture before the segment (1 = the rule)
//   Off     the opening starts this many half-times before its rule time (0 = the rule: at the segment end, /w/ at its ramp).
//           Half-time: the time in which the articulator does half of its way at the local speed (tip 22, body 35, lips 29 ms), so 1 puts the
//           half-way point on the segment end, as the break time does for the stops (relLead), and the plan follows the speech rate
//   BodyOn  the tongue body (constriction and shape modes) starts this many body half-times before the tip or lips; BodyOff: it opens earlier
//   Modes   the shape modes of the next vowel start this many half-times of the modes (about 42 ms) earlier
//   Q0..Q3  added to the shape mode weights of the target
// rBodyDeg, rBodyPlace: pharyngeal constriction of /r/ (tongue root; it raises F1 and lowers F3). lTipPlace: tip place of /l/.
const AK0 = { On: 1, Off: 0, BodyOn: 0, BodyOff: 0, Modes: 0, Q0: 0, Q1: 0, Q2: 0, Q3: 0 }
export const APPROX_KNOBS = { ...Object.fromEntries(['l', 'r', 'w', 'y'].flatMap((x) => Object.entries(AK0).map(([k, v]) => [x + k, v]))), rBodyDeg: 0, rBodyPlace: 0.3, lTipPlace: 0.87 }
export const APPROX_KNOB_RANGES = {
  ...Object.fromEntries(['l', 'r', 'w', 'y'].flatMap((x) => Object.entries({ On: [0.4, 2], Off: [-0.5, 2], BodyOn: [-1, 2], BodyOff: [-1, 2], Modes: [-1, 2], Q0: [-0.4, 0.4], Q1: [-0.4, 0.4], Q2: [-0.3, 0.3], Q3: [-0.3, 0.3] }).map(([k, v]) => [x + k, v]))),
  rBodyDeg: [0, 0.7], rBodyPlace: [0.2, 0.45], lTipPlace: [0.84, 0.93],
}
const AK = APPROX_KNOBS
const COR = new Set(['T', 'D', 'N', 'S', 'Z'])
// Tongue body targets of a coronal consonant s: the next vowel's (else the last one's) mode weights, moved corBody towards IH.
function coronalBody(s, table, redOf, base = table) {
  if (!(GK.corBody > 0) || !COR.has(s.p)) return null
  let v = s.next
  while (v && !v.isV && v.phrase === s.phrase) v = v.next
  if (!v || !v.isV || v.phrase !== s.phrase) for (v = s.prev; v && !v.isV; ) v = v.prev
  if (!v) return null
  const a = vowelTargets(table, DIPHTHONGS[v.p]?.[0] || v.p, redOf(v), 'p', true)
  return pick(towards(a, vowelTargets(base, 'IH'), GK.corBody), Q)
}
// One target per allophone (onset: a vowel follows in the word; coda: none follows; syl: a coda after an unstressed
// AH/AX of the same word), fitted in the closed form with the lateral branch open to CMU ARCTIC bdl (man) mid-segment
// frames: tools/lgesture.mjs, docs/geckopeach-lgesture-20261221.md. Keys <l|r>_<allophone>_<field>: absolute tip and
// body place and degree, lip aperture (cm^2), branch port area `lat` (cm^2); dq0-dq3: offsets of the 4 mode weights
// from the rule's. null: the rule's value. Read only when lFit / rFit > 0; a voice `plan` may set them.
const LIQ_FIELDS = ['tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg', 'lipAp', 'dq0', 'dq1', 'dq2', 'dq3', 'lat']
export const LIQUID_KNOBS = Object.fromEntries(['l_onset', 'l_coda', 'l_syl', 'r_onset', 'r_coda'].flatMap((a) => LIQ_FIELDS.map((f) => [a + '_' + f, null])))
function liquidTarget(prefix) {
  const t = {}
  for (const f of LIQ_FIELDS) {
    const v = LIQUID_KNOBS[prefix + '_' + f]
    if (v === null || v === undefined) continue
    if (f.startsWith('dq')) (t.dq = t.dq || [0, 0, 0, 0])[+f[2]] = v
    else t[f] = v
  }
  return t
}
export const GESTURE_KNOB_RANGES = {
  contact: [0, 1.5], contactLips: [0.5, 1.5], contactTip: [0.5, 1.5], contactBody: [0.5, 1.5], contactShare: [0.3, 1], contactShareWeak: [0.3, 1], fricReach: [0.5, 0.95], velarBack: [0.6, 0.72], velarRelax: [0, 1],
  lDeg: [0.7, 0.95], lReduce: [0, 0.5], rTip: [0.68, 0.8], rDeg: [0, 0.9], rLipAp: [0.4, 1], rLipLen: [0.06, 0.16],
  wLipAp: [0.1, 0.6], wLipLen: [0.06, 0.2], wBodyPlace: [0.4, 0.75], wBodyDeg: [0, 0.8], yBodyPlace: [0.65, 0.8], yBodyDeg: [0, 0.8], glideLead: [0, 0.08], glideDur: [0.7, 2], glideVowelLead: [0, 0.6], glideRelease: [0, 0.6], contactAfterC: [0, 1.5], wRamp: [0, 0.15], wRelease: [0, 0.8], labRelV: [0, 100], labRelAp: [0, 3], labRelDur: [0, 0.04], labRelOn: [0, 1],
  lBodyDeg: [0, 0.9], lBodyPlace: [0.4, 0.6], lVelarGap: [0, 0.05], velarTipL: [-1, 0.03], velarTipF: [-1, 0.03], lLead: [0, 0.08], lDur: [0.7, 2],
  lFit: [0, 1.2], rFit: [0, 1.2], relLead: [0, 1.2], corBody: [0, 0.8], rTipWait: [0, 0.06],
}
// Allophone of a liquid segment (LIQUID_KNOBS).
function liquidAllo(s) {
  const coda = !(s.next && s.next.isV && s.next.word === s.word)
  const pv = s.prev
  if (coda && pv && pv.isV && pv.word === s.word && pv.stress === 0 && (pv.p === 'AH' || pv.p === 'AX')) return 'syl'
  return coda ? 'coda' : 'onset'
}
// Rule target `a` (articulator keys) moved share f towards the fitted target t; lat: the branch port area likewise.
function liquidMix(a, lat, t, f) {
  if (!(f > 0) || !t) return { a, lat }
  const o = { ...a }
  for (const k of ['tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg', 'lipAp']) {
    if (t[k] === undefined) continue
    const r = k in o ? o[k] : k === 'bodyDeg' ? 0 : k === 'bodyPlace' ? GK.lBodyPlace : null
    o[k] = r === null ? t[k] : r + f * (t[k] - r)
  }
  if (t.dq) for (let j = 0; j < 4; j++) if ('q' + j in o) o['q' + j] += f * t.dq[j]
  return { a: o, lat: t.lat === undefined ? lat : lat + f * (t.lat - lat) }
}
const GK = GESTURE_KNOBS
const shareOf = (v) => (v.stress === 0 || v.word.func ? GK.contactShareWeak : GK.contactShare)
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
// Time from the release command to the opening of a closure g.on held past contact (GESTURE_KNOBS.relLead).
function breakTime(g) {
  if (!(GK.relLead > 0)) return 0
  const o = g.on
  const t = 'bodyDeg' in o ? reachTime(OMEGA.bodyDeg, 1 - 1 / o.bodyDeg) : 'tipDeg' in o ? reachTime(OMEGA.tipDeg, 1 - 1 / o.tipDeg) : 0.005
  return GK.relLead * t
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
// Vowel durations, reduction and diphthong timing in connected speech, measured against CMU ARCTIC bdl (250
// sentences, PocketSphinx phone times with our phones; record: the geckopeach skill, "Weak vowels and diphthongs").
export const VOWEL_KNOBS = {
  durTable: 1, // 0: Hillenbrand h-V-d durations times the VOICE_KNOBS dur* factors (before 2026-12-15); 1: the ARCTIC table (VOWEL_MS)
  durScale: 2, // times VOWEL_MS: bdl reads fast; 1.4 kept the old total vowel time, 1.8 and 2 were better for both judges
  durFloor: 0.04, // s: shortest table vowel before durScale (PocketSphinx cannot place a phone under 30 ms)
  durUnstr: 1, // times the unstressed content-word vowel (VOWEL_MS column 2); skill "Prosody 2 and 3"
  durFunc: 1, // times the function-word vowel (VOWEL_MS column 3); skill "Prosody 2 and 3"
  finalLen: 1.65, // phrase-final vowel lengthening (bdl: 1.5-2.0 by vowel, median 1.7; was 1.45)
  finalLenC: 1.3, // the same for consonants after the phrase's last vowel
  // Stressed vowel before a sonorant coda in its word (Klatt 1979 rule 9: before a nasal 0.85; Peterson and Lehiste
  // 1960). VOWEL_MS medians mix all contexts; CMU ARCTIC bdl/slt (150 sentences, same aligner on both sides) give
  // vowel/table ratios before /l/ 0.75/0.83, /r/ 0.74/0.73, nasal 0.85/0.94 of the ratio before an obstruent.
  // 1 = off. Record: docs/geckopeach-duration-20261216.md; the geckopeach skill, "Vowel durations".
  preLDur: 1,
  preRDur: 1,
  preNasDur: 1,
  sonShift: 0, // share of the time taken from that vowel that goes to the sonorant coda (bdl's coda /l/ and nasals are longer)
  durTense: 1, // times a stressed tense vowel or diphthong (IY EY AE AA AO OW UW ER AY AW OY; lax IH EH UH AH keep theirs)
  schwa: 0, // reduction target: 0 = the neutral tube (F1 571 Hz, man), 1 = the mean of the IH and UW shapes (458/1559)
  reduceSchwa: 0, // an unstressed AH (CMUdict's schwa) moves at least this share towards the reduction target
  reduceFuncStressed: 0, // a function word with dictionary stress 1 or 2 is reduced this much (bdl reduces it)
  erReduce: 1, // share of the reduction applied to ER (0: an unstressed ER keeps its r-colour; skill "Weak forms")
  // Function words (2026-12-21; skill "Function words"): an unstressed function-word vowel reduces towards the neutral
  // tube moved funcSchwa of the way to the IH/UW mean (as schwa, but for function words only). 0 = off: the neutral
  // tube (F1 575 Hz man; CMU ARCTIC bdl "the" 425, "a" 471).
  funcSchwa: 0,
  // The same target for the vowel after /DH/ in a function word only ("the", "this", "that", "than", "them"): bdl "the"
  // F1 425 Hz against "a" 471 (phrase-medial); the engine gave both 575-580, so only /DH/ told them apart. 0 = off.
  dhSchwa: 0,
  // Reduction share of the vowel of the article "a" (weak AH0); -1 = off (VOICE_KNOBS.reduceFunc, 0.6). A lower value
  // keeps it nearer the open AH target, away from the vowel of "the".
  aReduce: -1,
  // Reduction share of an unstressed IH in a function word ("in", weak "his", "him"); -1 = off (reduceFunc 0.6, which
  // took "in" to F1 532 Hz, man, against bdl 429, near the engine's "and" at 587: "in" was heard as "and" 46 times in 1200).
  funcIH: -1,
  // "a" against "the" (2026-12-21; skill "a and the"): a vowel-initial word after silence (phrase start) began with a
  // 5 ms rise and regular pulses, like the release of the near-silent phrase-initial /DH/ of CMU ARCTIC "the" (bdl/slt
  // onsets rise in 10-20 ms with 40 % irregular, creaky pulses). onsetRamp (s): voicing reaches full in this time (3
  // steps); onsetCreak: creak (score field creakOn, tract-core.js) for onsetCreakT s from the vowel onset; onsetWords:
  // only these words ('' = every vowel-initial word); onsetMedial 1: also after a voiced consonant in the phrase
  // ("carved a head"; the ramp there starts from a voicing dip to 0.3; onsetMedial 2: from 0, a glottal stop). aInit: reduction of a phrase-initial "a" (-1 = off). All 0 / -1 / '' = off.
  onsetRamp: 0,
  onsetCreak: 0,
  onsetCreakT: 0.04,
  onsetWords: '',
  onsetMedial: 0,
  aInit: -1,
  // "a" after a voiced consonant inside a phrase ("carved a head", "on a swim"; skill "/DH/ level", 2026-12-21): duration
  // factor (aMedDur; bdl 40 ms, the engine 60) and reduction (aMedRed, -1 = off). 1 / -1 = off.
  aMedDur: 1,
  aMedRed: -1,
  // Duration factor of a /d n/ right before such an "a" (docs/geckopeach-dh2-20261221.md: CMU ARCTIC 55-60 ms, the
  // engine 100-110: a long tongue-tip closure then a release, as /DH/ + vowel). 1 = off.
  aPreDN: 1,
  // The same for the other consonants right before a medial "a" (docs/geckopeach-avoiced-20261221.md; CMU ARCTIC, 160
  // tokens: /m ng/ 85 ms, the engine 110-135; /l r/ 75-90, the engine 110-120; /p t k/ 60, the engine 110-120). aPreC:
  // factor of a voiced consonant in aPreCSet (phones, space-separated) before an "a" as aPreDN's; aPreVL: factor of a
  // voiceless consonant in aPreVLSet before an unstressed "a" inside the phrase (its VOT is not changed). 1 = off.
  aPreC: 1,
  aPreCSet: 'M NG L R',
  aPreVL: 1,
  aPreVLSet: 'P T K',
  // aPreClus: factor of the /n l m r/ before the word-final /d/ of such a word ("and a", "held a"; CMU ARCTIC N+D of "and"
  // 60-79 ms aligned, the engine 130-160 with aPreDN). 1 = off. CONS_KNOBS.aPreVelLead: velum lead of a nasal in it.
  aPreClus: 1,
  // andDrop: "and" before a medial "a" (1) or any vowel-initial word (2) loses its final /d/ (CMU ARCTIC "and a": no
  // oral closure, bdl dip -11 dB, slt -2 dB; Roach 2009 ch. 14, elision); andN: factor of its /n/ then. 0, 1 = off.
  andDrop: 0,
  andN: 1,
  // andRel: factor of the release noise and transient of that /d/ (CMU ARCTIC bdl: 2-8 kHz release peak +3 dB re the
  // "a"; the man's +14 dB, the woman's +1 as slt's). 1 = off.
  andRel: 1,
  andEff: 0,
  // flapTD 1: /t d/ after a vowel or /r/ and before an unstressed vowel of the same word, or word-final before an unstressed
  // vowel-initial word, is the flap DX (US English; seven men: closure 17-45 ms). Not /t/ before "-en" ("button"). 0 = off.
  flapTD: 0,
  // viscRamp > 0: the movement to the 80 % shape (VOICE_KNOBS.visc) is a ramp in 10 steps from viscAt to this share of the vowel, not
  // one step, so the formants move through the whole vowel. 0 = off. Both: research/lessrobotic-20261222.
  viscRamp: 0,
  glideAY: 0.1, // glide start, share of the vowel, per diphthong (was 0.45, 0.45, 0.5: the glide came too late)
  glideAW: 0.05,
  glideOY: 0.35,
  glideReduce: 0, // reduction of the diphthong's end shape (was 0.2: AW ended at F2 1290 Hz, bdl 1090)
  glideRamp: 0.7, // 0: the end shape is one step at the glide start; else a ramp that reaches it at this share of the vowel
  viscOpen: 0, // times VOICE_KNOBS.visc for AA AO AH: their h-V-d 80% shape holds the /d/ transition (F2 +150 to +310 Hz)
  aaBack: 0.3, // stressed AA moves this share towards the AO shape (connected-speech AA: bdl F2 1180, slt 1480; h-V-d 1309)
  preL: 0.5, // IH EH AE before /l/ in the same word move this share towards the UH shape (tongue body only); 0 = the old vowels
  aoR: 1, // AO before /r/ ("boards", "four") moves this share towards the OW shape (bdl 477/775 Hz, slt 546/1065)
  // Vowel-to-vowel coarticulation (Ohman 1966; 2026-12-16 bandwidth work, the geckopeach skill, "Bandwidths"): the
  // tongue body is slow and heads for the next vowel of the phrase during this vowel, across the consonants between.
  // At v2vAt of the vowel the mode weights (and lips, share v2vLips) move v2v of the way to the next vowel's target.
  // 0 = off (the body holds this vowel's target until the next vowel's lead).
  v2v: 0,
  v2vAt: 0.6,
  v2vLips: 0,
  v2vMax: 3, // at most this many consonants between the two vowels
  // Consonant-to-vowel coarticulation by overlap of gestures (2026-12-22; research/round2-20261222/README.md). The tongue body is
  // shared: next to a consonant the shape modes aim between the vowel and the body position of the consonant, C, with the weight
  // w(x) = co<Place> exp(-x / coTau), x = distance from the boundary (both neighbours; time-varying activation overlap). So a short vowel
  // does not reach its target (undershoot, Lindblom 1963) and a long one does. C per place: coAlv (t d n s z l-less coronals, th dh) IH;
  // coPal (sh zh ch jh) between IH and IY; coVel (k g ng) IY next to a front vowel, else between UW and IY; coL the /l/ shape (AO); coR ER;
  // coW UW; coY IY. coLab (p b m f v): lips only, towards 0.3 cm. coLips: share of the weight of coLab, coW, coR, coPal that also acts
  // on the lips. coCarry, coAntic: factors of the preceding and the following consonant. 0 = off (a step from target to target).
  coAlv: 0,
  coPal: 0,
  coVel: 0,
  coL: 0,
  coR: 0,
  coW: 0,
  coY: 0,
  coLab: 0,
  coLips: 0,
  coTau: 0.05,
  coCarry: 1,
  coAntic: 1,
  // vowelSpaceF1, vowelSpaceF2: log F1 (log F2) of every vowel target moves away from the mean of the voice's vowels by this factor (1 = the table), by the
  // smallest change of the shape modes, and never to a constriction under vowelAreaMin cm^2 (spaceTable). Consonant shapes and the reduced vowel keep the table.
  vowelSpaceF1: 1,
  vowelSpaceF2: 1,
  vowelAreaMin: 0.15,
}
export const VOWEL_KNOB_RANGES = {
  durTable: [0, 1], durScale: [1, 2.5], durFloor: [0.03, 0.06], durUnstr: [0.5, 1.2], durFunc: [0.5, 1.2], finalLen: [1.2, 2], finalLenC: [1, 2.5], preLDur: [0.5, 1], preRDur: [0.5, 1], preNasDur: [0.5, 1], sonShift: [0, 1], durTense: [0.6, 1], schwa: [0, 1], funcSchwa: [0, 1], dhSchwa: [0, 1], aReduce: [-1, 0.8], funcIH: [-1, 0.8], onsetRamp: [0, 0.05], onsetCreak: [0, 1], onsetCreakT: [0.01, 0.08], onsetMedial: [0, 2], aInit: [-1, 0.8], aMedDur: [0.5, 1], aMedRed: [-1, 0.8], aPreDN: [0.4, 1], aPreC: [0.4, 1], aPreVL: [0.4, 1], aPreClus: [0.3, 1], andDrop: [0, 3], andN: [0.5, 2.5], andRel: [0, 1], andEff: [-8, 0], reduceSchwa: [0, 1], reduceFuncStressed: [0, 0.8], erReduce: [0, 1],
  glideAY: [0.05, 0.6], glideAW: [0.05, 0.6], glideOY: [0.05, 0.6], glideReduce: [0, 0.4], glideRamp: [0, 1], viscOpen: [0, 1], aaBack: [0, 1], aoR: [0, 1], preL: [0, 1],
  v2v: [0, 0.6], v2vAt: [0.3, 0.9], v2vLips: [0, 1], v2vMax: [1, 4],
  coAlv: [0, 0.8], coPal: [0, 0.8], coVel: [0, 0.8], coL: [0, 0.8], coR: [0, 0.8], coW: [0, 0.8], coY: [0, 0.8], coLab: [0, 0.8], coLips: [0, 1], coTau: [0.02, 0.12], coCarry: [0, 1.5], coAntic: [0, 1.5], vowelSpaceF1: [0.8, 1.8], vowelSpaceF2: [0.8, 1.6], vowelAreaMin: [0.1, 0.4],
  flapTD: [0, 1], viscRamp: [0, 0.9],
}
const VK = VOWEL_KNOBS
// Speech rate and timing structure (2026-12-21; record docs/geckopeach-rate-20261221.md, the geckopeach skill, "Speech
// rate"). All 1 = off (the rules before). Factors on the planned segment durations: vStress a stressed content-word vowel
// that is not the phrase's last, vWeak an unstressed or function-word vowel that is not the last, cons a consonant before
// the phrase's last vowel, final the last vowel and the consonants after it (phrase-final syllable), pause the pause after a
// phrase. The VOT part of a voiceless stop keeps its length. rate: as plan() opts.rate (all segments and the VOT).
// artSpeed: times every articulator's natural frequency (articulators.js OMEGA, Articulators.speed), sent as a score event
// at time 0, so a voice plan can set it (render-time knobs are not reached by voices.js plan). artSpeedC: the same for the
// consonant articulators only (lips, tongue tip and body constrictions, velum), not the vowel modes q0-q3.
// Articulator speed that follows the phone time (2026-12-22; research/round2-20261222/README.md): speed = artSpeed * f,
// ln f = artRateK ln(reference time / phone time) + artLocalK ln(artLocalMs / phone time), smoothed over +-artSmooth s (raised cosine), f limited to
// artMin .. artMax. Reference time: the rule's own time of this phone in this context at the rate artRefRate (0: the voice's `rate`), so at the
// own rate f is exactly 1. artLocalK also makes the short phones of the own rate faster than the long ones. The leads of the planner that
// come from the articulator dynamics are divided by f; the fixed leads (body, lips, velum, closureLead...) by f^artLeads (1: fast speech is the slow speech with a faster clock). artRateK 0 and artLocalK 0 = off.
export const RATE_KNOBS = { rate: 1, vStress: 1, vWeak: 1, cons: 1, final: 1, pause: 1, artSpeed: 1, artSpeedC: 1, artRateK: 0, artLocalK: 0, artLocalMs: 100, artRefRate: 0, artSmooth: 0.08, artMin: 0.7, artMax: 1.7, artLeads: 1 }
export const RATE_KNOB_RANGES = { artRateK: [0, 1.5], artLocalK: [0, 1], artLocalMs: [50, 200], artRefRate: [0, 1.5], artSmooth: [0.02, 0.2], artMin: [0.5, 1], artMax: [1, 2], artLeads: [0, 1], rate: [0.8, 1.5], vStress: [0.5, 1.2], vWeak: [0.5, 1.2], cons: [0.6, 1.2], final: [0.7, 1.5], pause: [0.3, 1.5], artSpeed: [0.8, 1.6], artSpeedC: [0.8, 1.6] }
const RK = RATE_KNOBS
// Speed factor over time for segments [{ t0, t1, ref }] (ref: reference time, s): a function of t. art: the RATE_KNOBS art* values.
export function speedCurve(segs, art) {
  const W = Math.max(0.005, art.artSmooth)
  const S = segs.map((s) => {
    const d = Math.max(0.01, s.t1 - s.t0)
    return { t0: s.t0, t1: s.t1, l: art.artRateK * Math.log(s.ref / d) + art.artLocalK * Math.log(art.artLocalMs / 1000 / d) }
  })
  // Integral of the raised-cosine window (1 + cos(pi u / W)) / 2W from -W to u.
  const I = (u) => (u <= -W ? 0 : u >= W ? 1 : 0.5 + u / (2 * W) + Math.sin((Math.PI * u) / W) / (2 * Math.PI))
  return (t) => {
    let l = 0
    for (const s of S) if (s.t1 > t - W && s.t0 < t + W) l += s.l * (I(s.t1 - t) - I(s.t0 - t)) // pauses count as 0 (the reference speed)
    return Math.min(art.artMax, Math.max(art.artMin, Math.exp(l)))
  }
}
// Score events of the speed factor, every 10 ms where it changes. base: artSpeed.
export function speedEvents(segs, art, end) {
  const f = speedCurve(segs, art)
  const out = []
  let last = 1
  for (let t = 0; t < end; t += 0.01) {
    const x = f(t)
    if (Math.abs(x - last) > 0.002) out.push({ t, pri: 0, speed: art.artSpeed * (last = x) })
  }
  return out
}
const TENSE = new Set(['IY', 'EY', 'AE', 'AA', 'AO', 'OW', 'UW', 'ER', 'AY', 'AW', 'OY'])
const OPEN_BACK = new Set(['AA', 'AO', 'AH'])
// Median vowel durations (ms) in CMU ARCTIC bdl, not phrase-final: [stressed content word, unstressed content word,
// function word]. null: too few tokens (under 6); the planner then takes the stressed value times the class median
// ratio (0.45 unstressed, 0.45 function word).
export const VOWEL_MS = {
  IY: [110, 90, 90], IH: [50, 50, 50], EY: [120, null, 100], EH: [80, null, 60], AE: [140, null, 40], AA: [120, null, 30],
  AO: [120, 105, 30], OW: [130, 100, 120], UH: [60, null, 50], UW: [120, 60, 50], AH: [70, 40, 40], ER: [130, 90, 75],
  AY: [130, 130, 120], AW: [160, null, 115], OY: [190, null, null], AX: [40, 40, 40],
}
function tableDur(v, stress, func) {
  const row = VOWEL_MS[v] || VOWEL_MS.AH
  const k = func ? 2 : stress === 0 ? 1 : 0
  const ms = row[k] ?? row[0] * 0.45
  return Math.max(VK.durFloor, ms / 1000) * VK.durScale * (k === 2 ? VK.durFunc : k === 1 ? VK.durUnstr : 1)
}
const LEAD_VELUM = 0.07
const PAUSE = { ',': 0.2, '.': 0.38, '!': 0.38, '?': 0.38 }

// Vowel shape targets from the trained table, with reduction towards neutral.
// key: 'p' (steady state), 'p20' or 'p80' (shape at 20% or 80% of the vowel).
// schwa: reduce towards the reduced-vowel shape (VOWEL_KNOBS.schwa) instead of the neutral tube.
export function vowelTargets(table, v, reduce = 0, key = 'p', schwa = false) {
  if (v === 'AX') return vowelTargets(table, 'AH', Math.max(0.5, reduce), key, schwa)
  const row = table[v] || table.AH
  const p = row[key] || row.p
  const k = 1 - reduce
  const z = schwa ? schwaShape(table, schwa === true ? VK.schwa : schwa) : [0, 0, 0, 0, NEUTRAL.lipAp, NEUTRAL.lipLen]
  return {
    q0: p[0] * k + z[0] * reduce,
    q1: p[1] * k + z[1] * reduce,
    q2: p[2] * k + z[2] * reduce,
    q3: p[3] * k + z[3] * reduce,
    lipAp: p[4] * k + z[4] * reduce,
    lipLen: p[5] * k + z[5] * reduce,
  }
}
// Reduced-vowel target: the neutral tube moved VOWEL_KNOBS.schwa of the way to the mean of the trained IH and UW
// shapes (man 458/1559/2509 Hz, woman 526/1807/2867). The neutral tube has F1 571 Hz (man): reduction towards it
// RAISED F1 of unstressed IY and UW, while CMU ARCTIC bdl's reduced vowels have a low F1 (AH0 441/1500, UW0 344/1504).
function schwaShape(table, w = VK.schwa) {
  const T = table[BASE] || table // not the enlarged vowel space (VOWEL_KNOBS.vowelSpaceF1)
  const a = (T.IH || T.AH).p
  const b = (T.UW || T.AH).p
  const n = [0, 0, 0, 0, NEUTRAL.lipAp, NEUTRAL.lipLen]
  return n.map((x, i) => x + ((a[i] + b[i]) / 2 - x) * w)
}

// The vowel table with the space enlarged (VOWEL_KNOBS vowelSpaceF1, vowelSpaceF2): log F1 and log F2 of every vowel move away from the mean of the voice's
// monophthongs by these factors. The shape modes change by the smallest amount that gives the new formants in the voice's own tract (closed form, transfer.js).
// No vowel gets a constriction under vowelAreaMin (or under its own area, if that is smaller): there it stops on the way. Calculated once per setting.
const BASE = Symbol('table')
const spaced = new WeakMap()
function spaceTable(table, voice) {
  const k = [VK.vowelSpaceF1, VK.vowelSpaceF2]
  if (k[0] === 1 && k[1] === 1) return table
  const key = [...k, VK.vowelAreaMin, voice.tractCm, voice.pharynx, voice.geometry].join()
  const c = spaced.get(table)
  if (c && c.key === key) return c.t
  const geom = geometryOf(voice)
  const n = sectionsFor(geom?.tractCm ?? voice.tractCm, 48000)
  const areas = (p) => diametersToAreas(shapeDiameters({ ...NEUTRAL, q0: p[0], q1: p[1], q2: p[2], q3: p[3], lipAp: p[4], lipLen: p[5] }, n, undefined, geom))
  const logF = (p) => formantsCPU(areas(p), 48000, 2, { ...DEFAULTS, geom }).slice(0, 2).map(Math.log)
  const minA = (p) => Math.min(...areas(p).slice(Math.round(n * 0.18))) // above the larynx tube
  const rows = Object.entries(table).filter(([, r]) => r && r.p)
  const mono = rows.filter(([v]) => !(v in DIPHTHONGS) && v !== 'ER').map(([, r]) => logF(r.p))
  const mean = [0, 1].map((j) => mono.reduce((a, f) => a + f[j], 0) / mono.length)
  const solve = (p) => {
    const f0 = logF(p)
    const goal = f0.map((f, j) => mean[j] + k[j] * (f - mean[j]))
    const x = [...p]
    for (let it = 0; it < 4; it++) {
      const f = logF(x)
      const r = [goal[0] - f[0], goal[1] - f[1]]
      if (Math.hypot(...r) < 0.003) break
      const J = [0, 1, 2, 3].map((m) => {
        const y = [...x]
        y[m] += 0.02
        const g = logF(y)
        return [(g[0] - f[0]) / 0.02, (g[1] - f[1]) / 0.02]
      })
      // Smallest change: dq = J' (J J' + 0.002 I)^-1 r
      let a = 0.002, b = 0, d = 0.002
      for (const g of J) (a += g[0] * g[0]), (b += g[0] * g[1]), (d += g[1] * g[1])
      const det = a * d - b * b
      const u = [(d * r[0] - b * r[1]) / det, (a * r[1] - b * r[0]) / det]
      const dq = J.map((g) => g[0] * u[0] + g[1] * u[1])
      const s = Math.min(1, 0.2 / Math.max(1e-9, ...dq.map(Math.abs)))
      for (let m = 0; m < 4; m++) x[m] += s * dq[m]
    }
    const lim = Math.min(VK.vowelAreaMin, minA(p))
    let lo = 0, hi = 1
    const at = (h) => p.map((v, m) => v + h * (x[m] - v))
    if (minA(x) >= lim) lo = 1
    else for (let i = 0; i < 8; i++) minA(at((lo + hi) / 2)) >= lim ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2)
    return at(lo)
  }
  const t = { [BASE]: table }
  for (const [v, r] of rows) {
    const q = solve(r.p)
    const move = (o) => o && o.map((x, m) => x + q[m] - r.p[m]) // onset and offset shapes of a monophthong move with its centre
    t[v] = { ...r, p: q, ...(v in DIPHTHONGS ? { p20: r.p20 && solve(r.p20), p80: r.p80 && solve(r.p80) } : { p20: move(r.p20), p80: move(r.p80) }) }
  }
  spaced.set(table, { key, t })
  return t
}

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]))
const Q = ['q0', 'q1', 'q2', 'q3']
const LIPS = ['lipAp', 'lipLen']

// Shape between the steady state and the 80% shape: share x of the way.
// The /w/ release ramp before a vowel (GESTURE_KNOBS wRamp, wRelease): start time and length, or null.
function wRampOf(s) {
  if (!(GK.wRamp > 0) || s.p !== 'W' || !s.next || !s.next.isV) return null
  const e = AK.wOff !== 0 ? Math.min((0.9 - GK.wRelease) * s.dur, (AK.wOff * reachTime(OMEGA.lipAp, 0.5)) / s.sp1) : 0 // APPROX_KNOBS.wOff
  return { t: s.t1 - GK.wRelease * s.dur - e, dur: GK.wRamp }
}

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
// pros: optional prosody (plan() opts.prosody); pros.dur[k] replaces the rule duration of segment k.
function segmentsOf(phrases, rate, table, pros = null) {
  const segs = []
  for (let pi = 0; pi < phrases.length; pi++) {
    const ph = phrases[pi]
    const all = []
    ph.words.forEach((w, wi) => w.phones.forEach((p, k) => all.push({ ...p, word: w, wi, first: k === 0 })))
    // andDrop (VOWEL_KNOBS; skill "Weak a"): the final /d/ of "and" is left out before a medial "a" (1) or before any
    // vowel-initial word (2) inside the phrase; the /n/ then takes the factor andN in place of aPreDN. 3: the /d/ before a
    // medial "a" becomes the flap DX (no burst, 25 ms).
    if (VK.andDrop > 0) for (let i = all.length - 2; i > 0; i--) {
      const s = all[i], n = all[i + 1]
      if (s.p !== 'D' || all[i - 1].p !== 'N' || s.word.text.toLowerCase() !== 'and' || n.wi === s.wi) continue
      if (VK.andDrop === 3 ? aMed(n, s) && (s.p = 'DX') : VK.andDrop === 1 ? aMed(n, s) : VOWELS.has(n.p)) VK.andDrop !== 3 && (all.splice(i, 1), (all[i - 1].dDrop = true))
    }
    if (VK.flapTD > 0) for (let i = 1; i < all.length - 1; i++) {
      const s = all[i], b = all[i - 1], n = all[i + 1]
      if ((s.p !== 'T' && s.p !== 'D') || s.first || !(VOWELS.has(b.p) || b.p === 'R') || !VOWELS.has(n.p)) continue
      if (n.stress !== 0 && !(n.wi !== s.wi && n.word.func)) continue
      if (s.p === 'T' && n.wi === s.wi && n.p === 'AH' && all[i + 2]?.p === 'N' && all[i + 2].wi === s.wi) continue
      s.p = 'DX'
    }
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
        if (VK.durTable > 0) d = Math.exp((1 - VK.durTable) * Math.log(d) + VK.durTable * Math.log(tableDur(s.p, s.stress, s.word.func)))
        if (VK.aMedDur !== 1 && aMed(s, all[i - 1])) d *= VK.aMedDur
        if (i === lastV) d *= VK.finalLen
        if (s.stress > 0 && !s.word.func) {
          if (TENSE.has(s.p)) d *= VK.durTense
          const nx = all[i + 1]
          const f = !nx || nx.wi !== s.wi ? 1 : nx.p === 'L' ? VK.preLDur : nx.p === 'R' ? VK.preRDur : CONS[nx.p]?.manner === 'nasal' ? VK.preNasDur : 1
          if (f !== 1) {
            nx.sonGive = d * (1 - f) * VK.sonShift
            d *= f
          }
        }
        // Consonant cue: a vowel is shorter before a voiceless obstruent in its
        // syllable (Klatt 1979; 'cap' vs 'cab'). Owned by the consonant work.
        const nc = all[i + 1] && CONS[all[i + 1].p]
        if (nc && !nc.voiced && ['stop', 'affr', 'fric'].includes(nc.manner) && all[i + 1].wi === s.wi) d *= K.preVoiceless
      } else {
        const prevC = i > 0 && !VOWELS.has(all[i - 1].p)
        const nextC = i + 1 < all.length && !VOWELS.has(all[i + 1].p)
        if (prevC || nextC) d *= 0.82
        // Consonants after the phrase's last vowel lengthen too (Klatt 1979 rule 2: the final syllable's vowel and
        // the consonants up to the boundary).
        if (i > lastV && lastV >= 0) d *= VK.finalLenC
        if (CONS[s.p]?.manner === 'fric') d *= K.fricDur
        if (CONS[s.p]?.manner === 'affr') d *= K.affrDur
        if (CONS[s.p]?.glide) d *= GK.glideDur
        if (s.p === 'L') d *= GK.lDur
        if (CONS[s.p]?.manner === 'stop' && !CONS[s.p].flap) d *= K.stopDur
        if (CONS[s.p]?.manner === 'nasal') d *= K.nasDur
        if (s.p === 'HH') d *= K.hDur
        if (s.p === 'DH') d = Math.max(d, K.dhMin)
        if (s.dDrop) d *= VK.andN
        else if (VK.aPreDN !== 1 && (s.p === 'D' || s.p === 'N') && all[i + 1] && aMed(all[i + 1], s)) d *= VK.aPreDN
        if (VK.aPreC !== 1 && all[i + 1] && aMed(all[i + 1], s) && VK.aPreCSet.split(' ').includes(s.p)) d *= VK.aPreC
        if (VK.aPreClus !== 1 && ['N', 'L', 'M', 'R'].includes(s.p) && all[i + 1] && all[i + 1].p === 'D' && all[i + 1].wi === s.wi && all[i + 2] && aMed(all[i + 2], all[i + 1])) d *= VK.aPreClus
        if (K.aPreVelLead > 0 && CONS[s.p]?.manner === 'nasal') {
          let k = i + 1
          while (all[k] && all[k].wi === s.wi) k++
          if (all[k] && aMed(all[k], all[k - 1])) s.preA = true
        }
        if (VK.aPreVL !== 1 && all[i + 1] && aAfter(all[i + 1], s) && !CONS[s.p]?.voiced && VK.aPreVLSet.split(' ').includes(s.p)) d *= VK.aPreVL
        if (s.sonGive) d += s.sonGive // time from the vowel before (VOWEL_KNOBS.sonShift)
        // VOT goes on the time line: an onset voiceless stop gets its aspiration added to its own duration,
        // and the release moves that much earlier. Taken out of the vowel, a 65 ms VOT left "canoe" 8% voiced
        // (docs/geckopeach-comprehension-20261215.md, finding 3). Aligners count aspiration in the stop too.
        const c = CONS[s.p]
        const nx = all[i + 1]
        // votCR > 0: also before /r l w y/ and a vowel in the word; the liquid is devoiced (CMU ARCTIC /pr tr kr/ VOT
        // 35-62 ms; the engine's 10-25 with none; "truck" heard as "rock"; skill: "Stop releases").
        const liq = K.votCR > 0 && c && nx && ['R', 'L', 'W', 'Y'].includes(nx.p) && nx.wi === s.wi && all[i + 2] && VOWELS.has(all[i + 2].p)
        if (c && c.manner === 'stop' && !c.voiced && nx && (VOWELS.has(nx.p) || liq)) {
          const vn = liq ? all[i + 2] : nx
          const aspirated = (s.first || vn.stress === 1) && !(i > 0 && all[i - 1].p === 'S')
          // Longer the further back the closure (Lisker and Abramson 1964: /p t k/ 58, 70, 80 ms; CMU ARCTIC
          // word-initial /p t k/ 25-32, 45-47, 50-55 ms by tools/obstruents.py).
          s.vot = (aspirated ? K.vot : K.votShort) * (VOT_PLACE[c.place] || 1) * (liq ? K.votCR : 1)
          d += s.vot
        }
      }
      const rf = isV ? (i === lastV ? RK.final : s.stress > 0 && !s.word.func ? RK.vStress : RK.vWeak) : i > lastV && lastV >= 0 ? RK.final : RK.cons
      if (rf !== 1) d = s.vot ? (d - s.vot) * rf + s.vot : d * rf
      if (s.vot) s.vot /= rate
      let dur = d / rate
      const ref = d / (RK.artRefRate || RK.rate) // reference time of the articulator speed (RATE_KNOBS.artRateK)
      const pd = pros && pros.dur ? pros.dur[segs.length] : null
      if (pd != null && pd > 0) {
        // Teacher duration (s): the VOT keeps its rule length, at most half the segment.
        if (s.vot) s.vot = Math.min(s.vot, 0.5 * pd)
        dur = pd
      }
      segs.push({ ...s, isV, dur, ref, phrase: pi, end: i === all.length - 1 ? ph.end : null })
    })
  }
  for (let i = 0; i < segs.length; i++) {
    segs[i].prev = segs[i - 1]
    segs[i].next = segs[i + 1]
  }
  return segs
}

// opts.prosody (optional; absent = the rules, unchanged): prosody from a teacher (tools/kokoro-prosody.py), per
// segment k of the flattened phone list (the order of textToPhrases):
//   dur:    [s]   segment durations (replace the rule durations; null = rule)
//   pause:  [s]   pause after a phrase-final segment (replaces PAUSE; null = rule)
//   breaks: [k]   phrase breaks (as a comma) after word-final segments k, where the teacher paused in a phrase
//   f0:     { tt: [[t0, t1] per segment, teacher seconds], t: [teacher s], hz: [Hz, 0 = unvoiced], range: 1 }
//           replaces the rule contour: mapped segment by segment onto this plan's times, unvoiced gaps bridged,
//           shifted so its voiced median equals the rule contour's median (the shape is kept, the level is the
//           voice's), excursions in semitones times range
//   effort: [dB]  per vowel segment: the syllable's vocal effort re an accented syllable (replaces the rule's E)
// Record: docs/geckopeach-text-to-control-20261215.md, section 9; the geckopeach skill, "Prosody from a teacher".
// Per-voice articulation knobs (voices.js `plan`: {GESTURE_KNOBS: {...}, CONS_KNOBS: {...}}): set for the duration of
// one plan and restored, so a voice can keep a gesture another voice changed (skill: "Consonants after the plateau").
// Only knobs the planner reads take effect this way (not those tract-core.js reads at render time).
// Shared tables that a voice's `values` may set for one plan (voice-values.js).
const VALUE_TABLES = { CONS, GESTURE_KNOBS: GK, CONS_KNOBS: K, VOWEL_KNOBS: VK, VOICE_KNOBS: V, LIQUID_KNOBS, APPROX_KNOBS, RATE_KNOBS, DUR, VOWEL_MS, OMEGA, PLACE }
export function plan(phrases, voice, table, opts = {}) {
  return withValues(voice, VALUE_TABLES, () => planVoice(phrases, voice, table, opts))
}
// Accent k of n is a weak one of the alternating pattern (VOICE_KNOBS.accentAlt): every second accent back from the last, never the first.
const altWeak = (n, k) => k > 0 && k < n - 1 && (n - 1 - k) % 2 === 1
function planVoice(phrases, voice, table, opts) {
  const ov = voice && voice.plan
  if (!ov) return planRules(phrases, voice, table, opts)
  const tabs = { GESTURE_KNOBS: GK, CONS_KNOBS: K, VOWEL_KNOBS: VK, VOICE_KNOBS: V, LIQUID_KNOBS, APPROX_KNOBS, RATE_KNOBS }
  const saved = []
  for (const [t, o] of Object.entries(ov)) for (const [k, v] of Object.entries(o)) { saved.push([tabs[t], k, tabs[t][k]]); tabs[t][k] = v }
  try {
    return planRules(phrases, voice, table, opts)
  } finally {
    for (const [t, k, v] of saved.reverse()) t[k] = v
  }
}
function planRules(phrases, voice, table, opts = {}) {
  const rate = (opts.rate || 1) * RK.rate
  const pros = opts.prosody || null
  if (pros && pros.breaks && pros.breaks.length) phrases = splitPhrases(phrases, pros.breaks)
  const base = voice.f0 * (opts.pitch || 1)
  const fs = voice.fricScale || 1
  const asp = voice.aspiration * V.breathiness
  const ev = []
  const add = (t, pri, o) => ev.push({ t: Math.max(0, t), pri, ...o })
  const segs = segmentsOf(phrases, rate, table, pros)
  const baseTable = table // consonant shapes
  table = spaceTable(table, voice)
  let t = 0.06
  // Start with the lips set for the first vowel: from nearly closed lips
  // (0.5 cm), an initial /s/ came out 16 dB weaker than a final one.
  const firstV = segs.find((s) => s.isV)
  const lips0 = firstV ? pick(vowelTargets(table, DIPHTHONGS[firstV.p]?.[0] || firstV.p), LIPS) : { lipAp: 0.5 }
  // A phrase-initial stop, nasal or fricative leads by initLead (0.06 s: from 0 here, as after a pause), so the
  // sound starts from the closure or constriction, not from an open tract.
  add(0, 0, { a: { ...NEUTRAL, ...lips0 }, s: { lung: 0, voicing: 0, aspiration: 0, abduct: 0, fricGain: 0, Rd: voice.Rd }, f0: base })
  add(0.01, 0, { s: { lung: 1 } })
  if (RK.artSpeed !== 1 || RK.artSpeedC !== 1) add(0, 0, { speed: RK.artSpeed, speedC: RK.artSpeedC })
  // Timing pass.
  for (const s of segs) {
    s.t0 = t
    t += s.dur
    s.t1 = t
    if (s.end) {
      const pp = pros && pros.pause ? pros.pause[segs.indexOf(s)] : null
      t += pp != null ? pp : RK.pause !== 1 ? (PAUSE[s.end] || 0.3) * RK.pause : PAUSE[s.end] || 0.3
    }
  }
  // Local articulator speed (RATE_KNOBS artRateK, artLocalK): sp0 at the segment's start, sp1 at its end; exactly 1 when off.
  const artOn = RK.artRateK !== 0 || RK.artLocalK !== 0
  const fAt = artOn ? speedCurve(segs, RK) : null
  for (const s of segs) {
    s.sp0 = fAt ? fAt(s.t0) : 1
    s.sp1 = fAt ? fAt(s.t1) : 1
    s.k0 = fAt ? Math.pow(s.sp0, -RK.artLeads) : 1 // factor on the fixed leads before t0 and before t1
    s.k1 = fAt ? Math.pow(s.sp1, -RK.artLeads) : 1
  }
  if (artOn) for (const e of speedEvents(segs, RK, t + 0.1)) ev.push(e)
  const halfT = (om, f) => reachTime(om, 0.5) / f
  // Consonant-to-vowel overlap (VOWEL_KNOBS co*): vowels whose mode (and lip) events are resampled after the loop.
  const coOn = VK.coAlv > 0 || VK.coPal > 0 || VK.coVel > 0 || VK.coL > 0 || VK.coR > 0 || VK.coW > 0 || VK.coY > 0 || VK.coLab > 0
  const coV = []
  // The lip setting each segment releases to: the next vowel's.
  const nextVowel = (s) => {
    for (let n = s.next; n; n = n.next) if (n.isV) return n
    return null
  }
  // Reduction of a vowel: unstressed (content or function word), a stressed function word, CMUdict's schwa.
  const redOf = (s) => {
    let r = s.stress === 0 ? (s.word.func ? V.reduceFunc : V.reduceUnstressed) : s.word.func ? VK.reduceFuncStressed : 0
    if (s.stress === 0 && (s.p === 'AH' || s.p === 'AX')) r = Math.max(r, VK.reduceSchwa)
    if (s.p === 'ER') r *= VK.erReduce
    if (VK.aReduce >= 0 && s.stress === 0 && s.word.func && s.word.text.toLowerCase() === 'a') r = VK.aReduce
    if (VK.funcIH >= 0 && s.stress === 0 && s.word.func && s.p === 'IH') r = VK.funcIH
    if (VK.aMedRed >= 0 && s.prev && s.prev.phrase === s.phrase && aMed(s, s.prev)) r = VK.aMedRed
    if (VK.aInit >= 0 && s.stress === 0 && s.word.func && s.word.text.toLowerCase() === 'a' && (!s.prev || s.prev.phrase !== s.phrase)) r = VK.aInit
    return r
  }
  const lipsFor = (v) => (v ? pick(vowelTargets(table, DIPHTHONGS[v.p]?.[0] || v.p, v.stress === 0 ? (VK.schwa > 0 ? redOf(v) : 0.35) : 0, 'p', true), LIPS) : { lipAp: 0.6, lipLen: 0.06 })

  for (const s of segs) {
    const { t0, t1 } = s
    add(t0, 5, { label: s.p })
    if (s.isV) {
      const red = redOf(s)
      const traj = !DIPHTHONGS[s.p] || table[s.p]?.p80
      const [a, b] = traj ? [s.p, null] : DIPHTHONGS[s.p]
      const g = { AY: VK.glideAY, AW: VK.glideAW, OY: VK.glideOY }[s.p] ?? DIPHTHONGS[s.p]?.[2]
      // Allophones measured in connected speech (bdl, slt): AA further back than in h-V-d words, AO before /r/ closer.
      // preL: a vowel before /l/ in its word takes part of the dark /l/'s tongue body (towards UH; AO raised F1 by 60-150 Hz) for its
      // whole length (bdl EH before /l/ F2 1458/1421/1341 Hz at 20/50/80%, elsewhere 1630; the engine had 1751 both
      // ways, slt's EY before /l/: "well" heard as "rail", "whale"; skill: "Word-final stops").
      const preL = VK.preL > 0 && s.next?.p === 'L' && s.next.word === s.word && PRE_L.has(a)
      const other = a === 'AA' && VK.aaBack > 0 ? ['AO', VK.aaBack] : a === 'AO' && s.next?.p === 'R' && VK.aoR > 0 ? ['OW', VK.aoR] : preL ? ['UH', VK.preL] : null
      const fs = !(s.word.func && s.stress === 0) ? 0 : VK.dhSchwa > 0 && s.prev?.p === 'DH' && s.prev.word === s.word ? VK.dhSchwa : VK.funcSchwa
      const sw = fs > 0 ? fs : true
      const shape = (key) => {
        const x = vowelTargets(table, a, red, key, sw)
        if (!other) return x
        const y = towards(x, vowelTargets(table, other[0], red, 'p', true), other[1])
        // preL moves the tongue body only: UH's lip rounding lowered F3 and made "help" "earths", "well" "whirl".
        return preL ? { ...y, lipAp: x.lipAp, lipLen: x.lipLen } : y
      }
      const tgt = shape('p')
      // The body leads; after /h/ the tract takes the vowel during the /h/.
      let lead = LEAD_BODY * s.k0
      if (s.prev && s.prev.p === 'HH') lead = s.prev.dur + (!s.prev.prev || s.prev.prev.phrase !== s.prev.phrase ? K.hLead : 0)
      else if (s.prev && !s.prev.isV && CONS[s.prev.p]?.manner === 'approx') lead = Math.min(lead, s.prev.dur * (CONS[s.prev.p].glide ? GK.glideVowelLead : 0.4))
      // After a coronal with its own body shape (corBody) the body holds it to the release.
      else if (GK.corBody > 0 && s.prev && COR.has(s.prev.p) && s.prev.phrase === s.phrase) lead = (s.prev.vot || 0) + (GK.relLead > 0 ? 0 : -0.01)
      // After a back-vowel velar the body holds its raised shape to the release (velarShape), or the pinch is gone.
      else if (s.prev && CONS[s.prev.p]?.place === 'velar' && !FRONT.has(s.p) && GK.velarRelax > 0) lead = 0.01
      const mk = s.prev && !s.prev.isV && CONS[s.prev.p]?.manner === 'approx' ? AK[s.prev.p.toLowerCase() + 'Modes'] : 0
      if (mk !== 0) lead = Math.max(0, Math.min(0.9 * s.prev.dur, lead + mk * halfT(OMEGA.q0 * V.vowelSpeed, s.sp0)))
      const mark = ev.length
      add(t0 - lead, 1, { a: pick(tgt, Q) })
      // Lips: not before a labial consonant releases them.
      const labialBefore = s.prev && !s.prev.isV && ['labial', 'labiodental'].includes(CONS[s.prev.p]?.place)
      const wr = s.prev && wRampOf(s.prev)
      add(wr ? Math.max(t0, wr.t + wr.dur) : labialBefore ? t0 : t0 - LEAD_LIPS * s.k0, 1, { a: pick(tgt, LIPS) })
      if (b) {
        const end = vowelTargets(table, b, Math.max(red, VK.glideReduce), 'p', true)
        // glideRamp > 0: the target moves in 10 even steps from the glide start to glideRamp of the vowel, so the
        // formants glide at a near-constant rate (bdl's AY and AW); a single step gives an S-shaped jump.
        if (VK.glideRamp > g) for (let j = 1; j <= 10; j++) add(t0 + (g + ((VK.glideRamp - g) * (j - 1)) / 10) * s.dur, 1, { a: towards(tgt, end, j / 10) })
        else add(t0 + g * s.dur, 1, { a: end })
      } else if (traj && table[s.p]?.p80 && V.visc > 0) {
        // Vowel-inherent spectral change (Hillenbrand 1995: formants at 20%
        // and 80% of the vowel differ, most in /eI oU/ and the lax vowels).
        const end = towards(tgt, shape('p80'), V.visc * (OPEN_BACK.has(s.p) ? VK.viscOpen : 1))
        if (VK.viscRamp > V.viscAt) for (let j = 1; j <= 10; j++) add(t0 + (V.viscAt + ((VK.viscRamp - V.viscAt) * (j - 1)) / 10) * s.dur, 1, { a: pick(towards(tgt, end, j / 10), Q) })
        else add(t0 + V.viscAt * s.dur, 1, { a: pick(end, Q) })
        // Not the lips when a labial follows: in a short vowel this event came after the consonant's lip
        // gesture and undid it (/v/ in "the vase" never narrowed; found by tools/obstruents.py, 2026-12-15).
        const labialAfter = s.next && !s.next.isV && ['labial', 'labiodental'].includes(CONS[s.next.p]?.place)
        if (!labialAfter) add(t0 + V.viscAt * s.dur, 1, { a: pick(end, LIPS) })
      }
      if (VK.v2v > 0 && !b) {
        // Next vowel of the phrase across at most v2vMax consonants.
        let nv = s.next
        let nc = 0
        let velar = false
        while (nv && !nv.isV && nv.phrase === s.phrase) {
          // A velar sets the mode weights itself (velarShape): no v2v event may come after it.
          if (CONS[nv.p]?.place === 'velar') velar = true
          nv = nv.next
          nc++
        }
        if (!velar && nv && nv.isV && nv.phrase === s.phrase && nc >= 1 && nc <= VK.v2vMax) {
          const here = traj && table[s.p]?.p80 && V.visc > 0 ? towards(tgt, shape('p80'), V.visc * (OPEN_BACK.has(s.p) ? VK.viscOpen : 1)) : tgt
          const there = vowelTargets(table, DIPHTHONGS[nv.p]?.[0] || nv.p, redOf(nv), 'p', true)
          const at = Math.min(t0 + Math.max(VK.v2vAt, V.viscAt + 0.05, VK.viscRamp > V.viscAt ? VK.viscRamp : 0) * s.dur, t1 - 0.04) // before an /l r/ body event
          add(at, 1, { a: pick(towards(here, there, VK.v2v), Q) })
          const labialAfter = s.next && !s.next.isV && ['labial', 'labiodental'].includes(CONS[s.next.p]?.place)
          if (VK.v2vLips > 0 && !labialAfter) add(at, 1, { a: pick(towards(here, there, VK.v2v * VK.v2vLips), LIPS) })
        }
      }
      if (coOn) coV.push({ s, lead, i0: mark, i1: ev.length })
      // Vowel onset of a vowel-initial word after silence (VOWEL_KNOBS onsetRamp, onsetCreak; off by default).
      const pInit = !s.prev || s.prev.phrase !== s.phrase
      const onset = (VK.onsetRamp > 0 || VK.onsetCreak > 0) && (!s.prev || s.prev.word !== s.word) &&
        (!VK.onsetWords || VK.onsetWords.split(',').includes(s.word.text.toLowerCase())) &&
        (pInit || (VK.onsetMedial > 0 && !s.prev.isV && !!CONS[s.prev.p]?.voiced))
      if (onset && VK.onsetRamp > 0) {
        // After silence from 0; inside a phrase (onsetMedial) the voicing dips to 0.3 (onsetMedial 1) or 0 (2: a glottal stop).
        const rt = Math.min(VK.onsetRamp, 0.5 * s.dur)
        add(t0, 1, { s: { voicing: pInit || VK.onsetMedial < 2 ? 0.3 : 0, aspiration: asp, fricGain: 0 } })
        add(t0 + rt / 2, 1, { s: { voicing: 0.65 } })
        add(t0 + rt, 1, { s: { voicing: 1 } })
      } else add(t0, 1, { s: { voicing: 1, aspiration: asp, fricGain: 0 } })
      if (onset && VK.onsetCreak > 0) {
        add(t0 - 0.005, 1, { s: { creakOn: VK.onsetCreak } })
        add(t0 + Math.min(VK.onsetCreakT, 0.6 * s.dur), 1, { s: { creakOn: 0 } })
      }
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
    // /t d/ release noise has its own peak gain: through the /s/ peak (+12 dB at 3.8 kHz) it was 8-12 dB over CMU
    // ARCTIC bdl at 2.5-7 kHz (skill: "Stops").
    if (s.p === 'F') Object.assign(spec, { fricFreq: K.fCornerHz * fs, pkHz: K.fPk * fs, pkDb: K.fPkDb, lpHz: K.fLp * fs })
    if ((s.p === 'S' || s.p === 'Z') && K.sibExp !== 1) spec.pkHz = K.alvPk * Math.pow(fs, K.sibExp)
    if (c.manner === 'stop' && c.place === 'alveolar') Object.assign(spec, { pkHz: K.alvStopPk * fs, pkDb: K.alvStopPkDb, lpHz: K.alvStopLp * fs })
    // /k g/ next to a front vowel: the burst peaks higher (bdl 2.5-3 kHz) than next to a back vowel (skill: "Stops").
    if (c.manner === 'stop' && frontVelar(c, s)) Object.assign(spec, { pkHz: K.velFrontPk * fs, pkDb: K.velFrontPkDb, lpHz: K.velFrontLp * fs })
    // Noise of a jet out of the lips (/f v/, /p b/ release) per voice (voices.js lipNoise): the woman's /f p v/ were
    // 6, 3 and 2 dB under CMU ARCTIC slt while the man's matched bdl (tools/obstruents.py, 2026-12-15).
    const lipN = c.place === 'labial' || c.place === 'labiodental' ? voice.lipNoise || 1 : 1
    // /p/: release noise and transient x pGain (CMU ARCTIC bdl /p/ bursts: 1-7 kHz 4-12 dB under the engine's; heard
    // as /t/; skill: "Stops").
    const pG = c.manner === 'stop' && c.place === 'labial' && !c.voiced ? K.pGain : 1
    // A voiced stop after a nasal whose velum shut early (velumShut): release noise and transient x nasStopRel (CMU ARCTIC
    // /d/ after a nasal: 1-8 kHz release rise 28-32 dB bdl, 16-22 slt; the engine's 47-58).
    const nasRel = c.manner === 'stop' && c.voiced && s.prev && CONS[s.prev.p]?.manner === 'nasal' && velumShutFor(s) < 0 ? K.nasStopRel : 1
    // Release noise and transient by place (tGain, dGain, tdCoda, kGain, bGain; skill: "Stop releases"): 1 = old.
    const coda0 = c.manner === 'stop' && (!s.next || s.next.word !== s.word) && !(s.next && s.next.isV && s.next.phrase === s.phrase)
    const plG = c.manner !== 'stop' || c.flap ? 1 : c.place === 'alveolar' ? (c.voiced ? K.dGain : K.tGain) * (coda0 ? K.tdCoda : 1) : s.p === 'K' ? K.kGain : s.p === 'B' ? K.bGain : 1
    // andRel (VOWEL_KNOBS; skill "Weak a"): release noise and transient of the /d/ of "and" before a medial "a".
    const andG = VK.andRel !== 1 && s.p === 'D' && s.word.text.toLowerCase() === 'and' && s.next && s.next.word !== s.word && aMed(s.next, s) ? VK.andRel : 1
    // /t d/ into /r l/ of the same word (relR, relDR, relL): the tip goes to the liquid's place without opening, so the channel stays under 0.1 cm^2 under full
    // pressure for 20 ms and more; the release gain is fitted to the 5 ms of a release into a vowel. docs/geckopeach-pulse-20261222.md.
    const liqG = c.manner === 'stop' && c.place === 'alveolar' && !c.flap && s.next && s.next.word === s.word ? (s.next.p === 'R' ? (c.voiced ? K.relDR : K.relR) : s.next.p === 'L' ? K.relL : 1) : 1
    const relG = c.release * K.stopRelease * lipN * pG * nasRel * plG * andG * liqG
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
    // After a fricative made by another articulator (the same one is kept by nextUses): contactAfterC times the time-to-contact, within contactShare of that consonant,
    // so the closure is made before the consonant's own constriction is released. With closureLead alone the tract
    // opened for 10-20 ms between /z/ and /k/ ("breeze came": a voiced palatal flash, heard as "bridge").
    const ARTIC = { labial: 'lips', labiodental: 'lips', dental: 'tip', alveolar: 'tip', postalveolar: 'tip', palatal: 'body', velar: 'body' }
    const pcC = s.prev && CONS[s.prev.p]
    const pc = !pv && pcC && s.prev.phrase === s.phrase && pcC.manner === 'fric' && ARTIC[pcC.place] !== ARTIC[c.place] ? s.prev : null
    const leadFor = (g) =>
      phraseInit
        ? K.initLead
        : Math.max(K.closureLead * s.k0 * (body ? 1.5 : 1), pv ? Math.min((GK.contact * contactTime(g, lipFrom)) / s.sp0, shareOf(pv) * pv.dur) : pc && GK.contactAfterC > 0 ? Math.min((GK.contactAfterC * contactTime(g, lipFrom)) / s.sp0, GK.contactShare * pc.dur) : 0)
    const initLead = phraseInit ? K.initLead : K.closureLead * (body ? 1.5 : 1)
    const voicedNext = s.next && (s.next.isV || (CONS[s.next.p] && CONS[s.next.p].voiced))
    if (c.manner === 'stop' || c.manner === 'affr') {
      const g = velarShape(fronted(constriction(c, c.flap ? 1.15 : 1.45), c, s), c, s, table)
      add(t0 - leadFor(g), 2, { a: { ...g.on, velum: 0, ...coronalBody(s, table, redOf, baseTable) } })
      // Voiceless: the glottis opens during the closure (Lofqvist 1980), so
      // pressure builds fast, and the release brings frication at the opening
      // and then aspiration. Turbulence follows from areas and pressure in
      // tract-core.js; fricGain is the place's noise efficiency.
      const wordInit = !s.prev || s.prev.word !== s.word
      // Word-final stop not followed by a vowel: glottalised (voiceless) or with the cavity expanded (voiced), so
      // little pressure is held behind the closure (CONS_KNOBS.codaGlottal; skill: "Word-final stops").
      // Not before a fricative or affricate in the same phrase: that needs the pressure (bdl /t s/ is released).
      const nxF = s.next && !s.next.isV && s.next.phrase === s.phrase && ['fric', 'affr'].includes(CONS[s.next.p]?.manner)
      const codaC = c.manner === 'stop' && !c.flap && !nxF && (!s.next || s.next.word !== s.word) && !(s.next && s.next.isV && s.next.phrase === s.phrase)
      const atEnd = !s.next || s.next.phrase !== s.phrase || !!s.end
      // codaLabial scales it for /p/ (CMU ARCTIC bdl final /p/ releases are already 8-12 dB over the engine.s: pGain).
      const gcl = codaC && !c.voiced ? (atEnd ? K.codaGlottalEnd : K.codaGlottal) * (c.place === 'labial' ? K.codaLabial : 1) : 0
      // relOwn (CONS_KNOBS): after another stop the noise source of this one waits until that closure has opened.
      const own = K.relOwn > 0 && relOwnFor(s) ? Math.min(K.relOwn, 0.5 * s.dur) : 0
      const noiseS = {
        fricGain: c.flap ? 0 : relG,
        ...spec,
        burstGain: c.flap ? 0 : c.burst * lipN * pG * nasRel * plG * andG * liqG * (c.voiced && c.manner === 'stop' ? K.vBurst * (s.p === 'G' ? K.gBurst : 1) : 1),
      }
      if (own > 0) add(t0 + own, 2, { s: noiseS })
      add(t0, 2, {
        s: {
          voicing: c.voiced ? (c.manner === 'stop' && wordInit && !c.flap ? K.vOnsetVoicing : 1) : 0,
          aspiration: 0,
          abduct: c.voiced || gcl > 0 ? 0 : 1,
          ...(gcl > 0 ? { gclose: gcl } : {}),
          ...(own > 0 ? {} : noiseS),
          // Voiced stop: the cavity expands, so voicing goes on through the closure (the voice bar) and the release
          // is weaker (skill: "Stops").
          expand: c.manner === 'stop' && c.voiced && !c.flap ? (codaC ? Math.max(K.vStopExpand, K.codaExpand) : K.vStopExpand) : 0,
        },
      })
      let rel = t1
      // Onset voiceless stop: the release is VOT before the segment end (VOT was added to its duration).
      const tr = s.vot ? t1 - s.vot : t1
      if (c.manner === 'affr') {
        rel = t0 + s.dur * K.affrRel
        const f = constriction(c, K.affrDeg)
        add(rel, 2, { a: { ...f.on, lipAp: 0.9, lipLen: K.shLipLen } })
        add(rel, 2, { s: { fricGain: c.gain * K.affrGain, voicing: c.voiced ? K.vFricVoicing : 0, abduct: c.voiced ? K.vFricAbduct : K.fricAbduct } })
      }
      // Labial release: an opening speed (labRelV cm^2/s) independent of the next target (skill: "Stop releases").
      const og = off(g)
      if (c.place === 'labial' && GK.labRelV > 0) {
        // Before /r/ the /r/ lip target waits for this release (see the /r/ branch) and is set here.
        if (!('lipAp' in og) && s.next && s.next.p === 'R' && s.next.phrase === s.phrase) og.lipAp = GK.rLipAp
        if ('lipAp' in og) og.lipApV = GK.labRelV
      }
      add(tr - breakTime(g) / s.sp1, 2, { a: og })
      // Labial release towards a small (rounded) target: a short open target first (GESTURE_KNOBS.labRelAp).
      if (c.place === 'labial' && GK.labRelAp > 0 && (c.voiced || GK.labRelOn === 0) && s.next && s.next.phrase === s.phrase) {
        const n = s.next
        const to = n.isV || n.p === 'L' ? relLips.lipAp : n.p === 'R' ? GK.rLipAp : null
        if (to !== null && to < GK.labRelAp) {
          add(tr, 2, { a: { lipAp: GK.labRelAp } })
          add(tr + GK.labRelDur, 2, { a: { lipAp: to } })
        }
      }
      // The cavity cannot expand for ever: vExpandEnd before the release the oral pressure rises again, so voicing
      // weakens and the release has a burst (0: expansion to the release, the old behaviour).
      // A glottalised or expanded final stop keeps the cap until the closure has opened (codaHold after the
      // release command; the articulators take 10-25 ms): released at the command, the pressure refilled first.
      const capEnd = codaC && (gcl > 0 || (c.voiced && K.codaExpand > 0)) ? tr + K.codaHold : tr
      add(c.voiced && K.vExpandEnd > 0 ? Math.max(t0, tr - K.vExpandEnd) : capEnd, 2, { s: { expand: 0 } })
      if (gcl > 0) add(capEnd, 2, { s: { gclose: 0 } })
      if (c.manner === 'affr') add(t1, 2, { s: { fricGain: 0 } })
      if (c.manner === 'affr' && s.next && s.next.isV && K.affrTail > 0) {
        // As a fricative before a vowel: the noise runs on into the vowel's onset.
        add(t1, 3, { s: { fricGain: c.gain * K.affrGain, abduct: 0 } })
        add(t1 + K.affrTail, 3, { s: { fricGain: 0 } })
      } else if (s.next && (s.next.isV || (!c.voiced && s.vot && ['R', 'L', 'W', 'Y'].includes(s.next.p)))) {
        // Onset: the vowel's events at t1 would stop the release noise; keep it.
        if (!c.voiced) {
          const vot = s.vot || 0
          add(tr, 3, { s: { voicing: 0, aspiration: 0, abduct: 1, fricGain: relG } })
          if (K.votAbduct >= 0) {
            add(tr + vot * K.relFric, 3, { s: { fricGain: 0 } })
            add(tr + vot * K.votAbduct, 3, { s: { abduct: 0 } })
          } else add(tr + vot * K.relFric, 3, { s: { abduct: 0, fricGain: 0 } })
          add(t1, 3, { s: { voicing: 1, aspiration: asp } })
        } else {
          add(t1, 3, { s: { fricGain: relG * K.vRel * (c.manner === 'stop' ? K.vBurst * (s.p === 'G' ? K.gBurst : 1) : 1), abduct: 0 } })
          add(t1 + K.vRelDur, 3, { s: { fricGain: 0 } })
        }
      }
      continue
    }
    if (c.manner === 'fric') {
      const isTip = !['labiodental', 'labial', 'velar', 'palatal', 'glottal'].includes(c.place)
      const dhM = s.p === 'DH' && !phraseInit && !!s.prev && (s.prev.isV || !!CONS[s.prev.p]?.voiced)
      const g = constriction(c, c.place === 'dental' ? (dhM && K.dhMedDeg >= 0 ? K.dhMedDeg : K.dentalDeg) : isTip ? 0.9 : 0.85)
      // Lips: /sh zh/ protrude; /s z/ keep at least a medium opening even before
      // /u/, or the teeth source radiates through a 0.3 cm^2 hole and /su/
      // turned into /hu/ (lips anticipating /u/ fully).
      const extra = c.place === 'postalveolar' ? { lipAp: 0.9, lipLen: K.shLipLen } : c.teeth ? { lipAp: Math.max(relLips.lipAp, K.sLips) } : {}
      // The constriction is formed when the noise starts, not 30 ms later.
      const dhI = s.p === 'DH' && phraseInit
      const gain = c.gain * (c.teeth ? 1 : K.nonSibGain) * lipN * (FRIC_GAIN[s.p] ? K[FRIC_GAIN[s.p]] : 1) * (s.p === 'DH' ? (dhI ? K.dhInitGain : K.dhGain) : 1)
      if (s.p === 'DH' && K.dhPkDb !== null && K.dhPkDb !== undefined) spec.pkDb = K.dhPkDb
      const fricV = c.voiced ? (dhI && K.dhInitVoicing >= 0 ? K.dhInitVoicing : dhM && K.dhMedVoicing >= 0 ? K.dhMedVoicing : K.vFricVoicing) : 0
      const vAb = dhM && K.dhMedAbduct >= 0 ? K.dhMedAbduct : K.vFricAbduct
      // /th dh/: the tongue tip needs about 48 ms to reach a constriction (OMEGA.tipDeg); with the plain lead
      // /dh/ stayed at 0.07 cm^2 (finding 4 of the comprehension audit).
      // Phrase-initial: the constriction is made in the silence before the air flows. With the plain lead the
      // lips were still 0.3-2 cm^2 open while the glottis opened, so "fat" began with 40 ms of [h] (heard as
      // "that", "four" as "bye"; tools/obstruents.py onset, 2026-12-15).
      // After a vowel, also at least the time to reach fricReach of the degree (tip or lips), within contactShare.
      const om = c.place === 'labiodental' ? OMEGA.lipAp : OMEGA.tipDeg
      const reach = pv ? Math.min(GK.contact * (c.place === 'labiodental' ? GK.contactLips : GK.contactTip) * reachTime(om, GK.fricReach) / s.sp0, shareOf(pv) * pv.dur) : 0
      const fLead = Math.max(phraseInit ? K.initLead : 0, (c.place === 'dental' ? K.dentalLead : K.fricLead) * s.k0, reach)
      const vrF = isTip && GK.velarTipF > -1 ? velarRelease(s) : null
      add(vrF === null ? t0 - fLead : Math.max(t0 - fLead, vrF + GK.velarTipF), 2, { a: { ...g.on, ...extra, velum: 0, ...coronalBody(s, table, redOf, baseTable) } })
      add(t0 - (phraseInit ? 0 : Math.min(0.02, K.fricLead)), 2, { s: { abduct: c.voiced ? vAb : K.fricAbduct } })
      add(t0, 2, { s: { voicing: fricV, aspiration: 0, fricGain: gain, ...spec } })
      const offT = off(g)
      if (c.place === 'postalveolar') Object.assign(offT, rel({ ...relLips }))
      add(t1, 2, { a: offT })
      if (s.next && s.next.isV) {
        add(t1, 3, { s: { fricGain: gain, abduct: voicedNext ? 0 : 1 } })
        add(t1 + 0.012, 3, { s: { fricGain: 0 } })
      } else add(t1, 2, { s: { fricGain: 0, voicing: voicedNext ? 1 : 0, abduct: voicedNext ? 0 : c.voiced ? vAb : K.fricAbduct } })
      continue
    }
    if (c.manner === 'nasal') {
      const g = velarShape(fronted(constriction(c, 1.45), c, s), c, s, table)
      add(t0 - leadFor(g), 2, { a: { ...g.on, ...coronalBody(s, table, redOf, baseTable) } })
      add(t0 - (s.preA ? K.aPreVelLead : K.funcVelLead > 0 && s.word.func ? K.funcVelLead : LEAD_VELUM * s.k0), 2, { a: { velum: 1.0 } })
      add(t0, 2, { s: { voicing: 1, aspiration: asp, fricGain: 0, abduct: 0 } })
      add(t1 - breakTime(g) / s.sp1, 2, { a: off(g) })
      // Before an obstruent the velum must be shut by the nasal's end, or the oral pressure of the stop or
      // fricative leaks through the nose (/nsh/ in "ten shook" had half the pressure and loud aspiration).
      const obsNext = s.next && ['stop', 'fric', 'affr'].includes(CONS[s.next.p]?.manner)
      const shut = obsNext ? velumShutFor(s.next) : 0
      if (!(s.next && CONS[s.next.p]?.manner === 'nasal')) add(obsNext ? t1 - (shut < 0 ? K.velumShutLead : K.velumLead) * s.k1 : t1 - K.nvLead * s.k1, 2, { a: { velum: shut } })
      // A negative target overshoots (the state stops at 0); back to 0 in the obstruent, or the next nasal opens late.
      if (shut < 0) add(t1 + 0.03, 2, { a: { velum: 0 } })
      continue
    }
    if (c.manner === 'approx') {
      // After a vowel the approximant's gesture leads by its time to reach fricReach of the target (tip for /l r/,
      // lips for /w/, body for /y/), within contactShare of the vowel: at a fixed 10-30 ms the VC transition into
      // /r l/ was nearly absent (F1 -6 Hz 25 ms before /r/, rule -106).
      const aOm = c.lateral || c.rhotic ? OMEGA.tipDeg : c.place === 'labial' ? OMEGA.lipAp : OMEGA.bodyDeg
      // APPROX_KNOBS: xOn (factor on this lead), xOff (opening earlier, in half-times), xBodyOn, xBodyOff, xQ0..3.
      const x = s.p.toLowerCase()
      const lead0 = (base) => (pv ? Math.max(base, Math.min((GK.contact * reachTime(aOm, GK.fricReach)) / s.sp0, shareOf(pv) * pv.dur)) : base)
      const aLead = (base) => lead0(base * s.k0) * AK[x + 'On']
      const early = (om, n) => Math.min(0.8 * s.dur, n * halfT(om, s.sp1))
      const tOff = AK[x + 'Off'] !== 0 ? t1 - early(aOm, AK[x + 'Off']) : t1
      const bodyOff = AK[x + 'Off'] + AK[x + 'BodyOff']
      const tOffB = AK[x + 'BodyOff'] !== 0 ? t1 - early(OMEGA.bodyDeg, bodyOff) : tOff
      const bodyLead = AK[x + 'BodyOn'] !== 0 ? AK[x + 'BodyOn'] * halfT(OMEGA.bodyDeg, s.sp0) : 0
      const addQ = (o) => {
        for (let j = 0; j < 4; j++) if (AK[x + 'Q' + j] !== 0 && 'q' + j in o) o['q' + j] += AK[x + 'Q' + j]
        return o
      }
      // Closing gesture a from time t on; the tongue body part bodyLead earlier. Opening gesture o: the body part at tOffB.
      const close = (t, a) => {
        if (!bodyLead) return add(t, 2, { a })
        const { bodyPlace, bodyDeg, q0, q1, q2, q3, ...rest } = a
        add(t, 2, { a: rest })
        add(Math.max(t - bodyLead, pv ? pv.t0 + 0.3 * pv.dur : 0), 2, { a: pick(a, [...Q, ...BODY]) })
      }
      const open = (t, o) => {
        if (AK[x + 'BodyOff'] === 0 || !('bodyDeg' in o)) return add(t, 2, { a: o })
        const { bodyDeg, ...rest } = o
        add(t, 2, { a: rest })
        add(tOffB, 2, { a: { bodyDeg } })
      }
      add(t0, 2, { s: { voicing: 1, aspiration: asp, fricGain: 0, abduct: 0 } })
      if (c.lateral) {
        const lb = GK.lBodyDeg > 0 ? { bodyPlace: GK.lBodyPlace, bodyDeg: GK.lBodyDeg } : {}
        // After a velar (/gl kl/) the body is still in the closure: its /l/ position waits for the release.
        const bodyBusy = s.prev && !s.prev.isV && ['velar', 'palatal'].includes(CONS[s.prev.p]?.place)
        const coda = !(s.next && s.next.isV && s.next.word === s.word)
        // Fitted allophone target (GESTURE_KNOBS lFit, LIQUID_KNOBS); lFit 0: the rule target and latArea unchanged.
        const lm = liquidMix({ tipPlace: AK.lTipPlace, tipDeg: GK.lDeg, ...lb, ...pick(vowelTargets(baseTable, 'AO', GK.lReduce), Q) }, K.latArea * (coda ? K.latCoda : 1), GK.lFit > 0 ? liquidTarget('l_' + liquidAllo(s)) : null, GK.lFit)
        const lT = addQ(lm.a)
        const bodyDegL = GK.lBodyDeg > 0 || (lT.bodyDeg || 0) > 0
        if (bodyBusy && GK.lBodyDeg > 0) {
          const vrL = GK.velarTipL > -1 ? velarRelease(s) : null
          const { tipPlace, tipDeg, ...lBody } = lT
          add(vrL === null ? t0 - aLead(GK.lLead) : Math.max(t0 - aLead(GK.lLead), vrL + GK.velarTipL), 2, { a: { tipPlace, tipDeg } })
          add(t0 + GK.lVelarGap, 2, { a: lBody })
        } else close(t0 - aLead(GK.lLead), lT)
        open(tOff, rel(bodyDegL ? { tipDeg: 0, bodyDeg: 0 } : { tipDeg: 0 }))
        // Lateral channel (CONS_KNOBS latArea): the side pocket opens with the tip gesture and shuts at its release.
        if (lm.lat > 0) {
          add(t0 - aLead(GK.lLead), 2, { s: { lateral: lm.lat } })
          add(tOff, 2, { s: { lateral: 0 } })
        }
      } else if (c.rhotic) {
        // Bunched /r/: the ER shape, a palatal tongue constriction and rounded lips. With the lips of 0.85 cm and
        // no constriction F3 fell only 239 Hz at a vowel onset (rule 553; the ER shape alone gives 1.94 kHz).
        // After /p b/ (labRelAp or labRelV > 0) the lips stay closed to the stop's release, which sets them (see the stop branch):
        // the /r/ lip target, made before the release, opened /br/ 20 ms early and slowly.
        const pcl = s.prev && !s.prev.isV && CONS[s.prev.p]
        const labPrev = (GK.labRelAp > 0 || GK.labRelV > 0) && pcl && pcl.manner === 'stop' && pcl.place === 'labial' && (pcl.voiced || GK.labRelOn === 0)
        const rBusy = AK.rBodyDeg > 0 && s.prev && !s.prev.isV && ['velar', 'palatal'].includes(CONS[s.prev.p]?.place)
        const rT = { ...vowelTargets(baseTable, 'ER'), ...(AK.rBodyDeg > 0 && !rBusy ? { bodyPlace: AK.rBodyPlace, bodyDeg: AK.rBodyDeg } : {}), tipPlace: GK.rTip, tipDeg: GK.rDeg, lipAp: GK.rLipAp, lipLen: GK.rLipLen }
        const rm = liquidMix(rT, K.latR, GK.rFit > 0 ? liquidTarget(liquidAllo(s) === 'onset' ? 'r_onset' : 'r_coda') : null, GK.rFit)
        Object.assign(rT, addQ(rm.a))
        if (labPrev) delete rT.lipAp
        // After a /t/ with a VOT (votCR) the /r/ tip gesture is that stop's release: it starts at the release, or the
        // /t/ closure held through the VOT and /tr/ kept no aspiration.
        const vr = pcl && pcl.manner === 'stop' && s.prev.vot && s.prev.phrase === s.phrase ? t0 - s.prev.vot : null
        const rAt = vr !== null ? Math.min(t0 - aLead(0.03), vr) : t0 - aLead(0.03)
        if (GK.rTipWait > 0 && pcl && s.prev.p === 'TH' && s.prev.phrase === s.phrase) {
          const { tipPlace, tipDeg, ...rest } = rT
          close(rAt, rest)
          add(t0, 2, { a: { tipDeg: 0 } })
          add(t0 + GK.rTipWait, 2, { a: { tipPlace, tipDeg } })
        } else close(rAt, rT)
        // After /k g/ the tongue root moves when the closure has opened (as the /l/ body).
        if (rBusy) add(t0 + GK.lVelarGap, 2, { a: { bodyPlace: AK.rBodyPlace, bodyDeg: AK.rBodyDeg } })
        open(tOff, rel({ ...relLips, tipDeg: 0, ...(AK.rBodyDeg > 0 ? { bodyDeg: 0 } : {}) }))
        if (rm.lat > 0) {
          add(vr !== null ? Math.min(t0 - aLead(0.03), vr) : t0 - aLead(0.03), 2, { s: { lateral: rm.lat } })
          add(tOff, 2, { s: { lateral: 0 } })
        }
      } else {
        const tgt = addQ(vowelTargets(baseTable, c.glide))
        const extra = c.place === 'labial' ? { lipAp: GK.wLipAp, lipLen: GK.wLipLen, bodyPlace: GK.wBodyPlace, bodyDeg: GK.wBodyDeg } : { bodyPlace: GK.yBodyPlace, bodyDeg: GK.yBodyDeg }
        const bodyBusy = GK.glideBodyWait > 0 && s.prev && !s.prev.isV && ['velar', 'palatal'].includes(CONS[s.prev.p]?.place)
        if (bodyBusy) {
          // After a velar (/kw gw/) the body moves at the release, the lips lead.
          add(t0 - aLead(GK.glideLead), 2, { a: pick({ ...tgt, ...extra }, LIPS) })
          add(t0, 2, { a: pick({ ...tgt, ...extra }, [...Q, ...BODY]) })
        } else close(t0 - aLead(GK.glideLead), { ...tgt, ...extra })
        const ramp = wRampOf(s)
        if (ramp) {
          // /w/ opens gradually into the vowel: lips and body in 10 ms steps (a step gave an /l/-like jump).
          const from = { ...tgt, ...extra }, to = rel({ ...relLips, bodyDeg: 0 }), n = Math.max(1, Math.round(ramp.dur / 0.01))
          if (AK.wBodyOff !== 0 && 'bodyDeg' in to) {
            delete to.bodyDeg
            add(tOffB, 2, { a: { bodyDeg: 0 } })
          }
          for (let j = 1; j <= n; j++) {
            const o = {}
            for (const k in to) o[k] = k in from ? from[k] + (to[k] - from[k]) * (j / n) : to[k]
            add(ramp.t + ((j - 1) * ramp.dur) / n, 2, { a: o })
          }
        } else open(tOff - GK.glideRelease * s.dur, rel({ ...relLips, bodyDeg: 0 }))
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
  if (coOn) overlap(ev, coV, segs, table, baseTable)
  // Prominence: a vocal effort per syllable (dB re an accented syllable), set
  // at the syllable's onset and held to the next one. Effort moves lung
  // pressure, the vocal-fold excitation and Rd together, so a weak syllable is
  // quieter AND has a steeper spectral tilt, and its consonants are weaker
  // too. Values and the real-speaker measurement: the geckopeach skill,
  // "Prominence". Songs drop these events (planSong skips 'lung').
  // Declination of effort over the phrase (subglottal pressure falls across a breath group; Lieberman 1967,
  // Ladefoged 1967): + effortStart dB at the phrase's first syllable onset, falling linearly to effortEnd dB at
  // its last vowel; the last vowel of a phrase gets effortFinal dB more. Measured, CMU ARCTIC: vowel level falls
  // 2.3 (bdl) and 2.2 (slt) dB/s in a phrase; first vowel +1.9 / +1.5, last vowel -4.1 / -2.1 dB re the median.
  const effortSpan = []
  const accOf = []
  for (const s of segs) {
    const e = effortSpan[s.phrase] || (effortSpan[s.phrase] = { t0: s.t0, tv: s.t0, lastV: null })
    if (s.isV) (e.tv = s.t0), (e.lastV = s)
  }
  for (const s of segs) {
    if (!s.isV) continue
    let E = s.word.func ? V.promFunc : s.stress === 1 ? 0 : s.stress === 2 ? V.promSecondary : V.promUnstressed
    if (V.accentAltDb && !s.word.func) {
      const ac = (accOf[s.phrase] ||= [...new Set(segs.filter((x) => x.isV && x.phrase === s.phrase && x.stress === 1 && !x.word.func).map((x) => x.word))])
      if (altWeak(ac.length, ac.indexOf(s.word))) E += V.accentAltDb
    }
    if (pros && pros.effort && pros.effort[segs.indexOf(s)] != null) E = pros.effort[segs.indexOf(s)]
    // andEff (VOWEL_KNOBS; skill "Weak a"): dB added to the vowel of "and" before a medial "a" (CMU ARCTIC: that "a" is
    // 4-6 dB over the vowel of "and", the engine's -0.6 to +1.1). 0 = off.
    if (VK.andEff !== 0 && s.word.text.toLowerCase() === 'and') {
      let n = s.next
      while (n && !n.isV && n.word === s.word) n = n.next
      if (n && n.phrase === s.phrase && n.word !== s.word && aMed(n, n.prev)) E += VK.andEff
    }
    let o = s
    while (o.prev && !o.prev.isV && o.prev.word === s.word) o = o.prev
    // dE: the declination part, split between lung pressure (share declLung) and the fold gain; Rd follows it
    // times declRd.
    let dE = 0
    if (V.effortStart || V.effortEnd || V.effortFinal) {
      const sp = effortSpan[s.phrase]
      const u = sp.tv > sp.t0 ? Math.min(1, Math.max(0, (o.t0 - sp.t0) / (sp.tv - sp.t0))) : 1
      dE = V.effortStart + (V.effortEnd - V.effortStart) * u + (s === sp.lastV ? V.effortFinal : 0)
    }
    const dl = V.declLung
    add(o.t0 - 0.02, 0, {
      s: {
        lung: Math.pow(10, (E * V.effortLung + dE * dl) / 10),
        effort: Math.pow(10, (E * (1 - V.effortLung) + dE * (1 - dl)) / 20),
        Rd: voice.Rd * (1 - V.effortRd * (E + dE * V.declRd)),
      },
    })
  }
  // Phrase ends: silence, relax.
  for (const s of segs) {
    if (!s.end) continue
    // A final obstruent keeps its release noise and aspiration for a while.
    const obs = !s.isV && ['stop', 'affr', 'fric'].includes(CONS[s.p]?.manner)
    const unvoiced = obs && !CONS[s.p].voiced
    // A glottalised final stop (codaGlottalEnd) opens the glottis less after it.
    const gEnd = CONS[s.p]?.manner === 'stop' && unvoiced ? K.codaGlottalEnd : 0
    add(s.t1, 4, { s: { voicing: 0, aspiration: 0, ...(obs ? { abduct: (unvoiced ? K.codaAbduct : K.codaAbduct / 2) * (1 - gEnd) } : { fricGain: 0, abduct: 0 }) } })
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
  // Rule pitch events are collected and added after the loop (same insertion order as before), or replaced by the
  // teacher contour (opts.prosody.f0).
  const f0Ev = []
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
    // Syllable clock of the phrase (accent timing in syllables; skill "Accent timing"): the vowel onsets are at 0, 1,
    // 2 ..., linear between; before the first onset and after the last one, one syllable = that vowel's own duration
    // (or the time to the next onset). Used only when accentPeakSyl, accentRiseSyl, accentFallSyl or accentFallShare > 0.
    const sylT = vs.map((v) => v.t0)
    const nV = sylT.length
    const sylLen = (k) => (k + 1 < nV ? sylT[k + 1] - sylT[k] : vs[nV - 1].dur)
    const sylAt = (x) => {
      if (x <= sylT[0]) return (x - sylT[0]) / sylLen(0)
      let k = 0
      while (k + 1 < nV && x >= sylT[k + 1]) k++
      return k + (x - sylT[k]) / sylLen(k)
    }
    const timeAt = (y) => {
      const k = Math.max(0, Math.min(nV - 1, Math.floor(y)))
      return sylT[k] + (y - k) * sylLen(k)
    }
    const bumps = accents.map((v, k) => {
      const isNuc = v === nuclear && accents.length > 1
      // Tonal crowding: a nuclear accent on the last vowel peaks earlier.
      const align = v === lastV ? Math.min(V.accentAlign, 0.35) : V.accentAlign
      let peak = v.t0 + align * v.dur
      if (V.accentPeakSyl > 0) peak = timeAt(vs.indexOf(v) + (v === lastV ? Math.min(V.accentPeakSyl, 0.35) : V.accentPeakSyl))
      let rise = Math.max(onsetOf(v) - 0.03, peak - 0.22)
      if (V.accentRiseSyl > 0) rise = Math.min(peak - 0.02, timeAt(sylAt(peak) - V.accentRiseSyl))
      let fall = V.accentFall
      if (V.accentFallSyl > 0) fall = Math.max(0.04, timeAt(sylAt(peak) + V.accentFallSyl) - peak)
      else if (V.accentFallShare > 0 && k + 1 < accents.length) fall = Math.max(0.04, V.accentFallShare * (accents[k + 1].t0 - peak))
      // A yes/no question has a low nuclear accent (L* H-H%): no peak, the rise follows.
      let h = v === nuclear && end === '?' ? 0 : A * Math.pow(V.accentStep, k) * (isNuc ? V.nuclear : 1)
      if (V.accentAlt > 0 && altWeak(accents.length, k)) h *= 1 - V.accentAlt
      if (V.accentDecl > 0) h = Math.max(0.25 * h, h - V.accentDecl * (peak - T0))
      // aHold: a medial weak "a" right after the accented vowel keeps the accent's height (VOICE_KNOBS.aHold).
      let hold = 0
      const nv = vs[vs.indexOf(v) + 1]
      if (V.aHold > 0 && nv && nv.word !== v.word && aAfter(nv, nv.prev)) hold = Math.max(0, V.aHold * (nv.t0 + 0.5 * nv.dur - peak))
      return { v, peak, rise, h, fall, hold }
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
        else y = b.h * (1 - cosStep((x - b.peak - (b.hold || 0)) / b.fall))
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
    for (let x = T0 - 0.05; x <= TV + 0.06; x += step) f0Ev.push([x - lag, base * ST(contour(Math.min(x, TV))), x])
  }
  if (pros && pros.f0) for (const [x, hz] of teacherF0(pros.f0, segs, f0Ev)) add(x, 0, { f0: hz })
  else for (const [x, hz] of f0Ev) add(x, 0, { f0: hz })
  const total = t + 0.1
  add(total - 0.06, 6, { s: { lung: 0, voicing: 0 } })
  ev.sort((x, y) => x.t - y.t || x.pri - y.pri)
  // artRate: what speedEvents() needs to follow other phone times (tools/ceiling.mjs planB); only when the knob is on.
  const more = artOn ? { artRate: { ...RK }, artRef: segs.map((s) => s.ref) } : {}
  return { events: ev, duration: total, segments: segs.map((s) => ({ p: s.p, t0: s.t0, t1: s.t1, word: s.word.text })), ...more }
}

// Consonant-to-vowel overlap (VOWEL_KNOBS co*): the mode and lip events of each vowel, sampled every 10 ms, moved towards the body (and lip)
// position of the two neighbour consonants with the weights w(x) = strength exp(-x / coTau).
const CO_KEY = { labial: 'coLab', labiodental: 'coLab', dental: 'coAlv', alveolar: 'coAlv', postalveolar: 'coPal', palatal: 'coPal', velar: 'coVel' }
function coTarget(n, v, base) {
  const c = n && !n.isV && n.phrase === v.phrase ? CONS[n.p] : null
  if (!c || c.manner === 'aspirate') return null
  const key = c.lateral ? 'coL' : c.rhotic ? 'coR' : n.p === 'W' ? 'coW' : n.p === 'Y' ? 'coY' : CO_KEY[c.place]
  const w = VK[key]
  if (!(w > 0)) return null
  const T = (k, r = 0) => vowelTargets(base, k, r)
  const q = key === 'coAlv' ? T('IH') : key === 'coPal' ? towards(T('IH'), T('IY'), 0.5) : key === 'coVel' ? (FRONT.has(v.p) ? T('IY') : towards(T('UW'), T('IY'), 0.4)) : key === 'coL' ? T('AO', GK.lReduce) : key === 'coR' ? T('ER') : key === 'coW' ? T('UW') : key === 'coY' ? T('IY') : null
  const lip = key === 'coLab' ? 0.3 : key === 'coW' ? GK.wLipAp : key === 'coR' ? GK.rLipAp : key === 'coPal' ? 0.9 : null
  return { q, lip, w }
}
function overlap(ev, coV, segs, table, base) {
  const drop = new Set()
  const out = []
  const quick = (a, k) => ev.filter((e) => e.pri === 2 && e.a && k in e.a && e.t > a.t0 && e.t <= a.t1 + 0.05).reduce((m, e) => Math.min(m, e.t), Infinity)
  for (let i = 0; i < coV.length; i++) {
    const o = coV[i]
    const { s } = o
    const p = coTarget(s.prev, s, base)
    const n = coTarget(s.next, s, base)
    if (!p && !n) continue
    const tau = VK.coTau / s.sp0
    const after = coV[i + 1]
    for (const [keys, lips] of [[Q, false], [['lipAp'], true]]) {
      const on = (c) => c && (lips ? c.lip !== null : c.q)
      if (!on(p) && !on(n)) continue
      const mine = []
      for (let j = o.i0; j < o.i1; j++) if (ev[j].a && keys[0] in ev[j].a) mine.push(j)
      if (!mine.length) continue
      const base0 = mine.map((j) => ({ t: ev[j].t, a: pick(ev[j].a, keys) })).sort((x, y) => x.t - y.t)
      for (const j of mine) {
        const rest = { ...ev[j].a }
        for (const k of keys) delete rest[k]
        ev[j] = { ...ev[j], a: rest }
        if (!Object.keys(rest).length) drop.add(ev[j])
      }
      // Until the next consonant's own gesture on these articulators, or the next vowel's lead.
      const end = Math.min(quick(s, keys[0]), after ? Math.max(s.t0, after.s.t0 - after.lead) : Infinity, s.t1)
      const share = lips ? VK.coLips : 1
      const at = (t) => {
        let b = base0[0].a
        for (const e of base0) if (e.t <= t + 1e-9) b = e.a
        let wp = on(p) ? VK.coCarry * p.w * share * Math.exp(-Math.max(0, t - s.t0) / tau) : 0
        let wn = on(n) ? VK.coAntic * n.w * share * Math.exp(-Math.max(0, s.t1 - t) / tau) : 0
        if (wp + wn > 0.9) {
          const f = 0.9 / (wp + wn)
          wp *= f
          wn *= f
        }
        const a = {}
        for (const k of keys) a[k] = b[k] * (1 - wp - wn) + (wp ? wp * (lips ? p.lip : p.q[k]) : 0) + (wn ? wn * (lips ? n.lip : n.q[k]) : 0)
        return a
      }
      const t0 = base0[0].t
      const N = Math.max(1, Math.ceil((end - t0) / 0.01))
      for (let j = 0; j < N; j++) out.push({ t: t0 + j * 0.01, pri: 1, a: at(t0 + j * 0.01) })
    }
  }
  const kept = ev.filter((e) => !drop.has(e))
  ev.length = 0
  for (const e of kept) ev.push(e)
  for (const e of out) ev.push(e)
}

// Phrase breaks after the word-final segments in breaks (flattened segment indices): the phrase is cut there with
// end ','. The segments and their order do not change.
function splitPhrases(phrases, breaks) {
  const at = new Set(breaks)
  const out = []
  let k = 0
  for (const ph of phrases) {
    let words = []
    ph.words.forEach((w, wi) => {
      words.push(w)
      k += w.phones.length
      if (at.has(k - 1) && wi < ph.words.length - 1) {
        out.push({ ...ph, words, end: ',' })
        words = []
      }
    })
    out.push({ ...ph, words })
  }
  return out
}

// Teacher pitch contour (opts.prosody.f0) on this plan's time line: the same sample times as the rule contour
// (ruleEv: [event t, Hz, contour t]), each mapped to teacher time through the segment edges (piecewise linear),
// the teacher F0 read there (voiced frames only; gaps bridged linearly), then shifted in semitones so the teacher's
// voiced median lands on the rule contour's median.
function teacherF0(f, segs, ruleEv) {
  const xs = []
  const ys = []
  segs.forEach((s, k) => {
    const tt = f.tt[k]
    if (!tt) return
    xs.push(s.t0, s.t1)
    ys.push(tt[0], tt[1])
  })
  const map = (x) => {
    if (x <= xs[0]) return ys[0] + (x - xs[0])
    const n = xs.length - 1
    if (x >= xs[n]) return ys[n] + (x - xs[n])
    let i = 1
    while (xs[i] < x) i++
    const d = xs[i] - xs[i - 1]
    return d < 1e-9 ? ys[i] : ys[i - 1] + ((x - xs[i - 1]) / d) * (ys[i] - ys[i - 1])
  }
  const vt = []
  const vh = []
  f.t.forEach((t, i) => {
    if (f.hz[i] > 0) vt.push(t), vh.push(f.hz[i])
  })
  if (!vt.length || !xs.length) return ruleEv.map(([x, hz]) => [x, hz])
  const at = (t) => {
    if (t <= vt[0]) return vh[0]
    if (t >= vt[vt.length - 1]) return vh[vh.length - 1]
    let i = 1
    while (vt[i] < t) i++
    return vh[i - 1] + ((t - vt[i - 1]) / (vt[i] - vt[i - 1])) * (vh[i] - vh[i - 1])
  }
  const med = (a) => {
    const b = [...a].sort((p, q) => p - q)
    return b[b.length >> 1]
  }
  const ruleMed = med(ruleEv.map((e) => e[1]))
  const tMed = med(vh)
  const range = f.range ?? 1
  return ruleEv.map(([x, , xc]) => [x, ruleMed * Math.pow(at(map(xc)) / tMed, range)])
}

// Singing: notes [{ lyric, midi, beats }] at bpm. Onset consonants come
// before the beat, the vowel holds the note, coda consonants close it.
export function planSong(notes, voice, table, g2pWord, opts = {}) {
  return withValues(voice, VALUE_TABLES, () => planSongVoice(notes, voice, table, g2pWord, opts))
}
function planSongVoice(notes, voice, table, g2pWord, opts) {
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
