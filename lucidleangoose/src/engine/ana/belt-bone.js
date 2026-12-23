// The belt goes with the trunk as one stiff piece. Half-way between pelvis and chest, and in a forward bend it slides forward and up and tilts, because the front of the trunk fills there.
// Slide and tilt come from a search on the body in a bend of 45 degrees (docs/people-body/garments.md). No imports: the check scripts use the same rule.
export const BELT = 112, SLIDE = [0.017, 0.004], TILT = (3 * Math.PI) / 180, AT = [0, 1.12, 0]
/** M: three rows for each bone, in metres from the rest pose. Writes bone BELT. */
export function beltBone(M) {
  const row = (b, i) => [M[12 * b + 4 * i], M[12 * b + 4 * i + 1], M[12 * b + 4 * i + 2], M[12 * b + 4 * i + 3]], mean = [0, 1, 2].map((i) => row(0, i).map((v, j) => (v + row(1, i)[j]) / 2)), col = (j) => mean.map((r) => r[j])
  const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l) }, x = unit(col(0)), y0 = col(1), d = x[0] * y0[0] + x[1] * y0[1] + x[2] * y0[2], y = unit(y0.map((v, i) => v - d * x[i])), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  const turned = (a, b) => [0, 1, 2].reduce((s, i) => s + M[4 * i + a] * M[12 + 4 * i + b], 0), bend = Math.min(1.35, Math.max(0, Math.atan2(-turned(1, 0), turned(0, 0)) / (Math.PI / 4))) // 1 at 45 degrees forward
  const c = Math.cos(bend * TILT), s = Math.sin(bend * TILT)
  for (let i = 0; i < 3; i++) {
    const p = x[i] * c + y[i] * s, q = -x[i] * s + y[i] * c, r = z[i], at = mean[i][0] * AT[0] + mean[i][1] * AT[1] + mean[i][2] * AT[2] + mean[i][3] + bend * (SLIDE[0] * x[i] + SLIDE[1] * y[i])
    M.set([p, q, r, at - p * AT[0] - q * AT[1] - r * AT[2]], 12 * BELT + 4 * i)
  }
  return M
}
