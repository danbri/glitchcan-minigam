// Two repairs of the vocal folds of a network voice with stored pulse curves. An option, off by default (0 = the samples of the homepage).
//   repair 1   the stored curves are chosen for the period that the speaker has at his own pitch, also when the reader asks for a lower voice (foldPeriod)
//   repair 2   also: a closing with the harmonics over 24, breath in time with the pulse, no hiss at an open mouth (FoldRepair)
// Use: NetVoice.score(text, { repair: 2 }) or NetVoice.repair = 2. The same in the compact engine: geckospeach.js, geckospeach-core.js.
// Why, the measurements and the trial: research/folds-20261229/README.md and research/folds-engine-20261229/README.md.

// Repair 1: the polynomial of shapeWeights (net-voice.js) learned periods of the recordings. For a lower voice it left them, and the first harmonic went away.
export const foldPeriod = (repair, pitch = 1) => (repair ? Math.min(1, pitch) : 1)

// Repair 2. The stored curves have 24 harmonics, so over 2 to 3 kHz nothing says that the folds close. A closing is a corner in the pulse,
// and the harmonics of a corner fall with 1 / k^2. This table has those of 25 to 200, for a corner of size 1 at place 0 of the period.
const POINTS = 1024
const CORNER = Float64Array.from({ length: POINTS + 1 }, (_, i) => {
  let s = 0
  for (let k = 25; k <= 200; k++) s -= (2 * Math.cos((2 * Math.PI * k * i) / POINTS)) / (2 * Math.PI * k) ** 2
  return s
})
// Where the harmonics 12 to 24 of the first stored curve have their corner (`early`: part of the period before the marked closing), and how sharp
// the corner of each curve is there (`sizes`). With these values the new harmonics go on where the curves end. shapes: curves of 257 points.
export function cornersOf(shapes) {
  const size = (curve, early) => {
    let s = 0
    for (let i = 0; i < 256; i++) for (let k = 12; k <= 24; k++) s -= curve[i] * Math.cos(2 * Math.PI * k * (i / 256 + early)) * k * k
    return (s * (2 * Math.PI) ** 2) / 2 / 128 / 13
  }
  let early = 0
  for (let e = -100; e <= 100; e++) if (size(shapes[0], e / 1000) > size(shapes[0], early)) early = e / 1000
  return { early, sizes: shapes.map((s) => Math.round(size(s, early) * 10) / 10) }
}
// The breath of a man over one period, from closing to closing, dB (measured, research/folds-20261229): under and over 2.5 kHz.
const BREATH = [[0.6, 0.2, 0.2, 0.1, 0.1, 0, 0, 0.3, 0.1, -0.5, -0.5, -0.2], [3.9, 2.4, 0.4, -0.6, -2, -3.4, -3.2, -1.2, -1, -2, -1, 1.5]]
const SIZE = 1.6 // the filters after the noise make the beat weaker: so it starts larger
const LEVEL = [0, 4] // dB
const OPEN = 0.1 // cm^2: at this width of the narrowest place half of the hiss of a voiced sound is left

export class FoldRepair {
  // corners: { early, sizes, period: s, of this speaker at his own pitch; pitch: what the reader asks for, 1 = his own }
  constructor(pulses, corners) {
    // For a lower voice the network makes more breath than it learned to make (hf and n3, +3.7 and +1.9 dB at pitch 0.8). These powers take it back;
    // the numbers before them put each band at the level of the man.
    const { pitch } = corners
    this.gains = { hf: pitch ** 1.7, n3: 1.7 * pitch ** 0.9, n4: 0.85 }
    Object.assign(this, { pulses, corners, k: -1, now: 0, next: 0 })
    this.breath = BREATH.map((v, b) => Float64Array.from({ length: 13 }, (_, i) => 0.62 * 10 ** ((SIZE * v[i % 12] + LEVEL[b]) / 20)))
  }
  // Size of a breath noise (track name) with so much voice, 0 to 1. Without voice it stays as the network says: there it does not go off much with the pitch.
  gain(name, voiced) {
    return 1 + voiced * ((this.gains[name] ?? 1) - 1)
  }
  // Size of the corner at closing k. A longer period has a sharper corner: so the sound over 2.5 kHz is as strong at each pitch.
  sizeOf(k) {
    const { pulses: { t, W }, corners: { sizes, period } } = this
    if (k >= t.length) return 0
    const T = k + 1 < t.length ? Math.min(0.016, t[k + 1] - t[k]) : 0.008
    let size = 0
    for (let j = 0; j < 5; j++) size += W[5 * k + j] * sizes[j]
    return Math.max(0, size) * (T / period) ** 1.5
  }
  // The new harmonics at the part f of period k.
  closing(k, f) {
    if (k !== this.k) {
      this.now = k === this.k + 1 && this.k >= 0 ? this.next : this.sizeOf(k)
      this.next = this.sizeOf(k + 1)
      this.k = k
    }
    const u = Math.min(0.9999, f) + this.corners.early
    const p = (u - Math.floor(u)) * POINTS
    const i = p | 0
    return (this.now * (1 - f) + this.next * f) * (CORNER[i] + (p - i) * (CORNER[i + 1] - CORNER[i]))
  }
  // Size of the breath in band b (0 under, 1 over 2.5 kHz) at the part f of the period: strongest at the corner.
  beat(b, f) {
    const g = this.breath[b]
    const u = f + this.corners.early
    const p = (u - Math.floor(u)) * 12
    const i = p | 0
    return g[i] + (p - i) * (g[i + 1] - g[i])
  }
  // What is left of the hiss: with voice and an open mouth the air is slow and makes none. areas: cm^2, throat to lips.
  hiss(areas, voiced) {
    let least = Infinity
    for (let i = areas.length >> 1; i < areas.length; i++) least = Math.min(least, areas[i])
    return 1 - voiced * (1 - 1 / (1 + (least / OPEN) ** 4))
  }
}
