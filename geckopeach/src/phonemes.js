// Geckopeach phonemes (ARPAbet, as CMUdict uses): gestures and inherent
// durations. Vowel tract shapes come from training (data/vowels.json);
// consonants are constrictions superposed on the vowel tract (Story 2005),
// so the tongue body keeps moving from vowel to vowel through a consonant
// (Ohman 1966).
import { PLACE } from './articulators.js'

export const VOWELS = new Set(['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW', 'AX'])

// Diphthongs: start shape, end shape, glide start (fraction of the vowel).
export const DIPHTHONGS = {
  AY: ['AA', 'IH', 0.45],
  AW: ['AA', 'UH', 0.45],
  OY: ['AO', 'IH', 0.5],
  EY: ['EY', 'IY', 0.6],
  OW: ['OW', 'UW', 0.6],
}

// Inherent durations in ms, after Klatt (1979) table values, rounded.
export const DUR = {
  AA: 240, AE: 230, AH: 140, AO: 240, AW: 260, AY: 250, EH: 150, ER: 180, EY: 190,
  IH: 135, IY: 155, OW: 220, OY: 280, UH: 160, UW: 210, AX: 110,
  B: 85, D: 75, G: 80, P: 90, T: 75, K: 80, CH: 110, JH: 95, DH: 50, TH: 90,
  F: 100, V: 60, S: 105, Z: 75, SH: 105, ZH: 90, HH: 65, M: 70, N: 60, NG: 85,
  L: 70, R: 70, W: 70, Y: 65, DX: 25,
}
export const MIN_DUR = { vowel: 0.55, cons: 0.7 }

// Consonant knobs: every tunable constant of the consonant model, in one
// object, read at use time (tract-core.js and planner.js look them up on each
// control block or plan), so a black-box search can set them in place.
// Change a default only with a measurement; ranges are physically sane bounds.
// Meanings and the measurements behind the defaults: the geckopeach skill,
// "Consonants". Node tools and the page share this object; the AudioWorklet
// has its own copy of the module, so set knobs there through the engine.
export const CONS_KNOBS = {
  fricGain: 0.7, // supraglottal turbulence (frication) source scale
  burstGain: 0.5, // release transient scale
  aspGain: 0.5, // turbulence at an abducted glottis (aspiration, /h/)
  outsideGain: 0.3, // noise of a jet out of the lips (/f v/, /p b/ release), radiated directly
  nonSibGain: 1, // multiplies the CONS gain of /f v th dh/
  stopRelease: 1, // multiplies the release frication of stops (CONS .release)
  glottisSpan: 0.26, // cm^2 of glottal opening added at full abduction
  fillTau: 0.009, // s * sqrt(cm^2): oral pressure build-up behind a closure, / sqrt(Ag)
  sHz: 10000, // turbulence source corner, alveolar (/s z t d/)
  shHz: 3500, // postalveolar (/sh zh ch jh/)
  fHz: 9000, // labiodental and dental (/f v th dh/)
  kHz: 4000, // velar (/k g/); palatal is the mean of kHz and shHz
  pHz: 1500, // labial (/p b/)
  vot: 0.065, // s, voice onset time of an aspirated stop
  codaNoise: 0.05, // s of release noise and aspiration after a final obstruent
  codaAbduct: 0.6, // glottal opening at a final voiceless release (0..1)
  fricLead: 0.03, // s: a fricative's constriction forms this long before its noise
  teethArea: 0.6, // cm^2, gap at the incisors in front of a sibilant or /t d/
  sLips: 0.9, // cm, least lip opening during /s z/
  preVoiceless: 0.7, // vowel duration factor before a voiceless obstruent in the same word
  closureLead: 0.02, // s: stop and nasal closing gestures start this early (x1.5 velar)
  nasalGain: 0.5, // sound radiated from the nostrils
  wallGain: 0.1, // voice bar: glottal source radiated through the walls in a closure
}
export const CONS_KNOB_RANGES = {
  fricGain: [0.25, 4],
  burstGain: [0.1, 4],
  aspGain: [0.1, 2],
  outsideGain: [0.05, 1.5],
  nonSibGain: [0.3, 3],
  stopRelease: [0.2, 2.5],
  glottisSpan: [0.1, 0.45],
  fillTau: [0.003, 0.02],
  sHz: [5000, 14000],
  shHz: [3000, 9000],
  fHz: [3000, 14000],
  kHz: [2000, 7000],
  pHz: [1000, 6000],
  vot: [0.03, 0.1],
  codaNoise: [0.015, 0.12],
  codaAbduct: [0.1, 1],
  fricLead: [0, 0.05],
  teethArea: [0.15, 2],
  sLips: [0.4, 1.6],
  preVoiceless: [0.55, 1],
  closureLead: [0, 0.05],
  nasalGain: [0.2, 1.5],
  wallGain: [0, 0.2],
}
const K = CONS_KNOBS
// Turbulence source corner (Hz) per place, for a man's tract; voices scale it.
const CORNER = {
  labial: () => K.pHz,
  labiodental: () => K.fHz,
  dental: () => K.fHz,
  alveolar: () => K.sHz,
  postalveolar: () => K.shHz,
  palatal: () => (K.kHz + K.shHz) / 2,
  velar: () => K.kHz,
}

