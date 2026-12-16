// A gameplay signal for a character with Hill muscles. No changes to the
// contact solve, motor output or strength. The caller decides how to respond.
// Units are seconds and fractions. See docs/physical-characters-20261216.md.
export function createEffortSense({ rise = 2.5, recovery = 8, delay = 0.25 } = {}) {
  if (![rise, recovery, delay].every(t => Number.isFinite(t) && t > 0)) throw RangeError('Expected positive time constants')
  let strain = 0, sensed = 0, exertion = 0
  return {
    get strain() { return strain },
    get exertion() { return exertion },
    get sensed() { return sensed },
    // Sample after the actual body step. A muscle can work hard without moving.
    step(muscles, dt) {
      if (dt === 0) return sensed
      if (!(dt > 0 && Number.isFinite(dt))) throw RangeError('Expected nonnegative elapsed seconds')
      let sum = 0, weight = 0
      for (let i = 0; i < muscles.length; i++) {
        const { a, fmax } = muscles[i]
        if (!(a >= 0 && a <= 1 && Number.isFinite(fmax) && fmax >= 0)) throw RangeError('Invalid muscle sample')
        sum += fmax * a * a
        weight += fmax
      }
      if (!weight) throw RangeError('No active muscle capacity')
      exertion = sum / weight
      // dS/dt = inRate (1 - S) - outRate S, integrated with constant input.
      // Integrate the low-pass observation of this changing state too.
      const inRate = exertion / rise, rate = inRate + (1 - exertion) / recovery
      const target = inRate / rate, decay = Math.exp(-rate * dt), read = 1 / delay
      const filter = Math.exp(-read * dt)
      const mix = Math.abs(read - rate) < 1e-8 * read ? read * dt * filter : read * (decay - filter) / (read - rate)
      sensed = Math.max(0, Math.min(1, target + (sensed - target) * filter + (strain - target) * mix))
      strain = target + (strain - target) * decay
      return sensed
    },
  }
}
