// Geckopeach articulation: an area-function model and articulator dynamics.
//
// Area function, after Story (2005, JASA 117:3231): a neutral tract, plus
// weighted shape modes for vowels, plus local constrictions superposed for
// consonants. Here the modes are cosines over the oral and pharyngeal part,
// and the weights per vowel come from training (tools/train-vowels.mjs).
//
// Dynamics, after task dynamics (Saltzman & Munhall 1989): each articulator
// moves towards its current target as a critically damped second-order system
// with its own stiffness. Targets switch at gesture onsets; overlap and
// coarticulation come from the dynamics, not from rules.

import { VOICE_KNOBS } from './voices.js'

export const MODES = 4

// Position along the tract, 0 = glottis, 1 = lips.
export const PLACE = {
  labial: 0.985,
  labiodental: 0.975,
  dental: 0.93,
  alveolar: 0.87,
  postalveolar: 0.81,
  palatal: 0.73,
  velar: 0.63,
  uvular: 0.55,
  pharyngeal: 0.3,
}

// Articulator state vector layout.
export const ART = ['q0', 'q1', 'q2', 'q3', 'lipAp', 'lipLen', 'tipPlace', 'tipDeg', 'bodyPlace', 'bodyDeg', 'velum']
export const IDX = Object.fromEntries(ART.map((a, i) => [a, i]))

// Natural frequency (rad/s) per articulator. Lips and tongue tip are fast,
// the tongue body and velum slower. tipPlace and bodyPlace move fast so a new
// place is reached before the degree closes.
export const OMEGA = {
  q0: 32, q1: 32, q2: 32, q3: 32,
  lipAp: 60, lipLen: 40,
  tipPlace: 80, tipDeg: 70,
  bodyPlace: 60, bodyDeg: 48,
  velum: 26,
}

// Lip contact and release (CMU ARCTIC bdl/slt, research/release-20261216; skill: "Stop releases"). lipContact 1: a lip
// closure is an inelastic contact, so the closing velocity stops there. With 0 (the old rule) the state stopped at 0 but
// kept the velocity of a closure target under 0 (about -10 cm^2/s), which cancelled most of the first 10 ms of the
// release. A planner event may also give the lips an opening speed (lipApV, cm^2/s): the held air pressure and the
// tissue push the lips apart at release, whatever the next sound's target is.
export const ART_KNOBS = { lipContact: 0 }

export const NEUTRAL = { q0: 0, q1: 0, q2: 0, q3: 0, lipAp: 1.4, lipLen: 0.06, tipPlace: PLACE.alveolar, tipDeg: 0, bodyPlace: PLACE.velar, bodyDeg: 0, velum: 0 }

// Larynx tube (epilarynx) of the neutral tract: diameter d0 at the glottis to
// d1 at len (fractions of the tract), then a ramp to the pharynx (1.7 cm).
// gpu-fit.js builds its WGSL from these values. Change: retrain the vowels.
export const LARYNX = { len: 0.13, d0: 0.5, d1: 0.6, ramp: 0.05 }

