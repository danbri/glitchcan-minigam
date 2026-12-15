// The top of One Canada Square as geometry a character can hold and a flyer must miss: the 25 m pyramid on the
// 210 m upper tier, from the building rows of the Docklands extract (public/london/map.json: the 'spire' row and the
// tier's 'facade' row, outlines in decimetres, heights above the quay; london.js draws the same pyramid). Frame
// metres: x east, z south, y above ODN, origin One Canada Square (geo-frame.js DOCKLANDS). No three.js.
// Design: docs/rooftop-stand-20261215.md, section 2.

const { hypot, atan2, max, min, abs, sqrt, cos, sin } = Math

/** The quay level of the extract (london.js QUAY): building heights are above it. */
export const QUAY = 3.8
/** One Canada Square's rows in public/london/map.json (checked by tests/rooftop-stand.test.js). */
export const OCS_ROWS = Object.freeze({
  spire: Object.freeze([235, 0, 0, 'spire', Object.freeze([-150, -243, -202, 124, 178, 177, 229, -189])]),
  tier: Object.freeze([210, 0, 50, 'facade', Object.freeze([-221, -277, -279, 137, 217, 213, 279, -206])]),
})

// An oriented rectangle fitted to four corners (decimetres, in order round the outline): centre, axes, half sizes.
function box(outline) {
  const p = []
  for (let i = 0; i < 8; i += 2) p.push([outline[i] / 10, outline[i + 1] / 10])
  const centre = [(p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4]
  // u: the mean of the two edges 0->3 and 1->2; v: of 0->1 and 3->2
  const u = [(p[3][0] - p[0][0] + p[2][0] - p[1][0]) / 2, (p[3][1] - p[0][1] + p[2][1] - p[1][1]) / 2]
  const v = [(p[1][0] - p[0][0] + p[2][0] - p[3][0]) / 2, (p[1][1] - p[0][1] + p[2][1] - p[3][1]) / 2]
  return { centre, yaw: atan2(u[1], u[0]), half: [hypot(...u) / 2, hypot(...v) / 2] }
}

/**
 * The roof from the two rows. Returns { centre [x, z], yaw (the u axis from east toward south, radians), U, V (unit
 * axes in x, z), half [a, b] (the pyramid's base half sizes), base (y of the pyramid's foot and of the tier roof),
 * apex (y), tier { half [a, b], centre }, height (of the pyramid) }.
 */
export function roofFromRows(spire = OCS_ROWS.spire, tier = OCS_ROWS.tier, quay = QUAY) {
  const s = box(spire[4]),
    t = box(tier[4])
  const apex = quay + spire[0],
    base = apex - 25
  const U = [cos(s.yaw), sin(s.yaw)],
    V = [-U[1], U[0]]
  // the tier's half sizes along the pyramid's axes (the two outlines are within 0.5 degrees of each other)
  return {
    centre: s.centre,
    yaw: s.yaw,
    U,
    V,
    half: s.half,
    base,
    apex,
    height: apex - base,
    tier: { centre: t.centre, half: t.half, top: quay + tier[0] },
  }
}

export const OCS_ROOF = Object.freeze(roofFromRows())

/** Frame x, z -> the roof's u, v (metres along its axes from the pyramid's centre). */
export function toRoof(roof, x, z) {
  const dx = x - roof.centre[0],
    dz = z - roof.centre[1]
  return [dx * roof.U[0] + dz * roof.U[1], dx * roof.V[0] + dz * roof.V[1]]
}
/** The roof's u, v -> frame x, z. */
export function fromRoof(roof, u, v) {
  return [roof.centre[0] + u * roof.U[0] + v * roof.V[0], roof.centre[1] + u * roof.U[1] + v * roof.V[1]]
}

/** The top surface's height at frame x, z: the pyramid, the tier's roof round it, or -Infinity off the building. */
export function roofHeight(roof, x, z) {
  const [u, v] = toRoof(roof, x, z)
  const [a, b] = roof.half
  const s = max(abs(u) / a, abs(v) / b)
  if (s <= 1) return roof.base + roof.height * (1 - s)
  const [tu, tv] = toRoof(roof, roof.tier.centre[0], roof.tier.centre[1])
  if (abs(u - tu) <= roof.tier.half[0] && abs(v - tv) <= roof.tier.half[1]) return roof.tier.top
  return -Infinity
}

/**
 * Signed distance (metres, about: exact on the faces, a bound near the edges) from a frame point to the building's
 * top: the tier as a box down to the street, the pyramid as four planes over it. Negative inside. A flyer keeps this
 * above its own radius; a look-ahead uses it to steer.
 */
export function roofDistance(roof, x, y, z) {
  const [u, v] = toRoof(roof, x, z)
  const [tu, tv] = toRoof(roof, roof.tier.centre[0], roof.tier.centre[1])
  // the tier: a box from the street (y 0) to its roof
  const qx = abs(u - tu) - roof.tier.half[0],
    qz = abs(v - tv) - roof.tier.half[1],
    qy = abs(y - roof.tier.top / 2) - roof.tier.top / 2
  const outside = hypot(max(qx, 0), max(qy, 0), max(qz, 0))
  const tierD = outside + min(max(qx, qy, qz), 0)
  // the pyramid: the largest of its four face planes and its base plane (a convex solid)
  const [a, b] = roof.half,
    h = roof.height
  const yl = y - roof.base
  const fu = (h * abs(u) + a * yl - a * h) / hypot(h, a),
    fv = (h * abs(v) + b * yl - b * h) / hypot(h, b)
  const pyrD = max(fu, fv, -yl)
  return min(tierD, pyrD)
}

/** The gradient of roofDistance (unit, frame axes) by central differences. */
export function roofNormal(roof, x, y, z, out = [0, 1, 0]) {
  const e = 0.25
  const dx = roofDistance(roof, x + e, y, z) - roofDistance(roof, x - e, y, z),
    dy = roofDistance(roof, x, y + e, z) - roofDistance(roof, x, y - e, z),
    dz = roofDistance(roof, x, y, z + e) - roofDistance(roof, x, y, z - e)
  const l = hypot(dx, dy, dz) || 1
  out[0] = dx / l
  out[1] = dy / l
  out[2] = dz / l
  return out
}

/**
 * Holds on the pyramid's faces for hands and feet: the joints of the cladding, every `step` metres along each face's
 * level lines between heights `from` and `to` above the pyramid's foot. Each { p [x, y, z] frame metres, face (0..3:
 * +u, +v, -u, -v), n (the face's outward normal), slope (radians) }. The faces lean at about 53 degrees: the anatomy's
 * contact is a level patch at the hold's height (anatomy.js support), the friction of a hand clamped round a joint.
 */
export function roofHolds(roof, { from = 17, to = 22.5, step = 1.1 } = {}) {
  const out = []
  const [a, b] = roof.half,
    h = roof.height
  for (let y = from; y <= to + 1e-9; y += step) {
    const k = 1 - y / h
    for (let face = 0; face < 4; face++) {
      const alongU = face % 2 === 1
      const across = (alongU ? b : a) * k
      const span = (alongU ? a : b) * k
      const sign = face < 2 ? 1 : -1
      const normalUV = alongU ? [0, sign * h, b] : [sign * h, 0, a]
      const nl = hypot(normalUV[0], normalUV[1], normalUV[2])
      // the face's normal in frame axes
      const nu = normalUV[0] / nl,
        nv = normalUV[1] / nl,
        ny = normalUV[2] / nl
      const nrm = [nu * roof.U[0] + nv * roof.V[0], ny, nu * roof.U[1] + nv * roof.V[1]]
      const count = max(1, Math.round((2 * span) / step))
      for (let i = 0; i <= count; i++) {
        const t = -span + (2 * span * i) / count
        const [u, v] = alongU ? [t, sign * across] : [sign * across, t]
        const [x, z] = fromRoof(roof, u, v)
        out.push({ p: [x, roof.base + y, z], face, n: nrm, slope: atan2(sqrt(nrm[0] ** 2 + nrm[2] ** 2), nrm[1]) })
      }
    }
  }
  return out
}
