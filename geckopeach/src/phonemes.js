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

// Frication and burst spectra (Hz) for a man's tract; voices scale them.
const SPEC = {
  labial: [1200, 2500],
  labiodental: [6500, 6000],
  dental: [5500, 6000],
  alveolar: [5500, 3500],
  postalveolar: [2900, 2200],
  palatal: [3400, 2400],
  velar: [2100, 1600],
}

// manner: stop | fric | affr | nasal | approx | aspirate
export const CONS = {
  P: { manner: 'stop', place: 'labial', voiced: false },
  B: { manner: 'stop', place: 'labial', voiced: true },
  T: { manner: 'stop', place: 'alveolar', voiced: false },
  D: { manner: 'stop', place: 'alveolar', voiced: true },
  DX: { manner: 'stop', place: 'alveolar', voiced: true, flap: true },
  K: { manner: 'stop', place: 'velar', voiced: false },
  G: { manner: 'stop', place: 'velar', voiced: true },
  CH: { manner: 'affr', place: 'postalveolar', voiced: false },
  JH: { manner: 'affr', place: 'postalveolar', voiced: true },
  F: { manner: 'fric', place: 'labiodental', voiced: false, gain: 0.35 },
  V: { manner: 'fric', place: 'labiodental', voiced: true, gain: 0.22 },
  TH: { manner: 'fric', place: 'dental', voiced: false, gain: 0.3 },
  DH: { manner: 'fric', place: 'dental', voiced: true, gain: 0.15 },
  S: { manner: 'fric', place: 'alveolar', voiced: false, gain: 1.0 },
  Z: { manner: 'fric', place: 'alveolar', voiced: true, gain: 0.55 },
  SH: { manner: 'fric', place: 'postalveolar', voiced: false, gain: 1.5 },
  ZH: { manner: 'fric', place: 'postalveolar', voiced: true, gain: 0.8 },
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
  const s = SPEC[place] || SPEC.alveolar
  return { fricFreq: s[0] * scale, fricBw: s[1] * scale }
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