// Per-voice tract geometry (2026-12-21; docs/geckopeach-geometry-20261221.md; geckopeach skill, "Tract geometry").
// voices.js `geometry`: a name in this table (or an object of the same form); the voice then plays the vowel shapes of
// the same name in data/vowels.json. No geometry: the tract of LARYNX, ACOUSTIC and the voice's own tractCm. Fields
// (all but tractCm optional; places and lengths are fractions of this tract):
//   tractCm    tract length in place of the voice's own tractCm
//   nominalCm  length that scales the tables of the formant backend (default: the tract's length)
//   larynx     { len, d0, d1, ramp } in place of LARYNX
//   side       { at, len, area } of the piriform branch in place of ACOUSTIC.sideAt, sideLen, sideArea
//   modeStart  where the vowel modes begin (default MODE_START)
//   modes      4 rows of J numbers: shape mode k is sum_j modes[k][j] cos((j + 1) pi u), in place of cos((k + 1) pi u)
//   rg         reflection of the closed glottis in place of GLOTTAL_REFLECTION
//   viscous    boundary-layer loss per cm in place of ACOUSTIC.viscous (a longer larynx tube has more narrow sections)
//   outGain    level of the tube against the sources that bypass it, in place of ACOUSTIC.outGain
// tract-core.js, transfer.js, gpu-fit.js (WGSL) and formant.js read the same object.
// man168: 16.8 cm (46 sections at 48 kHz), larynx tube 3.0 cm, piriform branch 1.46 cm, closed glottis 0.97, F4 in the vowel
// fit. The old man's tube (15.8 cm, 2.05 cm, 2.19 cm, 0.9, F1-F3) had F4 at 3.7-4.0 kHz with the 3-3.5 kHz band 22 dB under
// CMU ARCTIC bdl. modes: the 4 main directions of 12 vowels fitted with 6 cosines (SVD), near cos 1-4 with some cos 5-6.
export const GEOMETRIES = {
  man168: {
    tractCm: 16.8,
    nominalCm: 15.8,
    larynx: { len: 0.17888, d0: 0.5, d1: 0.6, ramp: 0.04711 },
    side: { at: 0.19565, len: 0.08696, area: 0.6 },
    rg: 0.97,
    viscous: 0.0015,
    modes: [
      [0.961, -0.07281, -0.00625, -0.0063, 0.25624, 0.07375],
      [-0.07281, 0.81997, -0.01058, 0.00349, 0.38612, 0.41609],
      [-0.00625, -0.01058, 0.99897, -0.00139, 0.04338, 0.00492],
      [-0.0063, 0.00349, -0.00139, 0.99371, 0.0733, -0.08436],
    ],
  },
}
export function geometryOf(voice) {
  const g = typeof voice.geometry === 'string' ? GEOMETRIES[voice.geometry] : voice.geometry
  if (voice.geometry && !g) throw new Error('unknown tract geometry ' + voice.geometry)
  return g || (voice.pharynx && voice.pharynx !== 1 ? { pharynx: voice.pharynx } : null)
}

// Neutral diameter (cm) at x: larynx tube, pharynx, oral cavity.
function neutralDiameter(x, L = LARYNX) {
  if (x < L.len) return L.d0 + (x / L.len) * (L.d1 - L.d0)
  if (x < L.len + L.ramp) return L.d1 + ((x - L.len) / L.ramp) * (1.7 - L.d1)
  return 1.7
}

export const MODE_START = 0.08
export const MODE_END = 0.99

// Raised-cosine bump of half-width w around c.
function bump(x, c, w) {
  const u = (x - c) / w
  return Math.abs(u) >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * u)
}

// Non-uniform tract scaling (2026-12-15; geckopeach skill, "Vowel geometry"). The model coordinate u (0 = glottis,
// 1 = lips) is the man's tract. A voice with geom.pharynx = r < 1 has its pharynx (u below PHARYNX_U) scaled r
// times as much as its oral cavity, relative to the man: section centre x (fraction of that voice's own tract) maps
// to u piecewise linearly. Larynx, modes, constriction places and lips are all placed in u, so a shape keeps its
// anatomy. PHARYNX_U 0.524: Fant (1966, STL-QPSR 7(4):22-30), man, [i], pharynx 9.1 cm, mouth 8.25 cm.
export const PHARYNX_U = 0.524
export function tractWarp(geom) {
  const r = geom?.pharynx
  if (!r || r === 1) return null
  const f = (PHARYNX_U * r) / (PHARYNX_U * r + (1 - PHARYNX_U)) // physical share of the pharynx in this tract
  return (x) => (x < f ? (x * PHARYNX_U) / f : PHARYNX_U + ((x - f) * (1 - PHARYNX_U)) / (1 - f))
}

