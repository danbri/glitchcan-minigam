import { BufferGeometry, Float32BufferAttribute } from 'three'

const { cos, sin, PI } = Math

// A phase sample is shared by an entire instance batch. All three levels use
// the same wrist, longest primary and bill positions to keep the silhouette
// stable across a level change. Local +Z forwards, unit extended wingspan.
export function rookModel(detail, phase) {
  const positions = [],
    colors = [],
    indices = []
  const lift = sin(phase)
  const beat = cos(phase)
  const tuck = 0.5 * (1 - beat) * beat * beat
  const bob = -0.014 * lift

  function point(x, y, z, value) {
    positions.push(x, y + bob, z)
    // Ink-blue iridescence, cold light on the shafts and leading edges.
    colors.push(value * 0.56, value * 0.74, value)
    return positions.length / 3 - 1
  }
  function tri(a, b, c) {
    indices.push(a, b, c)
  }
  function quad(a, b, c, d) {
    tri(a, b, c)
    tri(a, c, d)
  }

  // Shoulder, elbow, wrist and hand rotate separately. During recovery the
  // wrist flexes, the long primaries sweep back, and their tips lag the arm.
  const sections = [
    [0.115, 1.15 * lift - 0.47 * tuck],
    [0.224, 1.05 * lift - 0.2 * tuck],
    [0.322, 0.88 * lift + 0.29 * tuck],
    [0.5, 0.71 * lift + 0.95 * tuck - 0.23 * lift * beat],
  ]
  function wing(side) {
    function feather(span, chord, camber, tint) {
      let x = 0,
        y = 0,
        start = 0
      for (const [end, angle] of sections) {
        const len = Math.min(span, end) - start
        x += len * cos(angle)
        y += len * sin(angle)
        if (span <= end) break
        start = end
      }
      const wrist = Math.max(0, (span - 0.224) / 0.276)
      const sweep = 0.108 * tuck * wrist
      const twist = chord * (0.19 * beat + 0.14 * lift) * span * 2
      return point(side * (x - 0.022 * tuck * wrist), y + camber + twist, chord - sweep, tint)
    }
    const first = indices.length
    const tip = feather(0.5, -0.037, 0.001, 0.032)
    if (detail === 0) {
      const a = feather(0, 0.103, 0.005, 0.034)
      const b = feather(0.224, 0.127, 0.024, 0.022)
      const c = feather(0, -0.147, -0.005, 0.01)
      tri(a, b, c)
      tri(b, tip, c)
    } else if (detail === 1) {
      let lead = feather(0.014, 0.091, 0.008, 0.029),
        trail = feather(0.014, -0.081, -0.006, 0.012)
      for (const [span, z1, z2] of [
        [0.115, 0.115, -0.082],
        [0.224, 0.127, -0.071],
        [0.322, 0.096, -0.079],
      ]) {
        const a = feather(span, z1, 0.022, 0.052)
        const b = feather(span, z2, -0.002, 0.01)
        quad(lead, a, b, trail)
        lead = a
        trail = b
      }
      const blade = feather(0.44, 0.061, 0.005, 0.027)
      const barb = feather(0.462, -0.093, -0.008, 0.013)
      const notch = feather(0.392, -0.049, -0.006, 0.021)
      tri(lead, blade, tip)
      tri(lead, tip, notch)
      tri(lead, notch, trail)
      tri(notch, barb, trail)
    } else {
      // Tented airfoil, a narrow strip of silver on the carpal joint,
      // and tapered tips on each group of overlapping secondaries.
      let prev
      for (const [u, front, back, arch] of [
        [0.018, 0.076, -0.078, 0.025],
        [0.08, 0.089, -0.086, 0.027],
        [0.145, 0.107, -0.079, 0.031],
        [0.224, 0.127, -0.073, 0.027],
        [0.286, 0.113, -0.064, 0.02],
        [0.342, 0.082, -0.055, 0.014],
      ]) {
        const row = [
          feather(u, front, arch * 0.34, 0.022),
          feather(u, front - 0.016, arch * 0.72, u === 0.224 ? 0.135 : 0.072),
          feather(u, front * 0.34, arch, 0.032),
          feather(u, back * 0.45, arch * 0.55, 0.018),
          feather(u, back, -0.003, 0.009),
        ]
        if (prev) {
          for (let j = 0; j < 4; j++) quad(prev[j], row[j], row[j + 1], prev[j + 1])
          tri(prev[4], row[4], feather(u - 0.019, back - 0.016, -0.007, 0.014))
        }
        prev = row
      }
      // The leading tips form a spread hand. Broad inner vanes overlap
      // under the coverts, outer vanes separate visibly close to their tips.
      const fan = [
        [0.442, 0.077],
        [0.48, 0.029],
        [0.5, -0.037],
        [0.48, -0.086],
        [0.447, -0.103],
        [0.408, -0.106],
        [0.368, -0.1],
      ]
      for (const [i, [x, z]] of fan.entries()) {
        const root = 0.293 - i * 0.004
        const front = 0.11 - i * 0.022
        const edge = feather(root, front, 0.008, 0.026)
        const back = feather(root - 0.015, front - 0.048, -0.005, 0.009)
        const end = i === 2 ? tip : feather(x, z, -i * 0.002, 0.021)
        const knee = feather(x - 0.043, z + 0.027, 0.003, 0.054)
        const vane = feather(x - 0.037, z - 0.017, -0.005, 0.012)
        tri(edge, knee, back)
        tri(back, knee, vane)
        tri(knee, end, vane)
      }
    }
    // Keep the dorsal surface facing up after mirroring.
    if (side < 0)
      for (let i = first; i < indices.length; i += 3) {
        const a = indices[i]
        indices[i] = indices[i + 1]
        indices[i + 1] = a
      }
  }
  wing(1)
  wing(-1)

  const bill = point(0, 0.007, 0.235, 0.014)
  const tail = point(0, 0.007 - 0.014 * beat, -0.251, 0.011)
  if (detail === 0) {
    // Two crossed triangles keep edge-on silhouettes legible.
    tri(bill, point(-0.052, 0, -0.2, 0.01), point(0.052, 0, -0.2, 0.018))
    tri(tail, point(0, 0.056, 0.153, 0.032), point(0, -0.057, 0.14, 0.007))
  } else if (detail === 1) {
    const rump = point(0, 0.002, -0.153, 0.016)
    const ring = [
      point(0.048, 0, 0.043, 0.016),
      point(0, 0.055, 0.043, 0.047),
      point(-0.048, 0, 0.043, 0.016),
      point(0, -0.054, 0.043, 0.009),
    ]
    for (let i = 0; i < 4; i++) {
      const a = ring[i],
        b = ring[(i + 1) % 4]
      tri(a, b, bill)
      tri(b, a, rump)
    }
    for (const sign of [-1, 1])
      tri(ring[3], tail, point(sign * 0.069, 0.004 - 0.018 * beat, -0.216, 0.024))
  } else {
    // The keel, nape, arched skull and hooked bill share one tapered loft.
    let prev
    for (const [z, y, width, height] of [
      [-0.147, 0.001, 0.018, 0.013],
      [-0.055, 0.002, 0.044, 0.035],
      [0.044, -0.004, 0.047, 0.046],
      [0.104, 0.001, 0.034, 0.034],
      [0.14, 0.016, 0.036, 0.036],
      [0.17, 0.016, 0.026, 0.024],
      [0.193, 0.019, 0.015, 0.013],
      [0.225, 0.015, 0.005, 0.005],
    ]) {
      const sides = 6
      const ring = Array.from({ length: sides }, (_, j) => {
        const a = (2 * PI * j) / sides + PI * 0.5
        const gloss =
          j === 0 ? (z > 0.17 ? 0.11 : 0.058) : j === 3 ? 0.009 : j === 1 || j === 5 ? 0.022 : 0.011
        return point(width * cos(a), y + height * sin(a), z, gloss)
      })
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides
        if (prev) quad(prev[j], prev[k], ring[k], ring[j])
        else if (j > 0 && k > 0) tri(ring[0], ring[k], ring[j])
      }
      prev = ring
    }
    for (let i = 0; i < 6; i++) tri(prev[i], prev[(i + 1) % 6], bill)

    // Double wedge tail with a slightly spread fan, hinged at the rump.
    const root = point(0, -0.013, -0.085, 0.036)
    for (const side of [1, -1]) {
      let last = tail
      for (let i = 1; i <= 5; i++) {
        const x = 0.014 * i
        const edge = point(side * x, 0.009 - 0.013 * beat - i * 0.002, -0.251 + 0.0017 * i * i, 0.01)
        const quill = point(
          side * (x - 0.006),
          0.014 - 0.013 * beat - i * 0.002,
          -0.245 + 0.0017 * i * i,
          0.048,
        )
        tri(root, last, quill)
        tri(root, quill, edge)
        last = edge
      }
      // A tiny pin of reflected sky in each eye.
      const cheek = point(side * 0.032, 0.025, 0.154, 0.009)
      const brow = point(side * 0.03, 0.031, 0.145, 0.19)
      quad(
        cheek,
        brow,
        point(side * 0.033, 0.026, 0.139, 0.007),
        point(side * 0.034, 0.019, 0.147, 0.006),
      )
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
