// Geckopeach DSP core: glottal source and vocal tract, sample by sample.
// Plain ES module with no Web API use, so the AudioWorklet, the main thread
// and Node (tools/*.mjs) run the same code. Design and sources:
// docs/geckopeach-20261215.md; the geckopeach skill.

import { CONS_KNOBS as K } from './phonemes.js'
import { VOICE_KNOBS } from './voices.js'
import { LARYNX } from './articulators.js'

export const SOUND_SPEED = 35000 // cm/s, warm humid air
export const STEPS_PER_SAMPLE = 2 // tract steps per audio sample

// Section length in cm for an audio rate: a wave moves one section per step.
export const sectionLength = (fs) => SOUND_SPEED / (fs * STEPS_PER_SAMPLE)
// Lip reflection from the lip opening area (cm^2), the old constant-in-
// frequency end (ACOUSTIC.radiation 0). A small opening radiates little and
// reflects almost all; a wide one radiates more. With a constant -0.85,
// rounded vowels had F1 bandwidths of 400 Hz or more.
export const LIP = { small: -0.97, large: -0.85, area: 6 }
export const lipReflectionFor = (a) => LIP.small - (LIP.small - LIP.large) * Math.min(1, Math.max(0, a) / LIP.area)
export const GLOTTAL_REFLECTION = 0.9

// Acoustic losses and side branches. transfer.js reads the same object, so the
// closed form stays the filter that Tract runs. Change any value: retrain the
// vowels (tools/train-vowels.mjs). Why each one and what it did: the geckopeach
// skill, "Acoustics".
export const ACOUSTIC = {
  // Lip radiation load: 1 = Flanagan's parallel R-L piston load (Flanagan 1972,
  // Speech Analysis Synthesis and Perception, 3.4), as a first-order reflection
  // filter (bilinear transform at the tract step rate). Reflection is close to
  // -1 at low frequencies and falls above ka = 1, so F3 and above lose energy
  // through the mouth and widen, as in speech. 0 = lipReflectionFor (constant).
  radiation: 1,
  radScale: 1, // multiplies the radiation inertance (end correction)
  // Piriform fossae: one closed side tube (both fossae together) joined to the
  // hypopharynx. It puts an antiresonance near c/(4 len) and pulls F4/F5 down
  // (Dang and Honda 1997, JASA 101:456). sideArea 0 = no branch.
  sideAt: 0.14, // junction place, fraction of the tract from the glottis
  sideLen: 0.13, // length, fraction of the tract length
  sideArea: 0.6, // cm^2
  // Level of sound radiated from the tube (lips and nostrils). The losses above
  // took vowels 10.6 dB down; this restores their level against the sources
  // that bypass the tube (lip-jet noise, bursts at the lips, the voice bar).
  outGain: 3.85, // 3.4 until 2026-12-16; the walls (below) took the vowels 1.1 dB down against the bypass sources
  loss: 0.999, // per step, frequency independent (walls); with viscous below it sets B1 and B2 (was 0.998 alone until 2026-12-16)
  // Boundary-layer (viscous and thermal) loss that depends on the section: attenuation per cm alpha = viscous / r
  // (r = sqrt(A / pi), cm), so narrow sections (larynx tube, constrictions) lose more than wide ones. Physical
  // value near 1.5 kHz for a smooth tube: about 1.1e-3 (Flanagan 1972, 3.2). 0.003 with loss 0.999 raised UTMOS22
  // (geckopeach skill, "Spectrum and losses"). 0 = off (flat loss only).
  viscous: 0.003,
  viscousMinR: 0.05, // cm: r floor, so a closed section does not divide by zero
  // Frequency-rising part of the boundary-layer loss (2026-12-16, bandwidth work; the geckopeach skill, "Bandwidths").
  // Viscous and thermal losses grow as sqrt(f), so B2 and B3 widen more than B1; the flat losses above widen all
  // formants alike (engine B2/B3 were 105/188 Hz against CMU ARCTIC bdl 150/231, B1 matched). A per-section filter
  // costs too much CPU, so the rise is lumped once per round trip at the glottal end: the closed-glottis reflection
  // runs through a first-order high shelf, 1 at DC falling to 1 - hfLoss far above hfLossHz. Minimum phase, so its
  // delay is small (about hfLoss / (2 pi hfLossHz / step rate) steps); transfer.js and the WGSL include it exactly.
  // 0 = off.
  hfLoss: 0,
  hfLossHz: 2000,
  // Yielding walls (2026-12-16, bandwidth work; the geckopeach skill, "Bandwidths"). The soft tissue of the tract
  // walls moves with the pressure: a mass-resistance load per unit wall area (Ishizaka, French and Flanagan 1975, JASA
  // 58:1324: relaxed cheek about 1.5-2 g/cm^2, 800-1600 dyn s/cm^3). It raises F1 of closed vowels, widens B1 most
  // when F1 is low (B1 wall share about B_w (F_w / F1)^2) and sets a closed tract's lowest resonance near 180-200 Hz
  // instead of 0, so near a closure F1 is damped instead of ringing low. Lumped every wallEvery junctions as a third
  // port (as the piriform branch), its load a first-order filter in w = z^2 with a delay of one audio sample.
  // wall: scale on the port admittance; 0 = off (rigid walls, as before 2026-12-16). 0.7 (with outGain 3.85) raised UTMOS22
  // for the woman by 0.08 +- 0.02, man +0.01; docs/geckopeach-bandwidth-20261216.md.
  wall: 0.7,
  wallMass: 1.5, // g/cm^2
  wallRes: 1000, // dyn s/cm^3
  wallEvery: 3, // junctions
  wallMinA: 1, // cm^2: the wall perimeter is at least that of this area (a closure still has walls)
  // Boundary-layer loss in the nose (2026-12-16, bandwidth work 2; the geckopeach skill, "Nasal losses"). Until then the
  // nasal branch (and the piriform branch) had the flat `loss` only, so a nasal murmur or a nasalised vowel rang with
  // narrow resonances while the oral tract lost viscous / r per cm. Each nasal section now loses as the oral sections
  // do: loss times exp(-viscous noseViscous dx / r), r from its area (the velum port included). 0 = flat only (before).
  // The closed form (velum closed) does not see the nose, so the vowels need no retraining.
  noseViscous: 1,
}
// Lateral channel (2026-12-20; the geckopeach skill, "Lateral channel"): during /l/ the tongue tip touches the ridge in
// the midline and the air goes round its sides, so the cavity behind and above the contact is a closed side pocket
// (Fant 1960; Zhang and Espy-Wilson 2004, JASA 115:1274). Modelled as a second closed uniform side tube (as the piriform
// branch) joined at `at`, `len` long (fractions of the tract, so it scales with the voice), whose port area is a control
// value per block (VoiceCore.setControl c.lateral, cm^2; planner CONS_KNOBS latArea, 0 = off). With the port area 0
// the branch does nothing and costs nothing. Read when a Tract is built; transfer.js and the WGSL read the same object.
// Geometry from the closed-form fit: docs/geckopeach-lateral-20261220.md.
export const LATERAL_KNOBS = { at: 0.75, len: 0.23 }
export const LATERAL_KNOB_RANGES = { at: [0.6, 0.9], len: [0.04, 0.32] }
// Nasal branch (2026-12-21 physics audit, docs/geckopeach-physics-20261221.md; skill: "Physics audit"). at: the velum
// junction, fraction of the tract from the glottis (0.4 = the old place, below the pharynx/mouth division at 0.524);
// piston 1: the nostrils end in the piston radiation load of their area, as the lips; 0 = the constant reflection -0.9.
// The closed form (velum shut) sees neither, so no retraining. Read when a Tract is built. at 0.4, piston 0 = off.
export const NASAL_KNOBS = { at: 0.4, piston: 0 }
export const NASAL_KNOB_RANGES = { at: [0.4, 0.55], piston: [0, 1] }
// Repairs of the tract against its closed form (2026-12-23; docs/geckopeach-tract-20261223.md). Each is off at 0: the live
// voices were tuned without them. Read when a Tract is built (a voice can set it in its `values`).
//   noiseExact 1: a turbulence source in front of section i is a pressure source: its backward wave goes through the junction
//     behind it and partly comes back. Off, that wave skips the junction, so a source just in front of a narrow place (/s/,
//     /sh/) is about 13 dB too strong and has another spectrum. With it on, noiseAt can be a fraction (two sections share it).
export const TRACT_KNOBS = { noiseExact: 0 }
export const TRACT_KNOB_RANGES = { noiseExact: [0, 1] }
export function velumJunction(n, geom = null) {
  let v = Math.round(n * NASAL_KNOBS.at)
  if (NASAL_KNOBS.at !== 0.4) while (wallJunctions(n, geom).includes(v) || v === latJunction(n, geom) || v === sideJunction(n, geom)) v++
  return v
}
export const RHO_C = 1.14e-3 * SOUND_SPEED // g/(cm^2 s): characteristic impedance of air times area

