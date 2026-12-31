// Repairs of the learned correction to try: name -> (the function numbersOf of Corrector, the score) => another numbersOf. Why: ../README.md, section 5
// Numbers of a pulse: 32 sizes and 16 phases of the pulse, then 4 times 24 sizes of the noise (ln), 60 to 7600 Hz on the scale of the ear.
const FIRST = 48
const clip = (x, a, b) => Math.max(a, Math.min(b, x))
const mel = (hz) => 2595 * Math.log10(1 + hz / 700)
export const hzOf = (j, count) => 700 * (10 ** ((mel(60) + (j / (count - 1)) * (mel(7600) - mel(60))) / 2595) - 1)
const NONE = new Set('S SH F TH CH HH P T K'.split(' ')) // sounds without voice
// How much of the time round pulse k is in a sound of `set`: soft borders of 5 ms.
const inside = (score, set, before = 0, after = 0) => {
  const pieces = score.segments.filter(({ p }) => set.has(p)).map(({ t0, t1 }) => [t0 - before, t1 + after])
  return (t) => pieces.reduce((m, [a, b]) => Math.max(m, clip((t - a) / 0.005 + 0.5, 0, 1) * clip((b - t) / 0.005 + 0.5, 0, 1)), 0)
}
export const REPAIRS = {
  // R1: in sounds without voice the correction must not make the noise weaker.
  floor(numbersOf, score) {
    const quiet = inside(score, NONE)
    return function (k, ...more) {
      const y = numbersOf.call(this, k, ...more)
      const w = quiet(this.pulses[k].time)
      if (w) for (let j = FIRST; j < y.length; j++) if (y[j] < 0) y[j] *= 1 - w
      return y
    }
  },
  // For the diagnosis: no correction at all in sounds without voice, or only there.
  voicedonly(numbersOf, score) {
    const quiet = inside(score, NONE)
    return function (k, ...more) { const w = 1 - quiet(this.pulses[k].time); return numbersOf.call(this, k, ...more).map((v) => v * w) }
  },
  quietonly(numbersOf, score) {
    const quiet = inside(score, NONE)
    return function (k, ...more) { const w = quiet(this.pulses[k].time); return numbersOf.call(this, k, ...more).map((v) => v * w) }
  },
}
