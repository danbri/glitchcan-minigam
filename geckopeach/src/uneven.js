// The small changes from one pulse of the folds to the next, as in a person: larger when the voice is weak. A rule with few numbers, no recording.
// One pulse after the other, so it works in real time. Not connected to a voice of the page yet (the voice it was made for is not in the page).
// The same in Python: research/pulse-20261229/scripts/rule.py uneven(); test: research/pulse-20261229/scripts/uneven-test.py. Why and the measurements: research/pulse-20261229/README.md.
export const UNEVEN = {
  per: 0.55, // change of the period in loud voice, % (standard deviation)
  amp: 0.1, // change of the strength in loud voice, dB
  weak: 13, // ten times as much when the voice is so many dB weaker
  most: 6, // largest change of the period, % (standard deviation)
  wan: 1, // slow change of the period, %; 0 if the melody already has one
  loud: -1.57, // ln strength of a loud pulse of this voice
  pitch: 1, // what the reader asks for. For a lower voice the network makes all pulses weaker, so `loud` goes down with it
}
export class Uneven {
  // rng: uniform numbers from -1 to 1 (makeRng of tract-core.js), or normal: a function that gives normal numbers
  constructor(rng, rule = UNEVEN, normal) {
    this.rule = rule
    this.normal = normal || (() => Math.sqrt(-2 * Math.log(Math.max(1e-12, 0.5 + 0.5 * rng()))) * Math.cos(Math.PI * rng()))
    this.slow = 0
    this.late = 0
    this.first = true
  }
  // before: the period that ends with this pulse, s; logA: ln strength -> { late: s, how much later this pulse comes; dA: change of logA }
  next(before, logA, voiced = true) {
    const { per, amp, weak, most, wan, pitch = 1 } = this.rule
    const loud = this.rule.loud + 1.9 * Math.log(Math.min(1, pitch))
    const [a, b, c] = [this.normal(), this.normal(), this.normal()]
    this.slow = 0.8 * this.slow + 0.6 * b
    const size = Math.min(weak ? 10 ** (Math.max(0, 8.686 * (loud - logA) - 2) / weak) : 1, most / Math.max(per, 0.1))
    // The old lateness goes away slowly, so the pulses never leave the times of the melody.
    if (!this.first) this.late = 0.92 * this.late + (voiced ? (before * Math.min(12, Math.max(-12, per * size * a + wan * this.slow))) / 100 : 0)
    this.first = false
    return { late: this.late, dA: voiced ? (size * amp * c) / 8.686 : 0 }
  }
}
