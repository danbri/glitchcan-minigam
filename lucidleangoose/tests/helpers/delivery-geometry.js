import { Vector3 } from 'three'

const caseHalf = [0.115, 0.08, 0.076]
// Clone these local case axes before rotating them into the actor frame.
export const basis = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]

// A positive gap certifies separation in metres. An ellipsoid witness
// identifies a point on or within the case that is inside the ellipsoid.
export function clearance(center, axes, shape, half = caseHalf) {
  const { a, b, size, quat } = shape
  const offset = shape.center.clone().sub(center)
  const inverse = quat.clone().invert()
  const local = new Vector3()
  function gap(axis) {
    const box = axes.reduce((depth, edge, i) => depth + half[i] * Math.abs(edge.dot(axis)), 0)
    if (shape.type === 'taper') {
      const start = a.dot(axis) - center.dot(axis), end = b.dot(axis) - center.dot(axis)
      return Math.max(Math.min(start - size.x, end - size.z), -Math.max(start + size.x, end + size.z)) - box
    }
    local.copy(axis).applyQuaternion(inverse).multiply(size)
    return Math.abs(offset.dot(axis)) - local.length() - box
  }

  let best = Math.max(...axes.map(gap))
  if (best > 0) return { gap: best }
  const clamp = (x, i) => Math.max(-half[i], Math.min(half[i], x))
  const at = axes.map((edge, i) => clamp(offset.dot(edge), i))
  const direction = offset.clone()
  axes.forEach((edge, i) => direction.addScaledVector(edge, -at[i]))
  if (direction.lengthSq() > 0) best = Math.max(best, gap(direction.normalize()))
  if (best > 0 || shape.type !== 'ellipsoid') return { gap: best }

  // Scale into the ellipsoid's unit ball and minimize distance to that
  // centre on the transformed case, one clamped case coordinate at a time.
  const point = offset.clone().negate().applyQuaternion(inverse).divide(size)
  const edges = axes.map(edge => edge.clone().applyQuaternion(inverse).divide(size))
  edges.forEach((edge, i) => point.addScaledVector(edge, at[i]))
  for (let step = 0; step < 32; step++) {
    edges.forEach((edge, i) => {
      const next = clamp(at[i] - point.dot(edge) / edge.lengthSq(), i)
      point.addScaledVector(edge, next - at[i])
      at[i] = next
    })
  }
  const radius = point.length()
  if (radius < 1 - 1e-12) return { gap: best, witness: { casePoint: at, ellipsoidRadius: radius } }
  const normal = point.divide(size).applyQuaternion(quat).normalize()
  return { gap: Math.max(best, gap(normal)) }
}

// A taper is the union of balls with interpolated centres and radii.
// The rounded-box SDF minus the ball radius is convex along that segment.
// Give both endpoints in the same frame as the box's translation.
export function gapToBox(a, b, r1, r2, { params: { size, round }, transform: { translate } }) {
  const [cx, cy, cz] = translate
  const [hx, hy, hz] = size
  function gap(t) {
    const x = Math.abs(a.x + (b.x - a.x) * t - cx) - hx + round
    const y = Math.abs(a.y + (b.y - a.y) * t - cy) - hy + round
    const z = Math.abs(a.z + (b.z - a.z) * t - cz) - hz + round
    return Math.hypot(Math.max(0, x), Math.max(0, y), Math.max(0, z)) +
      Math.min(0, Math.max(x, y, z)) - round - (r1 + (r2 - r1) * t)
  }
  let lo = 0, hi = 1
  for (let i = 0; i < 32; i++) {
    const u = (2 * lo + hi) / 3, v = (lo + 2 * hi) / 3
    if (gap(u) <= gap(v)) hi = v
    else lo = u
  }
  return Math.min(gap(0), gap(1), gap((lo + hi) / 2))
}