// Wall ports (ACOUSTIC.wall) of an n-section tract: junction indices (not the velum or side-branch junctions).
export function wallJunctions(n, geom = null) {
  if (!ACOUSTIC.wall) return []
  const out = []
  const v = Math.round(n * 0.4)
  const sp = sideAreaOf(geom) > 0 ? sideJunction(n, geom) : -1
  for (let i = ACOUSTIC.wallEvery; i < n; i += ACOUSTIC.wallEvery) if (i !== v && i !== sp) out.push(i)
  return out
}
// Port admittance (an area, cm^2) of the wall lumped at a junction between sections of areas a and b.
export function wallPortArea(a, b, fs) {
  const A = Math.max(ACOUSTIC.wallMinA, (a + b) / 2)
  const perim = 2 * Math.sqrt(Math.PI * A)
  return (ACOUSTIC.wall * RHO_C * perim * ACOUSTIC.wallEvery * sectionLength(fs)) / ACOUSTIC.wallRes
}
// Wall load reflection G(w) = c (1 - 1/w) / ((1 + c) + (1 - c)/w), c = fs tau, tau = mass / resistance (bilinear,
// at the audio rate): 0 at DC (the port resistance matches the wall's), +1 (rigid) at high frequency.
export function wallFilter(fs) {
  const c = (fs * ACOUSTIC.wallMass) / ACOUSTIC.wallRes
  return [c / (1 + c), -c / (1 + c), (1 - c) / (1 + c)] // y = b0 x + b1 x1 - a1 y1
}

// High-shelf loss at the glottal end (ACOUSTIC.hfLoss): H(w) = k (1 - p/w) / (1 - q/w), w = z^2 (one audio sample,
// two tract steps, as the lip filter: a filter in z couples the even and odd step lattices and the output left the
// closed form by 0.3 dB). H(1) = 1, H(-1) = 1 - hfLoss. Returns null when off.
export function glottalShelf(fs, out = new Float64Array(3)) {
  const d = ACOUSTIC.hfLoss
  if (!d) return null
  const q = Math.exp((-2 * Math.PI * ACOUSTIC.hfLossHz) / fs)
  const a = ((1 - d) * (1 + q)) / (1 - q)
  const p = (a - 1) / (a + 1)
  out[0] = (1 - q) / (1 - p)
  out[1] = p
  out[2] = q
  return out
}

// Per-step loss of a section of area A (cm^2) at the audio rate fs: ACOUSTIC.loss times exp(-alpha dx).
// geom.viscous (articulators.js GEOMETRIES) replaces ACOUSTIC.viscous.
export const viscousOf = (geom) => geom?.viscous ?? ACOUSTIC.viscous
export function sectionLoss(A, fs, geom = null) {
  const g = ACOUSTIC.loss
  const v = viscousOf(geom)
  if (!v) return g
  const r = Math.max(ACOUSTIC.viscousMinR, Math.sqrt(Math.max(0, A) / Math.PI))
  return g * Math.exp((-v * sectionLength(fs)) / r)
}

// First-order lip reflection filter (b0, b1, a1) for a lip area A (cm^2) at the
// audio rate F: R(w) = (b0 + b1/w) / (1 + a1/w), w = z^2 (two tract steps, one
// sample). The tract runs 2 steps per sample and the output sums them; a filter
// in w keeps the even and odd steps apart, as the rest of the tract does, so the
// summed output stays exactly the closed form (a filter in z made it 0.9 dB off
// above 4 kHz). Normalised radiation
// impedance z_r = s l r / (r + s l), l = 8 sqrt(A) / (3 pi^1.5 c) (inertance),
// r = 128 / (9 pi^2) (resistance); R = (z_r - 1) / (z_r + 1).
export function lipFilter(A, F, out = new Float64Array(3)) {
  const l = (ACOUSTIC.radScale * 8 * Math.sqrt(Math.max(1e-4, A))) / (3 * Math.PI ** 1.5 * SOUND_SPEED)
  const r = 128 / (9 * Math.PI * Math.PI)
  const K = 2 * F * l
  const d0 = K * (r + 1) + r
  out[0] = (K * (r - 1) - r) / d0
  out[1] = (-K * (r - 1) - r) / d0
  out[2] = (-K * (r + 1) + r) / d0
  return out
}
// Side branch geometry in sections for an n-section tract. geom: a voice's tract geometry (articulators.js GEOMETRIES) or null.
export const sideJunction = (n, geom = null) => Math.max(2, Math.round(n * (geom?.side?.at ?? ACOUSTIC.sideAt)))
export const sideSections = (n, geom = null) => Math.max(1, Math.round(n * (geom?.side?.len ?? ACOUSTIC.sideLen)))
export const sideAreaOf = (geom) => geom?.side?.area ?? ACOUSTIC.sideArea
// Lateral branch junction (LATERAL_KNOBS.at), moved forward off a wall, velum or piriform junction; and its length.
export function latJunction(n, geom = null) {
  const w = wallJunctions(n, geom)
  const v = Math.round(n * 0.4)
  const sp = sideAreaOf(geom) > 0 ? sideJunction(n, geom) : -1
  let j = Math.max(2, Math.min(n - 2, Math.round(n * LATERAL_KNOBS.at)))
  while ((w.includes(j) || j === v || j === sp) && j < n - 2) j++
  return j
}
export const latSections = (n) => Math.max(1, Math.round(n * LATERAL_KNOBS.len))
export const sectionsFor = (tractCm, fs) => Math.max(16, Math.round(tractCm / sectionLength(fs)))

// xorshift32: deterministic noise, so renders and tests repeat.
export function makeRng(seed = 1) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s >>>= 0
    s ^= s >>> 17
    s ^= s << 5
    s >>>= 0
    return (s / 4294967296) * 2 - 1
  }
}

