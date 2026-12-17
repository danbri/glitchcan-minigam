// Sweep the bottom of a parcel against a moving, horizontal pad over one step.
export function landingOnPad(from, to, radius, start, end, halfWidth, halfDepth, oldRadius = radius) {
  const before = from[1] - start[1] - oldRadius
  const after = to[1] - end[1] - radius
  if (!(before >= 0 && after <= 0 && before > after)) return null

  const fraction = before / (before - after)
  const remaining = 1 - fraction
  const x = remaining * (from[0] - start[0]) + fraction * (to[0] - end[0])
  const z = remaining * (from[2] - start[2]) + fraction * (to[2] - end[2])
  return { fraction, x, z, hit: Math.abs(x) <= halfWidth && Math.abs(z) <= halfDepth }
}
