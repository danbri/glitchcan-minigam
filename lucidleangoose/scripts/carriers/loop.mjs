// The frame after the inclusive end is the source walk's reference for the
// wrap. Match it with the first frame without changing any poses or contacts.
export function loopWindow(series) {
  if (!series.length) throw new RangeError('Cannot loop an empty walk')
  const end = series.length - 1
  if (end < 4) return { first: 0, last: end }

  const phaseStep = (series[end].phase - series[0].phase) / end
  const strides = Math.floor(series[end - 1].phase - series[1].phase)
  if (!(phaseStep > 0 && strides >= 1)) return { first: 0, last: end }

  const points = series.map(({ joints, tips }) => [...joints, ...tips.flat()])
  let best = { first: 0, last: end }
  let lowest = Infinity
  // Keep the longest whole-stride window. Allow one sample of phase error
  // because neither the start nor the end can sit between recorded frames.
  for (let first = 1; first < end - 1; first++) {
    const expected = first + strides / phaseStep
    for (let next = Math.ceil(expected - 1); next <= Math.floor(expected + 1) && next < end; next++) {
      if (Math.abs(series[next].phase - series[first].phase - strides) > phaseStep) continue
      const startPose = points[first], nextPose = points[next]
      let error = 0
      for (let axis = 0; axis < startPose.length; axis++) {
        const position = startPose[axis] - nextPose[axis]
        // The two-frame differences compare centered velocities over the
        // same interval. Keep both terms in units of displacement.
        const startTravel = points[first + 1][axis] - points[first - 1][axis]
        const endTravel = points[next + 1][axis] - points[next - 1][axis]
        error += position * position + (startTravel - endTravel) ** 2
      }
      if (error < lowest) {
        lowest = error
        best = { first, last: next - 1 }
      }
    }
  }
  return best
}