// Two-pole resonator (constant peak gain), used to colour noise.
export class Bandpass {
  constructor() {
    this.b0 = 0
    this.a1 = 0
    this.a2 = 0
    this.y1 = 0
    this.y2 = 0
  }
  set(freq, bw, fs) {
    const r = Math.exp((-Math.PI * bw) / fs)
    const th = (2 * Math.PI * Math.min(freq, fs * 0.45)) / fs
    this.a1 = 2 * r * Math.cos(th)
    this.a2 = -r * r
    this.b0 = (1 - r * r) * 0.5
  }
  run(x) {
    const y = this.b0 * x + this.a1 * this.y1 + this.a2 * this.y2
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

// Peaking filter (RBJ cookbook biquad): gain dB at f0, unity far from it. Shapes the turbulence source per
// place of articulation (CONS_KNOBS *Pk, *PkDb, pkQ; fitted by tools/obstruents.py).
export class Peaking {
  constructor() {
    this.b0 = 1
    this.b1 = 0
    this.b2 = 0
    this.a1 = 0
    this.a2 = 0
    this.x1 = 0
    this.x2 = 0
    this.y1 = 0
    this.y2 = 0
  }
  set(f0, db, q, fs) {
    const A = 10 ** (db / 40)
    const w = (2 * Math.PI * Math.min(f0, fs * 0.45)) / fs
    const al = Math.sin(w) / (2 * q)
    const a0 = 1 + al / A
    this.b0 = (1 + al * A) / a0
    this.b1 = (-2 * Math.cos(w)) / a0
    this.b2 = (1 - al * A) / a0
    this.a1 = this.b1
    this.a2 = (1 - al / A) / a0
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

// Second-order low-pass (RBJ cookbook biquad, Q 0.707). Two in series cut all frication above noiseTop.
export class Lowpass2 {
  constructor() {
    this.b0 = 1
    this.b1 = 0
    this.b2 = 0
    this.a1 = 0
    this.a2 = 0
    this.x1 = 0
    this.x2 = 0
    this.y1 = 0
    this.y2 = 0
  }
  set(f0, fs) {
    const w = (2 * Math.PI * Math.min(f0, fs * 0.45)) / fs
    const al = Math.sin(w) / (2 * Math.SQRT1_2)
    const c = Math.cos(w)
    const a0 = 1 + al
    this.b0 = (1 - c) / 2 / a0
    this.b1 = (1 - c) / a0
    this.b2 = this.b0
    this.a1 = (-2 * c) / a0
    this.a2 = (1 - al) / a0
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

// Liljencrants-Fant glottal flow derivative, parameterised by Rd (Fant 1995).
// The closed form for alpha and E0 follows the Pink Trombone implementation
// (Neil Thapen, MIT licence), which uses the same LF equations.
// room > 0 (SOURCE_KNOBS.returnRoom): a lax pulse (high Rd) with a short return phase closes at Te near or after the end of
// the period, and the flow then stops with a jump. The return phase Ta gets as long as needed so that room x Ta fits after Te:
// 1 - Te = room x Ta, solved for Ra (Te is linear in Ra). A pulse that has the room already is not changed.
// yMin > 0: a pulse with no solution (Te over 1 at a high Rd with a short return phase) keeps the shape at the edge (control-voice.js).
export function lfShape(Rd, returnPhase = 1, room = 0, yMin = 0) {
  Rd = Math.min(2.7, Math.max(0.3, Rd))
  const Rk = 0.224 + 0.118 * Rd
  let Ra = Math.max(0.002, (-0.01 + 0.048 * Rd) * returnPhase)
  if (room > 0) Ra = Math.max(Ra, ((0.22 * Rd * (1 + Rk)) / (Rk * (0.5 + 1.2 * Rk)) - 1) / ((2 * (1 + Rk)) / Rk - room))
  const Rg = ((Rk / 4) * (0.5 + 1.2 * Rk)) / (0.11 * Rd - Ra * (0.5 + 1.2 * Rk))
  const Ta = Ra
  const Tp = 1 / (2 * Rg)
  const Te = Tp + Tp * Rk
  const epsilon = 1 / Ta
  const shift = Math.exp(-epsilon * (1 - Te))
  const Delta = 1 - shift
  let rhs = (1 / epsilon) * (shift - 1) + (1 - Te) * shift
  rhs /= Delta
  const lower = -(Te - Tp) / 2 + rhs
  const omega = Math.PI / Tp
  const s = Math.sin(omega * Te)
  let y = (-Math.PI * s * -lower) / (Tp * 2)
  if (yMin && !(y > yMin)) y = yMin
  const alpha = Math.log(y) / (Tp / 2 - Te)
  const E0 = -1 / (s * Math.exp(alpha * Te))
  return { Te, epsilon, shift, Delta, alpha, E0, omega }
}

export function lfValue(sh, t) {
  if (t > sh.Te) return (-Math.exp(-sh.epsilon * (t - sh.Te)) + sh.shift) / sh.Delta
  return sh.E0 * Math.exp(sh.alpha * t) * Math.sin(sh.omega * t)
}

// Voice-source knobs (2026-12-16, "computery" sound work; the geckopeach skill, "Voice source"). Every knob at
// its OFF value gives the old source byte for byte. Read at use time, like the other *_KNOBS tables.
export const SOURCE_KNOBS = {
  rdF0: 0, // Rd x (f0 / voice f0)^-rdF0: a higher pitch is tenser, a phrase-final low is laxer (Fant's Rd model)
  rdLoud: 0, // Rd x voicing^-rdLoud: a louder syllable is tenser, so more high-frequency energy (a voice's rdLoud wins)
  loudFloor: 0.2, // rdLoud: voicing below this counts as this (caps the laxing at onsets and offsets)
  rdOnset: 0, // Rd x (1 + rdOnset) at a voicing onset, decaying over onsetMs (breathy onsets)
  onsetMs: 60,
  aspPulse: 0, // 1 = breath noise follows the glottal flow pulse (rises to Tp, falls to Te); 0 = an on/off open-phase gate
  aspFloor: 0.3, // share of breath noise in the closed phase
  openR: 0.9, // glottal reflection at the peak of the flow (source-tract interaction); 0.9 = none. A voice's openR field wins
  // (and its older on/off openReflection wins over both)
  drift: 0, // cents (RMS) of slow 1/f-like f0 drift (three bands at 0.2, 0.8, 3 Hz); 0 = the old damped random walk
  jitterLow: 0, // extra jitter at low voicing (soft syllables, offsets): jitter x (1 + jitterLow (1 - voicing))
  creakF0: 0.84, // creak starts below this share of the voice's f0 (only voices with a creak field)
  rdMin: 0.3,
  returnRoom: 0, // time constants of the LF return phase that must fit between closure and the end of the period (lfShape room; 3 = 95 % closed)
  hfNoise: 0, // aperiodic voice component: high-passed noise at this level re the pulse, in the open phase (flow-gated)
  hfHz: 2000, // corner of the second-order high-pass on hfNoise
  hfFloor: 0.2, // share of hfNoise in the closed phase
  hfTop: 0, // second-order low-pass corner of hfNoise, Hz (0 = none: flat to 24 kHz, 5 to 10 dB over real vowels above 8 kHz)
  // Subglottal coupling (2026-12-16, bandwidth work; the geckopeach skill, "Bandwidths"): when the glottal reflection
  // falls below GLOTTAL_REFLECTION (open phase with openR, abducted glottis), the energy it no longer reflects goes
  // into a trachea (a uniform lossy tube, quarter-wave resonances near 470, 1400, 2300 Hz for the man) and part of it
  // comes back. 0 = off (the lost energy is absorbed, as before). The closed phase is unchanged, so transfer.js and
  // the trained vowels are unchanged.
  subglottal: 0, // share of the transmission sqrt(GLOTTAL_REFLECTION^2 - r^2) into the trachea (0..1)
  subLen: 1.19, // trachea length, times the tract length (man 18.8 cm: Sg2 = 3c / 4 len = 1.4 kHz)
  subR: -0.6, // reflection at the lung end (bronchi widen: pressure release, lossy), once per round trip
  subSrc: 0, // the glottal flow also drives the trachea (opposite sign), as a share of its drive into the tract
}
export const SOURCE_KNOB_RANGES = {
  rdF0: [0, 1.5],
  rdLoud: [0, 1],
  loudFloor: [0.1, 1],
  rdOnset: [0, 1.5],
  onsetMs: [20, 150],
  aspPulse: [0, 1],
  aspFloor: [0, 1],
  openR: [0.3, 0.9],
  drift: [0, 40],
  jitterLow: [0, 3],
  creakF0: [0.7, 0.95],
  rdMin: [0.3, 0.6],
  returnRoom: [0, 4],
  hfNoise: [0, 1],
  hfHz: [500, 5000],
  hfFloor: [0, 1],
  hfTop: [0, 12000],
  subglottal: [0, 1],
  subLen: [0.8, 1.5],
  subR: [-0.95, 0],
  subSrc: [0, 1],
}
const SK = SOURCE_KNOBS
const DRIFT_HZ = [0.2, 0.8, 3]

// Glottis: one LF pulse per period. Period-level jitter and shimmer, a slow
// f0 wander, and aspiration noise gated by the open phase.
export class Glottis {
  constructor(fs, rng) {
    this.fs = fs
    this.rng = rng
    // Source knobs for this voice: SOURCE_KNOBS, or a voice's own overrides on top of it (voices.js source; engine.js).
    this.sk = SK
    this.t = 0 // position in the period, 0..1
    this.f0 = 120
    this.periodF0 = 120
    this.periodAmp = 1
    this.shape = lfShape(1.2)
    this.wander = 0
    this.wanderV = 0
    this.aspBp = new Bandpass()
    this.aspBp.set(2500, 3000, fs)
    // Turbulence at an abducted glottis (/h/, stop aspiration) has its own source band (CONS_KNOBS aspHz, aspBw);
    // aspiration during voicing (breathiness) keeps aspBp.
    this.turbBp = new Bandpass()
    this.turbLp = new Lowpass2()
    this.turbKey = ''
    // Targets, written by the voice every control block.
    this.target = { f0: 120, Rd: 1.2, voicing: 0, aspiration: 0, turb: 0, jitter: 0.006, shimmer: 0.04, vibratoHz: 0, vibratoDepth: 0 }
    this.vibPhase = 0
    this.returnScale = 1 // per voice (voices.js returnScale), set by engine.js
    this.baseF0 = 0 // the voice's f0 (engine.js); 0 = the source does not depend on pitch
    this.creak = 0 // per voice (voices.js creak), set by engine.js
    this.drifts = [0, 0, 0]
    this.vSlow = 0
    this.odd = 0
    this.flow = 0 // flow-pulse gate, 0..1 (aspPulse, openR, hfNoise)
    this.hfHp = new Highpass2()
    this.hfKey = 0
    this.hfLp = new Lowpass2()
    this.hfTopKey = 0
  }
  newPeriod() {
    const g = this.target
    let jit = g.jitter
    if (this.sk.jitterLow) jit *= 1 + this.sk.jitterLow * Math.max(0, 1 - Math.min(1, g.voicing))
    let Rd = g.Rd * VOICE_KNOBS.rdScale
    let pmul = 1
    let amul = 1
    const f0rel = this.baseF0 > 0 ? this.f0 / this.baseF0 : 1
    if (this.sk.rdF0 && this.baseF0 > 0) Rd *= Math.pow(f0rel, -this.sk.rdF0)
    const rdLoud = this.rdLoud ?? this.sk.rdLoud
    if (rdLoud) Rd *= Math.pow(Math.min(2, Math.max(this.sk.loudFloor, g.voicing)), -rdLoud)
    if (this.sk.rdOnset && g.voicing > 0.05) Rd *= 1 + this.sk.rdOnset * Math.max(0, 1 - this.vSlow / g.voicing)
    const cOn = g.creakOn || 0
    if ((this.creak > 0 && this.baseF0 > 0 && f0rel < this.sk.creakF0) || cOn > 0) {
      // Creak (vocal fry) at a low phrase end: alternate long/short, strong/weak periods (diplophonia), a pressed
      // pulse and more jitter. c rises from 0 at creakF0 to 1 a fifth of the voice's f0 lower.
      // cOn: creak asked for by the score (planner VOWEL_KNOBS onsetCreak: a creaky vowel onset after silence), with
      // the period also lengthened (f0 down by 0.25 x cOn); 0 = off.
      let c = this.creak > 0 && this.baseF0 > 0 && f0rel < this.sk.creakF0 ? Math.min(1, (this.sk.creakF0 - f0rel) / 0.2) * this.creak : 0
      if (cOn > 0) {
        c = Math.max(c, Math.min(1, cOn))
        pmul = 1 - 0.25 * Math.min(1, cOn)
      }
      this.odd ^= 1
      pmul *= 1 + (this.odd ? 0.12 : -0.12) * c
      amul = 1 - (this.odd ? 0.45 : 0) * c
      Rd *= 1 - 0.35 * c
      jit *= 1 + 3 * c
    }
    const j = 1 + jit * this.rng()
    if (this.sk.drift > 0) {
      // 1/f-like drift: three first-order bands, equal power, updated once per period.
      const T = 1 / Math.max(30, this.f0)
      let c = 0
      for (let i = 0; i < 3; i++) {
        const a = Math.exp(-2 * Math.PI * DRIFT_HZ[i] * T)
        this.drifts[i] = a * this.drifts[i] + Math.sqrt(1 - a * a) * 1.732 * this.rng()
        c += this.drifts[i]
      }
      this.periodF0 = Math.max(30, this.f0 * j * pmul * Math.pow(2, (c * this.sk.drift) / 1.732 / 1200))
    } else this.periodF0 = Math.max(30, this.f0 * j * (1 + this.wander) * pmul)
    this.periodAmp = (1 + g.shimmer * this.rng()) * amul
    this.shape = lfShape(Math.max(this.sk.rdMin, Rd), VOICE_KNOBS.returnPhase * this.returnScale, this.sk.returnRoom)
    this.shape.Tp = Math.PI / this.shape.omega
  }
  // Returns the source sample; this.openness is the open-phase gate (0..1).
  step() {
    const g = this.target
    if (!this.sk.drift) {
      // Slow wander: a damped random walk, about 1% of f0.
      this.wanderV += 0.00002 * this.rng() - 0.0005 * this.wanderV
      this.wander += this.wanderV / this.fs
      this.wander *= 0.99995
    }
    if (this.sk.rdOnset) this.vSlow += (g.voicing - this.vSlow) * (1 - Math.exp(-1000 / (this.sk.onsetMs * this.fs)))
    this.vibPhase += (2 * Math.PI * g.vibratoHz) / this.fs
    const vib = g.vibratoDepth ? Math.pow(2, (g.vibratoDepth * Math.sin(this.vibPhase)) / 12) : 1
    this.f0 = g.f0 * vib
    this.t += this.periodF0 / this.fs
    if (this.t >= 1) {
      this.t -= 1
      this.newPeriod()
    }
    const sh = this.shape
    const v = lfValue(sh, this.t) * this.periodAmp * g.voicing
    this.openness = this.t < sh.Te ? 1 : 0.25
    if (this.sk.aspPulse || this.sk.hfNoise || this.needFlow || this.sk.openR < GLOTTAL_REFLECTION) {
      // Glottal flow pulse, approximately: rises to its peak at Tp, falls to closure at Te.
      const t = this.t
      const Tp = sh.Tp || Math.PI / sh.omega
      this.flow = t < Tp ? Math.sin((0.5 * Math.PI * t) / Tp) ** 2 : t < sh.Te ? Math.cos((0.5 * Math.PI * (t - Tp)) / (sh.Te - Tp)) ** 2 : 0
    }
    const w = this.rng()
    const n = this.aspBp.run(w)
    const key = K.aspHz + ',' + K.aspBw + ',' + K.aspLp
    if (key !== this.turbKey) {
      this.turbKey = key
      this.turbBp.set(K.aspHz, K.aspBw, this.fs)
      this.turbLp.set(K.aspLp, this.fs)
    }
    const nt = K.aspLp < 19000 ? this.turbLp.run(this.turbBp.run(w)) : this.turbBp.run(w)
    let asp
    if (this.sk.aspPulse) {
      // Breath noise follows the flow through the vibrating glottis; the jet through an abducted glottis does not.
      const vv = Math.min(1, g.voicing)
      const gate = 1 - this.sk.aspPulse * vv + this.sk.aspPulse * vv * (this.sk.aspFloor + (1 - this.sk.aspFloor) * this.flow)
      asp = (n * g.aspiration * gate * 1.2 + nt * g.turb * (0.3 + 0.7 * this.openness * Math.min(1, g.voicing + 0.4))) * 0.6
    } else asp = (n * g.aspiration + nt * g.turb) * (0.3 + 0.7 * this.openness * Math.min(1, g.voicing + 0.4)) * 0.6
    if (this.sk.hfNoise) {
      // Aperiodic component of voicing (real voices are noisy above 2-3 kHz; WORLD resynthesis of CMU ARCTIC bdl with
      // the aperiodicity removed lost 0.25 UTMOS22): high-passed noise riding on the flow pulse, scaled with voicing.
      if (this.hfKey !== this.sk.hfHz) {
        this.hfKey = this.sk.hfHz
        this.hfHp.set(this.sk.hfHz, this.fs)
      }
      let hn = this.hfHp.run(this.rng())
      if (this.sk.hfTop > 0) {
        if (this.hfTopKey !== this.sk.hfTop) this.hfLp.set((this.hfTopKey = this.sk.hfTop), this.fs)
        hn = this.hfLp.run(hn)
      }
      asp += hn * this.sk.hfNoise * g.voicing * this.periodAmp * (this.sk.hfFloor + (1 - this.sk.hfFloor) * this.flow)
    }
    return v + asp
  }
}

// Second-order high-pass (RBJ cookbook biquad, Q 0.707), for the aperiodic voice component.
export class Highpass2 {
  constructor() {
    this.b0 = 1
    this.b1 = 0
    this.b2 = 0
    this.a1 = 0
    this.a2 = 0
    this.x1 = 0
    this.x2 = 0
    this.y1 = 0
    this.y2 = 0
  }
  set(f0, fs) {
    const w = (2 * Math.PI * Math.min(f0, fs * 0.45)) / fs
    const al = Math.sin(w) / (2 * Math.SQRT1_2)
    const c = Math.cos(w)
    const a0 = 1 + al
    this.b0 = (1 + c) / 2 / a0
    this.b1 = -(1 + c) / a0
    this.b2 = this.b0
    this.a1 = (-2 * c) / a0
    this.a2 = (1 - al) / a0
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1
    this.x1 = x
    this.y2 = this.y1
    this.y1 = y
    return y
  }
}

// Kelly-Lochbaum waveguide with a three-port junction to a nasal tract at
// the velum. Each tract step moves a wave one section.
//
// Waves are power-normalised (pressure times sqrt(area)), so each junction
// is a rotation, with k = (A1-A2)/(A1+A2) and t = sqrt(1-k^2):
//   R' = t R - k L;   L' = k R + t L
// and the velum junction is a Householder reflection. Both preserve energy
// for ANY change of area in time. The plain pressure-wave junction does not:
// near a closure the area ratio changes by large factors within a block and
// the waves grew without bound (found 2026-12-15, words with /k/ and /m/).
// For fixed areas the two forms are the same filter, so transfer.js (written
// in pressure waves) gives the same formants.
export class Tract {
  constructor(n, fs, opts = {}) {
    this.n = n
    this.fs = fs
    this.R = new Float64Array(n)
    this.L = new Float64Array(n)
    this.outR = new Float64Array(n + 1)
    this.outL = new Float64Array(n + 1)
    this.A = new Float64Array(n).fill(2)
    this.sA = new Float64Array(n).fill(Math.SQRT2)
    // k[i], t[i] join sections i-1 and i; interpolated over each block.
    this.k = new Float64Array(n + 1)
    this.t = new Float64Array(n + 1).fill(1)
    this.kOld = new Float64Array(n + 1)
    this.tOld = new Float64Array(n + 1).fill(1)
    this.kNew = new Float64Array(n + 1)
    this.tNew = new Float64Array(n + 1).fill(1)
    const geom = (this.geom = opts.geom || null) // per-voice tract geometry (articulators.js GEOMETRIES)
    this.glottalReflection = opts.glottalReflection ?? geom?.rg ?? GLOTTAL_REFLECTION
    this.outGain = geom?.outGain ?? null // null: ACOUSTIC.outGain, read at use time
    this.lipReflection = lipReflectionFor(2)
    this.noseReflection = -0.9
    this.nosePiston = NASAL_KNOBS.piston > 0
    this.noseF = new Float64Array(3) // nostril radiation filter (NASAL_KNOBS.piston), state by step parity as the lips
    this.noseX = new Float64Array(2)
    this.noseYs = new Float64Array(2)
    this.noseY = 0
    this.nosePar = 0
    this.loss = opts.loss ?? ACOUSTIC.loss // per step, frequency independent
    // Per-section loss (ACOUSTIC.viscous), interpolated over each block like k and t.
    this.gs = new Float64Array(n).fill(this.loss)
    this.gOld = new Float64Array(n).fill(this.loss)
    this.gNew = new Float64Array(n).fill(this.loss)
    this.perSection = !opts.loss && viscousOf(geom) > 0
    // Lip radiation filter (ACOUSTIC.radiation): coefficients and state.
    this.radiation = ACOUSTIC.radiation
    this.lipF = new Float64Array(3)
    this.lipX = new Float64Array(2) // input two steps back, by step parity
    this.lipYs = new Float64Array(2) // output two steps back, by step parity
    this.lipY = 0
    this.par = 0
    // Piriform side branch: a closed uniform tube joined at section sideAt.
    this.sideArea = sideAreaOf(geom)
    this.sideAt = sideJunction(n, geom)
    this.ns = sideSections(n, geom)
    // opts.branchScale (control-voice.js): length of the closed pocket, the lateral branch and the nose in sections, as a
    // part of the normal one. The pocket is exact: whole sections and an all-pass of 0.5 to 2.5 steps at its closed end.
    const bs = (this.branchScale = opts.branchScale ?? 0)
    this.sideAp = 0
    this.sideApX = 0
    this.sideApY = 0
    if (bs) {
      const steps = 2 * this.ns * bs
      this.ns = Math.max(1, Math.floor((steps - 0.5) / 2))
      const D = steps - 2 * this.ns
      this.sideAp = (1 - D) / (1 + D)
    }
    this.SR = new Float64Array(this.ns)
    this.SL = new Float64Array(this.ns)
    // Lateral branch (LATERAL_KNOBS): port area set per block by setAreas (0 = off).
    this.latArea = 0
    this.latAt = latJunction(n, geom)
    this.nl = bs ? Math.max(1, Math.round(latSections(n) * bs)) : latSections(n)
    this.LR = new Float64Array(this.nl)
    this.LL = new Float64Array(this.nl)
    this.latLive = false
    // Turbulence source of this step (TRACT_KNOBS.noiseExact): sections and wave amplitudes.
    this.noiseExact = (opts.noiseExact ?? TRACT_KNOBS.noiseExact) > 0
    this.nc = 0
    this.nI = new Int32Array(4)
    this.nS = new Float64Array(4)
    // Velum at 40% of the tract from the glottis; nose length scaled with the tract.
    this.velumAt = velumJunction(n, geom)
    this.nn = Math.max(8, bs ? Math.round(Math.round(n * 0.64) * bs) : Math.round(n * 0.64))
    this.NR = new Float64Array(this.nn)
    this.NL = new Float64Array(this.nn)
    this.noutR = new Float64Array(this.nn + 1)
    this.noutL = new Float64Array(this.nn + 1)
    this.NA = new Float64Array(this.nn)
    this.nk = new Float64Array(this.nn + 1)
    this.nt = new Float64Array(this.nn + 1).fill(1)
    for (let i = 0; i < this.nn; i++) {
      const x = i / this.nn
      const d = x < 0.5 ? 0.4 + 1.6 * 2 * x : 0.5 + 1.5 * 2 * (1 - x)
      this.NA[i] = Math.min(1.9, d) ** 2
    }
    if (this.nosePiston) lipFilter(this.NA[this.nn - 1], fs, this.noseF)
    this.NG = new Float64Array(this.nn).fill(this.loss) // per-section loss in the nose (ACOUSTIC.noseViscous)
    this.setNoseJunctions()
    this.velumArea = 0
    this.lipOut = 0
    this.noseOut = 0
    // Trachea (SOURCE_KNOBS.subglottal): a ring of the waves sent down, returned 2 x subN steps later.
    this.subT = 0 // transmission into the trachea, set per sample by VoiceCore (0 = no coupling)
    this.subSrc = 0 // source share driven into the trachea
    this.subN = 0
    this.subBuf = null
    this.subPos = 0
    // Wall ports (ACOUSTIC.wall).
    this.wj = Int32Array.from(wallJunctions(n, geom))
    const nw = this.wj.length
    this.wAw = new Float64Array(nw)
    this.wAwOld = new Float64Array(nw)
    this.wAwNew = new Float64Array(nw)
    this.wIn = new Float64Array(2 * nw) // wave from the wall into the junction, by step parity
    this.wX = new Float64Array(2 * nw) // filter input and output two steps back, by parity
    this.wY = new Float64Array(2 * nw)
    this.wF = wallFilter(fs)
    this.wPar = 0
    this.wS1 = new Float64Array(nw)
    this.wS2 = new Float64Array(nw)
    this.wS1Old = new Float64Array(nw)
    this.wS2Old = new Float64Array(nw)
    this.wS1New = new Float64Array(nw)
    this.wS2New = new Float64Array(nw)
    this.wSw = new Float64Array(nw) // sqrt of the port area, per sample
    this.wInv = new Float64Array(nw) // 2 / (sum of the three port areas), per sample
    // Glottal-end high shelf (ACOUSTIC.hfLoss): coefficients and state.
    this.shelf = glottalShelf(fs)
    this.shX = new Float64Array(2) // input and output two steps back, by step parity
    this.shY = new Float64Array(2)
    this.shPar = 0
  }
  subglottalSetup(len, n) {
    const m = 2 * Math.max(1, Math.round(len * n))
    if (m !== this.subN) {
      this.subN = m
      this.subBuf = new Float64Array(m)
      this.subPos = 0
      this.subG = this.loss ** m // the trachea's wall loss over a round trip (flat loss per step)
    }
  }
  noseLoss(A) {
    const v = ACOUSTIC.noseViscous
    if (!v) return this.loss
    const r = Math.max(ACOUSTIC.viscousMinR, Math.sqrt(Math.max(0, A) / Math.PI))
    return this.loss * Math.exp((-viscousOf(this.geom) * v * sectionLength(this.fs)) / r)
  }
  setNoseJunctions() {
    for (let i = 1; i < this.nn; i++) this.NG[i] = this.noseLoss(this.NA[i])
    for (let i = 1; i < this.nn; i++) {
      const a = this.NA[i - 1]
      const b = this.NA[i]
      const k = a + b < 1e-12 ? 0 : (a - b) / (a + b)
      this.nk[i] = k
      this.nt[i] = Math.sqrt(Math.max(0, 1 - k * k))
    }
  }
  // Set a new area function (cm^2 per section), velum port area and lateral branch port area (cm^2).
  setAreas(A, velumArea, latArea = 0) {
    this.latArea = latArea > 0 ? latArea : 0
    this.kOld.set(this.k)
    this.tOld.set(this.t)
    for (let i = 0; i < this.n; i++) {
      this.A[i] = Math.max(0, A[i])
      this.sA[i] = Math.sqrt(this.A[i])
    }
    if (this.perSection) {
      this.gOld.set(this.gs)
      for (let i = 0; i < this.n; i++) this.gNew[i] = sectionLoss(this.A[i], this.fs, this.geom)
    }
    for (let i = 1; i < this.n; i++) {
      const a = this.A[i - 1]
      const b = this.A[i]
      const k = a + b < 1e-12 ? 0 : (a - b) / (a + b)
      this.kNew[i] = k
      this.tNew[i] = Math.sqrt(Math.max(0, 1 - k * k))
    }
    for (let j = 0; j < this.wj.length; j++) {
      const i = this.wj[j]
      this.wAwOld[j] = this.wAw[j]
      this.wS1Old[j] = this.wS1[j]
      this.wS2Old[j] = this.wS2[j]
      this.wAwNew[j] = wallPortArea(this.A[i - 1], this.A[i], this.fs)
      this.wS1New[j] = this.sA[i - 1]
      this.wS2New[j] = this.sA[i]
    }
    this.lipReflection = lipReflectionFor(this.A[this.n - 1])
    if (this.radiation) lipFilter(this.A[this.n - 1], this.fs, this.lipF)
    this.velumArea = Math.max(0, velumArea)
    this.NA[0] = this.velumArea
    const a = this.NA[0]
    const b = this.NA[1]
    this.nk[1] = (a - b) / (a + b)
    this.nt[1] = Math.sqrt(Math.max(0, 1 - this.nk[1] ** 2))
    this.NG[0] = this.noseLoss(Math.max(a, 0.05)) // velum port: area floor 0.05 cm^2 (as screened)
  }
  // Linear steps between two points on the unit circle stay inside it, so
  // the interpolated junction is passive too.
  interpolate(f) {
    for (let i = 1; i < this.n; i++) {
      this.k[i] = this.kOld[i] + (this.kNew[i] - this.kOld[i]) * f
      this.t[i] = this.tOld[i] + (this.tNew[i] - this.tOld[i]) * f
    }
    if (this.perSection) for (let i = 0; i < this.n; i++) this.gs[i] = this.gOld[i] + (this.gNew[i] - this.gOld[i]) * f
    for (let j = 0; j < this.wj.length; j++) {
      this.wAw[j] = this.wAwOld[j] + (this.wAwNew[j] - this.wAwOld[j]) * f
      this.wS1[j] = this.wS1Old[j] + (this.wS1New[j] - this.wS1Old[j]) * f
      this.wS2[j] = this.wS2Old[j] + (this.wS2New[j] - this.wS2Old[j]) * f
      this.wSw[j] = Math.sqrt(this.wAw[j])
      this.wInv[j] = 2 / (this.wS1[j] * this.wS1[j] + this.wS2[j] * this.wS2[j] + this.wAw[j])
    }
  }
  // Exact turbulence source: the wave that goes back is put on the front side of the junction, before the scattering.
  placeNoise(x, at) {
    const i = Math.min(this.n - 1, Math.floor(at))
    const f = i + 1 < this.n ? at - i : 0
    this.addNoise(i, x * (1 - f))
    if (f > 0) this.addNoise(i + 1, x * f)
  }
  addNoise(i, x) {
    const s = this.sA[i] * 0.5 * x
    this.L[i] -= s
    this.nI[this.nc] = i
    this.nS[this.nc++] = s
  }
  // One step. glottal: source injected at the glottis.
  // noise: dipole pressure source at the start of section noiseAt.
  step(glottal, noise, noiseAt) {
    const n = this.n
    const R = this.R
    const L = this.L
    const oR = this.outR
    const oL = this.outL
    const k = this.k
    const t = this.t
    if (noise && this.noiseExact) {
      this.placeNoise(noise, noiseAt)
      noise = 0
    }
    let L0 = L[0]
    if (this.shelf) {
      const c = this.shelf
      const q = (this.shPar ^= 1)
      const y = c[0] * (L0 - c[1] * this.shX[q]) + c[2] * this.shY[q]
      this.shX[q] = L0
      this.shY[q] = y
      L0 = y
    }
    if (this.subT > 0 || this.subN) {
      // Glottis as a two-port between tract and trachea: [[r, t], [t, -r]], r^2 + t^2 <= GLOTTAL_REFLECTION^2.
      const st = this.subT
      const i = this.subPos
      const up = this.subBuf[i] * SK.subR * this.subG
      this.subBuf[i] = st * L0 - this.glottalReflection * up - glottal * this.sA[0] * this.subSrc
      this.subPos = i + 1 === this.subN ? 0 : i + 1
      oR[0] = L0 * this.glottalReflection + st * up + glottal * this.sA[0]
    } else oR[0] = L0 * this.glottalReflection + glottal * this.sA[0]
    oL[n] = this.radiation ? this.lipY : R[n - 1] * this.lipReflection
    for (let i = 1; i < n; i++) {
      const a = R[i - 1]
      const b = L[i]
      oR[i] = t[i] * a - k[i] * b
      oL[i] = k[i] * a + t[i] * b
    }
    // Wall ports: three-port junctions (Householder, as the velum), the wall load a filter in w with one sample delay.
    const nw = this.wj.length
    if (nw) {
      const q = (this.wPar ^= 1)
      const [b0, b1, a1] = this.wF
      for (let j = 0; j < nw; j++) {
        const i = this.wj[j]
        const s1 = this.wS1[j]
        const s2 = this.wS2[j]
        const sw = this.wSw[j]
        const a = R[i - 1]
        const b = L[i]
        const m = q * nw + j
        const w = this.wIn[m]
        const pj = (s1 * a + s2 * b + sw * w) * this.wInv[j]
        oR[i] = s2 * pj - b
        oL[i] = s1 * pj - a
        const x = sw * pj - w
        const y = b0 * x + b1 * this.wX[m] - a1 * this.wY[m]
        this.wX[m] = x
        this.wY[m] = y
        this.wIn[m] = y // returns two steps later (same parity)
      }
    }
    // Velum: three-port junction between oral v-1 | oral v and nose 0.
    const v = this.velumAt
    const an = this.NA[0]
    if (an > 1e-9) {
      const s1 = this.sA[v - 1]
      const s2 = this.sA[v]
      const sn = Math.sqrt(an)
      const sum = this.A[v - 1] + this.A[v] + an
      const pj = (2 * (s1 * R[v - 1] + s2 * L[v] + sn * this.NL[0])) / sum
      oR[v] = s2 * pj - L[v]
      oL[v] = s1 * pj - R[v - 1]
      this.noutR[0] = sn * pj - this.NL[0]
    } else {
      this.noutR[0] = -this.NL[0]
    }
    // Piriform side branch: three-port junction, as at the velum. The branch is
    // uniform, so its waves only travel; its far end is closed (reflection +1).
    let sIn = 0
    const ns = this.ns
    if (this.sideArea > 0) {
      const p = this.sideAt
      const SR = this.SR
      const SL = this.SL
      const s1 = this.sA[p - 1]
      const s2 = this.sA[p]
      const ss = Math.sqrt(this.sideArea)
      const pj = (2 * (s1 * R[p - 1] + s2 * L[p] + ss * SL[0])) / (this.A[p - 1] + this.A[p] + this.sideArea)
      oR[p] = s2 * pj - L[p]
      oL[p] = s1 * pj - R[p - 1]
      sIn = ss * pj - SL[0]
      const g0 = this.loss
      let end = SR[ns - 1]
      if (this.branchScale) {
        const y = this.sideAp * (end - this.sideApY) + this.sideApX
        this.sideApX = end
        this.sideApY = y
        end = y
      }
      for (let j = ns - 1; j > 0; j--) SR[j] = SR[j - 1] * g0
      SR[0] = sIn * g0
      for (let j = 0; j < ns - 1; j++) SL[j] = SL[j + 1] * g0
      SL[ns - 1] = end * g0
    }
    // Lateral branch (LATERAL_KNOBS): the same three-port junction and closed uniform tube, port area latArea.
    if (this.latArea > 0) {
      const p = this.latAt
      const LR = this.LR
      const LL = this.LL
      const nl = this.nl
      const s1 = this.sA[p - 1]
      const s2 = this.sA[p]
      const sl = Math.sqrt(this.latArea)
      const pj = (2 * (s1 * R[p - 1] + s2 * L[p] + sl * LL[0])) / (this.A[p - 1] + this.A[p] + this.latArea)
      oR[p] = s2 * pj - L[p]
      oL[p] = s1 * pj - R[p - 1]
      const g0 = this.loss
      const end = LR[nl - 1]
      for (let j = nl - 1; j > 0; j--) LR[j] = LR[j - 1] * g0
      LR[0] = (sl * pj - LL[0]) * g0
      for (let j = 0; j < nl - 1; j++) LL[j] = LL[j + 1] * g0
      LL[nl - 1] = end * g0
      this.latLive = true
    } else if (this.latLive) {
      // Port closed: the pocket's waves are lost (the tongue sides seal it).
      this.LR.fill(0)
      this.LL.fill(0)
      this.latLive = false
    }
    if (noise) {
      const s = this.sA[noiseAt] * 0.5 * noise
      oR[noiseAt] += s
      oL[noiseAt] -= s
    }
    while (this.nc > 0) oR[this.nI[--this.nc]] += this.nS[this.nc]
    const g = this.loss
    if (this.perSection) {
      const gs = this.gs
      for (let i = 0; i < n; i++) {
        R[i] = oR[i] * gs[i]
        L[i] = oL[i + 1] * gs[i]
      }
    } else
      for (let i = 0; i < n; i++) {
        R[i] = oR[i] * g
        L[i] = oL[i + 1] * g
      }
    // Radiated volume velocity, U = A (p+ - p-) / rho c with p- = r p+ at the
    // opening, here sqrt(A) times the normalised wave; zero when the lips close.
    if (this.radiation) {
      const x = R[n - 1]
      const c = this.lipF
      const q = (this.par ^= 1)
      const y = c[0] * x + c[1] * this.lipX[q] - c[2] * this.lipYs[q]
      this.lipX[q] = x
      this.lipYs[q] = y
      this.lipY = y
      this.lipOut = (x - y) * this.sA[n - 1] * 0.33
    } else this.lipOut = R[n - 1] * (1 - this.lipReflection) * this.sA[n - 1] * 0.33
    // Nose.
    const nn = this.nn
    const NR = this.NR
    const NL = this.NL
    const nR = this.noutR
    const nL = this.noutL
    const nk = this.nk
    const nt = this.nt
    nL[nn] = this.nosePiston ? this.noseY : NR[nn - 1] * this.noseReflection
    for (let i = 1; i < nn; i++) {
      const a = NR[i - 1]
      const b = NL[i]
      nR[i] = nt[i] * a - nk[i] * b
      nL[i] = nk[i] * a + nt[i] * b
    }
    const NG = this.NG
    for (let i = 0; i < nn; i++) {
      NR[i] = nR[i] * NG[i]
      NL[i] = nL[i + 1] * NG[i]
    }
    if (this.nosePiston) {
      const x = NR[nn - 1]
      const c = this.noseF
      const q = (this.nosePar ^= 1)
      const y = c[0] * x + c[1] * this.noseX[q] - c[2] * this.noseYs[q]
      this.noseX[q] = x
      this.noseYs[q] = y
      this.noseY = y
      this.noseOut = (x - y) * Math.sqrt(this.NA[nn - 1]) * 0.33 * K.nasalGain
    } else this.noseOut = NR[nn - 1] * (1 - this.noseReflection) * Math.sqrt(this.NA[nn - 1]) * 0.33 * K.nasalGain
    return (this.lipOut + this.noseOut) * (this.outGain ?? ACOUSTIC.outGain)
  }
  // Inject a pressure impulse (normalised) into the right-going wave at i.
  push(i, p) {
    this.R[i] += p * this.sA[i]
  }
}

// Aerodynamics for consonants: quasi-steady flow through two orifices in
// series, the glottis (area Ag) and the narrowest supraglottal passage (Ac,
// oral plus velum port). The orifice equation gives the oral pressure
// Po = Ag^2 / (Ag^2 + Ac^2) of lung pressure; tract walls are compliant, so Po
// moves towards it with a time constant. The particle velocity in a jet goes
// as sqrt(pressure drop), and turbulence noise pressure as v^3 sqrt(A)
// (Stevens 1971, JASA 50:1180), so frication, release bursts, the frication
// after a stop release and aspiration all follow from areas and pressures.
// Reasons and measurements: the geckopeach skill, "Consonants".
export const AIR = {
  glottisMin: 0.04, // cm^2, adducted (mean area while voicing)
  ref: 0.1, // cm^2: frication gain 1 is calibrated at this area and full pressure
  wide: 0.6, // cm^2: no supraglottal turbulence above this area
}

// The voice: glottis + tract + frication + bursts + radiation, one audio
// sample at a time. Control values come from setControl() once per block.
export class VoiceCore {
  // opts.geom: per-voice tract geometry (articulators.js GEOMETRIES) or null.
  constructor(fs, n, seed = 7, opts = {}) {
    this.fs = fs
    this.n = n
    const geom = opts.geom || null
    this.rg = geom?.rg ?? GLOTTAL_REFLECTION // reflection of the closed glottis
    const lx = geom?.larynx || LARYNX
    this.pharynxAt = lx.len + lx.ramp // end of the larynx tube, fraction of the tract
    this.rng = makeRng(seed)
    this.glottis = new Glottis(fs, this.rng)
    this.tract = new Tract(n, fs, { geom })
    this.fricLp = 0
    this.fricHp = 0
    this.fricPrev = 0
    this.fricLpK = 0.5
    this.fricNorm = 1
    this.peak = new Peaking()
    this.pkKey = ''
    this.lp2 = 0
    this.lp2K = 1
    this.bLp = 0
    this.floorLp = 0
    this.top1 = new Lowpass2()
    this.top2 = new Lowpass2()
    this.topHz = 0
    this.bLpK = 1
    this.bLpHz = 0
    this.wall = 0
    this.wallS = new Float64Array(8)
    this.openReflection = this.rg // per voice (voices.js openReflection), set by engine.js
    this.wallScale = 1 // per voice (voices.js wall), set by engine.js
    this.burstPrev = 0
    this.fric = { gain: 0, at: n - 2, freq: 5000, outside: false }
    this.burst = 0 // envelope
    this.burstAt = n - 2
    this.oralPressure = 0 // 0..1 of lung pressure
    this.lung = 1
    this.minArea = 4
    this.glottalArea = AIR.glottisMin
    this.prevOut = 0
    this.dc = 0
    this.gain = 0.6
    this.blockLen = 32
    this.blockPos = 0
  }
  // c: { areas, velum, f0, Rd, voicing, aspiration, abduct, fricGain, fricFreq, teeth, jaw, lips, burstGain, lung }
  setControl(c) {
    const g = this.glottis.target
    g.f0 = c.f0
    g.Rd = c.Rd
    g.vibratoHz = c.vibratoHz || 0
    g.vibratoDepth = c.vibratoDepth || 0
    this.lung = c.lung ?? 1
    // Narrowest supraglottal section, past the larynx tube.
    let m = 1e9
    let at = this.n - 1
    const start = Math.round(this.n * this.pharynxAt)
    for (let i = start; i < this.n; i++) {
      if (c.areas[i] < m) {
        m = c.areas[i]
        at = i
      }
    }
    const dt = this.blockLen / this.fs
    const lung = this.lung
    const abduct = Math.min(1, Math.max(0, c.abduct || 0))
    const Ag = AIR.glottisMin + K.glottisSpan * abduct
    // Air leaves through the narrowest oral section and the velum port.
    const Ac = Math.max(0, m) + Math.max(0, c.velum)
    // In a voiced stop closure the speaker enlarges the cavity (larynx lowering, cheeks, tongue root), so the oral
    // pressure stays under lung pressure and voicing goes on: c.expand caps it (skill: "Stops").
    const pss = Math.min(lung * ((Ag * Ag) / (Ag * Ag + Ac * Ac)), lung * (1 - Math.max(c.expand || 0, c.gclose || 0)))
    const Po = this.oralPressure
    // Filling is limited by the glottal flow (slower through a voicing
    // glottis); venting by the opening, which is fast once it is wide.
    const tau = pss > Po ? K.fillTau / Math.sqrt(Ag) : Math.min(0.03, 0.0006 / (Ac + 0.004))
    this.oralPressure = pss + (Po - pss) * Math.exp(-dt / tau)
    // velumBurst 0: only the ORAL closure counts. With the velum in it (1, the old rule), a velum opening during an
    // oral closure (/d n/ in "closed now", /t n/) set off an oral release transient at the tongue tip with the
    // pressure held behind it: 4-8 kHz 20-35 dB over CMU ARCTIC bdl (skill: "Word-final stops").
    const closed = m < 0.002 && (K.velumBurst ? c.velum < 0.05 : true)
    // Release transient: the pressure held behind a closure is let go.
    if (!closed && this.wasClosed && Po > 0.05) {
      this.burst = Math.min(1.5, Po * 1.4) * (c.burstGain ?? 1)
      let bf = Math.min(this.n - 1, at + 1)
      if (K.srcFront > 0) while (bf < this.n - 1 && c.areas[bf] < K.srcFront && bf - at < K.srcFrontMax) bf++
      this.burstAt = bf
      this.burstOutside = !!c.lips
    }
    this.minArea = m
    this.wasClosed = closed
    this.glottalArea = Ag
    // An abducted glottis couples the tract to the trachea and adds flow resistance: the glottal end reflects less
    // and the formants widen (/h/ is the following vowel with broad, low-level formants). Without this the /h/
    // noise had sharp formant peaks, 2-8 kHz 6-8 dB over real /h/ (skill: "/h/ onset").
    this.tract.glottalReflection = this.rg + (K.openGlottisR - this.rg) * abduct
    this.closedReflection = this.tract.glottalReflection
    const P = this.oralPressure
    // Voicing needs a transglottal pressure drop (Ohala 1983) and an adducted glottis.
    const drive = Math.max(0, lung - P)
    g.voicing = c.voicing * Math.sqrt(drive) * (1 - 0.8 * abduct)
    g.creakOn = c.creakOn || 0 // planner onsetCreak (score source field creakOn); 0 = off
    // Glottal turbulence: the planner's breathiness, plus the jet through an
    // abducted glottis, both driven by the transglottal drop.
    const vg = drive ** 1.5
    g.aspiration = c.aspiration * Math.sqrt(drive)
    g.turb = K.aspGain * abduct * vg * Math.sqrt(Ag / 0.3)
    // Supraglottal turbulence at the constriction exit: v^3 sqrt(A).
    const wideGate = m < AIR.wide ? 1 - m / AIR.wide : 0
    let jet = m > 1e-4 ? P ** 1.5 * Math.sqrt(m / AIR.ref) * wideGate : 0
    // A lip jet (/f v/, /p b/ release) is made at the lips only: its pressure drop is the share left by any narrower
    // constriction behind them (two orifices in series), and it is radiated outside. With the narrowest area taken
    // anywhere, the /f/ noise was injected at the tongue tip in a /z f/ transition, 20 dB over the steady /f/ in
    // 1-3.4 kHz ("maze failed" heard as "make"). K.lipJet blends old (0) and new (1). Skill: "Fricatives and glides".
    let lipOut = false
    if (c.lips && K.lipJet > 0) {
      const k = Math.max(1, Math.round(1 / sectionLength(this.fs)))
      let a1 = 1e9
      let a2 = 1e9
      for (let i = start; i < this.n - k; i++) a1 = Math.min(a1, c.areas[i])
      for (let i = this.n - k; i < this.n; i++) a2 = Math.min(a2, c.areas[i])
      a1 = Math.max(0, a1) + Math.max(0, c.velum)
      const share = a1 * a1 + a2 * a2 > 0 ? (a1 * a1) / (a1 * a1 + a2 * a2) : 0
      const gate2 = a2 < AIR.wide ? 1 - a2 / AIR.wide : 0
      const jl = a2 > 1e-4 ? (P * share) ** 1.5 * Math.sqrt(a2 / AIR.ref) * gate2 : 0
      jet = jet * (1 - K.lipJet) + jl * K.lipJet
      lipOut = true
    }
    this.fric.gain = c.fricGain * jet
    // Sibilants: the jet strikes the lower incisors, about 0.8 cm behind the
    // lip opening, and most noise is made there (obstacle source, Shadle 1985).
    const teethAt = this.n - 1 - Math.round(0.8 / sectionLength(this.fs))
    // srcFront > 0: a source in front of a wide closure (the tongue body) goes where the front cavity is at least
    // srcFront cm^2; at at + 1 it sat inside the narrow part of the constriction and a velar burst was 10-20 dB
    // under a real one (skill: "Consonants after the plateau"). 0: at + 1 (the old behaviour).
    let front = Math.min(this.n - 1, at + 1)
    if (K.srcFront > 0) while (front < this.n - 1 && c.areas[front] < K.srcFront && front - at < K.srcFrontMax) front++
    this.fric.at = c.teeth && at < teethAt ? teethAt : front
    // A jet out of the lips (/f/, /v/, /p/ release) makes its noise outside the
    // tract and radiates directly; injected into the tiny lip section it came
    // out 30 dB too weak (scaled twice by the lip area).
    this.fric.outside = !!c.lips && (lipOut || m < 0.35)
    if (c.fricFreq !== this.fric.freq) {
      this.fric.freq = c.fricFreq
      this.fricLpK = 1 - Math.exp((-2 * Math.PI * Math.min(c.fricFreq, this.fs * 0.45)) / this.fs)
      // Same source power at every corner (the RMS of the differenced band
      // goes as about corner^0.85), so the corner sets colour, not level.
      this.fricNorm = (10000 / Math.max(500, c.fricFreq)) ** 0.85
    }
    // Per-place source shaping: peak and second corner (spectrum() in phonemes.js).
    const pkHz = c.pkHz || 4000
    const pkDb = c.pkDb || 0
    const lpHz = c.lpHz || 20000
    const key = pkHz + ',' + pkDb + ',' + lpHz + ',' + K.pkQ
    if (key !== this.pkKey) {
      this.pkKey = key
      this.peak.set(pkHz, pkDb, K.pkQ, this.fs)
      this.lp2K = lpHz >= 19000 ? 1 : 1 - Math.exp((-2 * Math.PI * Math.min(lpHz, this.fs * 0.45)) / this.fs)
    }
    if (K.noiseTop !== this.topHz) {
      this.topHz = K.noiseTop
      this.top1.set(K.noiseTop, this.fs)
      this.top2.set(K.noiseTop, this.fs)
    }
    if (K.burstLp !== this.bLpHz) {
      this.bLpHz = K.burstLp
      this.bLpK = K.burstLp >= 19000 ? 1 : 1 - Math.exp((-2 * Math.PI * Math.min(K.burstLp, this.fs * 0.45)) / this.fs)
    }
    // /s z t d/: the jaw is high and the incisors leave a narrow
    // gap in front of the constriction. The vowel shape alone left a 4.5 cm^2
    // front cavity after /o/ and dulled /s/ to /sh/. Blend the cap in with
    // the frication gain so the area changes smoothly.
    let areas = c.areas
    const w = c.jaw ? Math.min(1, c.fricGain / 0.3) : 0
    if (w > 0) {
      areas = this.capped || (this.capped = new Float64Array(this.n))
      areas.set(c.areas)
      for (let i = at + 1; i < this.n - 1; i++) {
        const a = areas[i]
        if (a > K.teethArea) areas[i] = a + (K.teethArea - a) * w
      }
    }
    this.tract.setAreas(areas, c.velum, c.lateral || 0)
  }
  // Render frames into out (Float32Array); onBlock(i) is called at each block start.
  render(out, offset, count, onBlock) {
    const tr = this.tract
    const bl = this.blockLen
    const hpK = 1 - Math.exp((-2 * Math.PI * 500) / this.fs)
    const wallK = 1 - Math.exp((-2 * Math.PI * K.wallHz) / this.fs)
    const wallN = K.wallPoles
    for (let s = 0; s < count; s++) {
      if (this.blockPos === 0 && onBlock) onBlock()
      tr.interpolate((this.blockPos + 1) / bl)
      this.blockPos = (this.blockPos + 1) % bl
      const src = this.glottis.step()
      // Flow through a vibrating glottis is pulsed, and so is the noise it drives.
      const vib = Math.min(1, this.glottis.target.voicing)
      // Source-tract coupling: in the open phase the glottis is a lower impedance, so less of the wave returning
      // to it is reflected (per voice, voices.js openReflection; default = the closed value, no coupling).
      const rg = this.rg
      const oR = this.openR ?? (SK.openR < GLOTTAL_REFLECTION ? SK.openR : rg)
      if (this.openReflection !== rg)
        tr.glottalReflection = rg - (rg - this.openReflection) * vib * (this.glottis.openness === 1 ? 1 : 0)
      else if (oR < rg)
        // Source-tract interaction: the reflection falls with the flow through the glottis (smooth, not on/off).
        tr.glottalReflection = this.closedReflection - (this.closedReflection - oR) * vib * this.glottis.flow
      if (SK.subglottal > 0) {
        const r = tr.glottalReflection
        tr.subT = SK.subglottal * Math.sqrt(Math.max(0, rg * rg - r * r))
        tr.subSrc = SK.subSrc
        if (!tr.subN) tr.subglottalSetup(SK.subLen, this.n)
      }
      // Turbulence source: white noise, low-passed once at the place's corner
      // (the eddy size sets the top of the band), high-passed at 500 Hz.
      // Injected as a pressure source and heard as volume velocity, so it is
      // differentiated once here: radiation is a differentiator, and unlike the
      // LF pulse this source is not a derivative already.
      let noise = 0
      let bn = 0
      if (this.fric.gain > 1e-5 || this.burst > 1e-3) {
        const w = this.rng()
        this.fricLp += (w - this.fricLp) * this.fricLpK
        this.fricHp += (this.fricLp - this.fricHp) * hpK
        const v = this.fricLp - this.fricHp
        let d = this.peak.run((v - this.fricPrev) * this.fricNorm)
        this.fricPrev = v
        this.lp2 += (d - this.lp2) * this.lp2K
        // Fourth-order cut above noiseTop: without it /s/ had a third of its power above 12 kHz (the corner
        // low-pass and the differentiator leave the spectrum flat to 24 kHz), where listeners, phone speakers
        // and codecs lose it (docs/geckopeach-comprehension-20261215.md, finding 2).
        d = this.top2.run(this.top1.run(this.lp2))
        if (this.fric.gain > 1e-5) noise = d * this.fric.gain * (1 - 0.25 * vib * (1 - this.glottis.openness)) * K.fricGain
        if (this.burst > 1e-3) {
          // Release transients are darker than the frication that follows (CMU ARCTIC /p t k d/ bursts: centre
          // of gravity 1.6-3.5 kHz): one more low-pass corner, burstLp.
          this.bLp += (d - this.bLp) * this.bLpK
          bn = this.bLp * this.burst * K.burstGain
          this.burst *= Math.exp(-1 / (0.004 * this.fs))
        }
      }
      let y = 0
      // Two tract steps per sample. Noise goes in once, at the first.
      let direct = 0
      if (this.fric.outside) {
        direct = noise * K.outsideGain
        noise = 0
      }
      if (this.burstOutside) {
        direct += bn * K.outsideGain
        bn = 0
      }
      y += tr.step(src, noise, this.fric.at)
      if (bn) tr.push(this.burstAt, bn)
      y += tr.step(src, 0, 0)
      // Voice bar: during a closure the glottal pulses still radiate through
      // the walls of the throat and cheeks, low-passed by the tissue. Without
      // it a /b d g/ closure was 50 dB down, as silent as /p t k/.
      // Tissue low-passes it steeply (CMU ARCTIC bdl voice bar: -20 dB below 400 Hz, -55 dB at 0.7-1.5 kHz re the
      // vowel): wallPoles one-pole sections at wallHz (skill: "Stops").
      this.wall += (src - this.wall) * wallK
      for (let j = 1, w = this.wall; j < wallN; j++) w = this.wallS[j] += (w - this.wallS[j]) * wallK
      // A faint floor (breath, room): closures were digital silence (-110 dB), the real speaker's -45 to -60 dB.
      this.floorLp += (this.rng() - this.floorLp) * 0.15
      y = y * 0.5 + direct + (wallN > 1 ? this.wallS[wallN - 1] : this.wall) * K.wallGain * this.wallScale + this.floorLp * K.floor
      // Radiation at the lips is close to a differentiator. The LF source is
      // already the derivative of glottal flow, so the volume velocity out of
      // the lips is already the radiated pressure: no second derivative (one
      // was here until 2026-12-15 and tilted the spectrum 6 dB/octave too far).
      this.dc += (y - this.dc) * 0.002
      out[offset + s] = (y - this.dc) * this.gain
    }
  }
}
