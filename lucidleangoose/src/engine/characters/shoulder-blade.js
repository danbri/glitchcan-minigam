// A solved girdle drives both layers. The arm-only estimate below is
// for reference bodies without mechanical shoulder girdles.
// The head of the upper arm bone stays at the joint of the solver. So the blade turns about that joint, and the collar bone goes to its outer end.
// Limit: because the joint cannot move, the outer end of the stiff collar bone and the blade overlap by up to 8.5 mm with the arm high (measured on Ana).
// Plain numbers, no renderer. x forward, y up, z to her right; any unit of length. Record: docs/people-body/sdf-body.md, "The gliding shoulder blade".
const { sin, cos, acos, hypot, min, max } = Math
const unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// 3 x 3 matrices, rows.
const times = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j])), on = (m, v) => [0, 3, 6].map((r) => m[r] * v[0] + m[r + 1] * v[1] + m[r + 2] * v[2])
const about = ([x, y, z], a) => { const c = cos(a), s = sin(a), t = 1 - c; return [c + t * x * x, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, c + t * y * y, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, c + t * z * z] }
/** A turn about a point as 12 numbers, 3 rows. */
const round = (m, p) => { const q = on(m, p); return [0, 1, 2].flatMap((i) => [m[3 * i], m[3 * i + 1], m[3 * i + 2], p[i] - q[i]]) }
const mirror = (m) => m.map((v, i) => ([2, 6, 8, 9, 11].includes(i) ? -v : v)), flip = (v) => [v[0], v[1], -v[2]]

/**
 * arm: direction of the upper arm, from shoulder to elbow, in the frame of the chest at rest ([0, -1, 0] hangs down). left: true for the left side.
 * at: { joint, sc, ac } of the RIGHT side at rest: joint of the arm, inner end of the collar bone, outer end of the collar bone on the blade.
 * Returns { blade, collar, lift }: turns against the chest, 12 numbers each (3 rows, from the rest pose, in the unit of `at`), and the angle of the arm from straight down.
 */
export function shoulderGirdle(arm, left, at, measured) {
  const a = unit(left ? flip(arm) : arm), lift = acos(min(1, max(-1, -a[1])))
  if (measured) {
    const collar = round(measured.rotation, measured.pivot)
    const blade = round(measured.blade, measured.ac)
    // Transport the AC centre with the clavicle before the blade turns.
    const delta = on(measured.rotation, measured.ac)
    for(let k=0;k<3;k++) blade[4*k+3] += delta[k]+collar[4*k+3]-measured.ac[k]
    return { blade, collar, lift }
  }
  // Upward turn after the first 25 degrees; at most 0.25 rad, because more puts the lower tip through the skin while the joint cannot rise.
  const turn = min(0.25, 0.2 * max(0, lift - 0.43) * smooth(0.3, 0.8, lift))
  // Glide round the ribs: the inner edge goes outward and forward, up to 12 degrees about the vertical. High up the blade tilts back, up to 9 degrees.
  const glide = times(about([0, -1, 0], 0.21 * smooth(0.6, 2, lift)), about([0, 0, -1], 0.16 * smooth(1.9, 2.7, lift)))
  const B = times(glide, about(unit([-1, 0, 0.4]), turn)), blade = round(B, at.joint)
  // The collar bone follows the blade, and rolls back about its own line, so that its front bow goes up, up to 32 degrees.
  const end = [0, 1, 2].map((r) => blade[4 * r] * at.ac[0] + blade[4 * r + 1] * at.ac[1] + blade[4 * r + 2] * at.ac[2] + blade[4 * r + 3])
  const was = unit(sub(at.ac, at.sc)), now = unit(sub(end, at.sc)), n = cross(was, now), l = hypot(...n), to = l < 1e-9 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : about(n.map((v) => v / l), Math.atan2(l, dot(was, now)))
  const collar = round(times(about(now, 0.56 * smooth(1.2, 2.5, lift)), to), at.sc)
  return { blade: left ? mirror(blade) : blade, collar: left ? mirror(collar) : collar, lift }
}