// Fill diam (cm) from a state object or vector. Returns diam.
// geom: optional { pharynx } (tractWarp) and the fields of GEOMETRIES; without it, the man's uniform tract.
export function shapeDiameters(s, n, diam = new Float64Array(n), geom = null) {
  const warp = tractWarp(geom)
  const get = Array.isArray(s) || ArrayBuffer.isView(s) ? (k) => s[IDX[k]] : (k) => s[k]
  let q = [get('q0'), get('q1'), get('q2'), get('q3')]
  if (s.q4 !== undefined) q.push(s.q4, s.q5) // two finer modes: only the network voice has them (control-voice.js)
  if (geom?.modes) {
    const M = geom.modes
    q = M[0].map((_, j) => q[0] * M[0][j] + q[1] * M[1][j] + q[2] * M[2][j] + q[3] * M[3][j])
  }
  const nq = q.length
  const larynx = geom?.larynx || LARYNX
  const ms = geom?.modeStart ?? MODE_START
  const lipAp = get('lipAp')
  const lipLen = get('lipLen')
  const tipPlace = get('tipPlace')
  const tipDeg = get('tipDeg')
  const bodyPlace = get('bodyPlace')
  const bodyDeg = get('bodyDeg')
  for (let i = 0; i < n; i++) {
    const x = warp ? warp((i + 0.5) / n) : (i + 0.5) / n
    let d = neutralDiameter(x, larynx)
    if (x > ms && x < MODE_END) {
      const u = (x - ms) / (MODE_END - ms)
      // Taper the modes to zero at both ends so the larynx and lips stay set apart.
      const taper = Math.min(1, 4 * u, 6 * (1 - u))
      let m = 0
      for (let k = 0; k < nq; k++) m += q[k] * Math.cos((k + 1) * Math.PI * u)
      d += m * taper
    }
    d = Math.max(0.08, d)
    // Tongue body constriction (velar/palatal), wide.
    // A degree above 1 widens the closed region instead of being capped at 1:
    // with a cap, no section centre sits exactly on the place, so a closure was
    // never complete (fault 7 in the skill).
    if (bodyDeg > 0) d *= Math.max(0, 1 - bodyDeg * bump(x, bodyPlace, 0.11))
    // Tongue tip / blade constriction, narrow.
    if (tipDeg > 0) d *= Math.max(0, 1 - tipDeg * bump(x, tipPlace, 0.06))
    // Lips: the last lipLen of the tract. A section partly inside the lip
    // region is blended by its covered fraction, so formants change smoothly
    // with lipLen (a hard edge made F1 jump 15% for a 1e-4 change).
    const cover = warp
      ? Math.min(1, Math.max(0, warp((i + 1) / n) - (1 - lipLen)) / (warp((i + 1) / n) - warp(i / n)))
      : Math.min(1, Math.max(0, (i + 1) / n - (1 - lipLen)) * n)
    if (cover > 0) d = d * (1 - cover) + Math.min(d, Math.max(0, lipAp)) * cover
    diam[i] = Math.max(0, d)
  }
  return diam
}

export function diametersToAreas(diam, areas = new Float64Array(diam.length)) {
  for (let i = 0; i < diam.length; i++) areas[i] = diam[i] * diam[i]
  return areas
}

// Second-order critically damped articulators.
export class Articulators {
  constructor() {
    this.n = ART.length
    this.x = Float64Array.from(ART, (a) => NEUTRAL[a])
    this.v = new Float64Array(this.n)
    this.target = Float64Array.from(this.x)
    this.omega = Float64Array.from(ART, (a) => OMEGA[a])
    this.speed = 1
    this.speedC = 1 // consonant articulators only (planner.js RATE_KNOBS.artSpeedC)
  }
  set(targets) {
    for (const k in targets) if (k in IDX) this.target[IDX[k]] = targets[k]
    if (targets.lipApV > 0) this.v[IDX.lipAp] = Math.max(this.v[IDX.lipAp], targets.lipApV)
  }
  step(dt) {
    // Semi-implicit Euler, sub-stepped for stability at high stiffness.
    const sub = 2
    const h = dt / sub
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < this.n; i++) {
        const w = this.omega[i] * this.speed * (i < MODES ? VOICE_KNOBS.vowelSpeed : this.speedC)
        const a = w * w * (this.target[i] - this.x[i]) - 2 * w * this.v[i]
        this.v[i] += a * h
        this.x[i] += this.v[i] * h
      }
    }
    // Closure degree may overshoot past contact (as tissue compresses); clamp.
    const td = IDX.tipDeg
    const bd = IDX.bodyDeg
    if (this.x[td] < 0) this.x[td] = 0
    if (this.x[bd] < 0) this.x[bd] = 0
    if (this.x[IDX.lipAp] < 0) {
      this.x[IDX.lipAp] = 0
      if (ART_KNOBS.lipContact && this.v[IDX.lipAp] < 0) this.v[IDX.lipAp] = 0
    }
    if (this.x[IDX.velum] < 0) this.x[IDX.velum] = 0
  }
}