// manner: stop | fric | affr | nasal | approx | aspirate
export const CONS = {
  P: { manner: 'stop', place: 'labial', voiced: false, release: 0.5, burst: 0.6 },
  B: { manner: 'stop', place: 'labial', voiced: true, release: 0.5, burst: 0.6 },
  T: { manner: 'stop', place: 'alveolar', voiced: false, release: 1.6, burst: 1 },
  D: { manner: 'stop', place: 'alveolar', voiced: true, release: 1.6, burst: 1 },
  DX: { manner: 'stop', place: 'alveolar', voiced: true, flap: true, release: 0, burst: 0 },
  K: { manner: 'stop', place: 'velar', voiced: false, release: 0.8, burst: 1 },
  G: { manner: 'stop', place: 'velar', voiced: true, release: 0.8, burst: 1 },
  CH: { manner: 'affr', place: 'postalveolar', voiced: false, release: 1.2, burst: 1, gain: 1.5 },
  JH: { manner: 'affr', place: 'postalveolar', voiced: true, release: 1.2, burst: 1, gain: 1.0 },
  F: { manner: 'fric', place: 'labiodental', voiced: false, gain: 0.35 },
  V: { manner: 'fric', place: 'labiodental', voiced: true, gain: 0.22 },
  TH: { manner: 'fric', place: 'dental', voiced: false, gain: 0.3 },
  DH: { manner: 'fric', place: 'dental', voiced: true, gain: 0.15 },
  S: { manner: 'fric', place: 'alveolar', voiced: false, gain: 2.0, teeth: true },
  Z: { manner: 'fric', place: 'alveolar', voiced: true, gain: 1.1, teeth: true },
  SH: { manner: 'fric', place: 'postalveolar', voiced: false, gain: 1.5, teeth: true },
  ZH: { manner: 'fric', place: 'postalveolar', voiced: true, gain: 0.8, teeth: true },
  HH: { manner: 'aspirate', place: 'glottal', voiced: false },
  M: { manner: 'nasal', place: 'labial', voiced: true },
  N: { manner: 'nasal', place: 'alveolar', voiced: true },
  NG: { manner: 'nasal', place: 'velar', voiced: true },
  L: { manner: 'approx', place: 'alveolar', voiced: true, lateral: true },
  R: { manner: 'approx', place: 'postalveolar', voiced: true, rhotic: true },
  W: { manner: 'approx', place: 'labial', voiced: true, glide: 'UW' },
  Y: { manner: 'approx', place: 'palatal', voiced: true, glide: 'IY' },
}

export function spectrum(place, scale = 1) {
  const f = (CORNER[place] || CORNER.alveolar)()
  // Sibilant places put the noise source at the teeth; at the lips it is
  // radiated directly; /s z t d/ raise the jaw (tract-core.js).
  const teeth = place === 'alveolar' || place === 'postalveolar' ? 1 : 0
  const lips = place === 'labial' || place === 'labiodental' ? 1 : 0
  return { fricFreq: f * scale, teeth, lips, jaw: place === 'alveolar' ? 1 : 0 }
}

// Constriction gesture for a consonant: { on: targets at closure, off: targets at release }.
// Degrees above 1 overshoot contact so a closure forms quickly and holds.
export function constriction(c, degree) {
  const p = c.place
  if (p === 'labial') return { on: { lipAp: degree >= 1 ? -0.35 : 1.4 * (1 - degree) }, off: { lipAp: null } }
  if (p === 'labiodental') return { on: { lipAp: 0.16, lipLen: 0.05 }, off: { lipAp: null, lipLen: null } }
  if (p === 'velar' || p === 'palatal') return { on: { bodyPlace: PLACE[p], bodyDeg: degree }, off: { bodyDeg: 0 } }
  if (p === 'glottal') return { on: {}, off: {} }
  return { on: { tipPlace: PLACE[p], tipDeg: degree }, off: { tipDeg: 0 } }
}
