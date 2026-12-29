// Judge only. The network never receives the band's reference phase.
// Measure chest-relative velocity at one cycle per beat and half time,
// against nearby frequencies so broadband motion earns little credit.
export function beatMotion() {
  const rates = [.4, .5, .6, .8, 1, 1.2]
  const terms = rates.map(() => new Float64Array(6))
  let previous, count = 0
  return {
    sample(beat, position, playing = true) {
      if (!playing) { previous = null; return }
      if (previous) {
        count++
        for (let k = 0; k < rates.length; k++) {
          const angle = 2 * Math.PI * rates[k] * beat
          const cos = Math.cos(angle), sin = Math.sin(angle)
          for (let j = 0; j < 3; j++) {
            const speed = 30 * (position[j] - previous[j])
            terms[k][j] += speed * cos
            terms[k][j+3] += speed * sin
          }
        }
      }
      previous = position
    },
    result() {
      const values = terms.map(t => 2 * Math.hypot(...t) / Math.max(1, count))
      const excess = k => values[k] - (values[k-1] + values[k+1]) / 2
      return { half: values[1], beat: values[4], excess: excess(1) + excess(4) }
    },
  }
}
