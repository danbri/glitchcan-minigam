// The pose of a body as a short list of numbers, for the table of the quiet shape of the tissue (scripts/layers/quiet-fit.py). No renderer.
// Record: docs/people-body/body-sdf.md, "The quiet shape".
/** Joints that bend the tissue: [link, link before it, kind]. Kind 'hinge': knee and elbow. */
export const JOINTS = [[1, 0, 'ball'], [2, 1, 'ball'], [8, 1, 'ball'], [3, 2, 'hinge'], [9, 8, 'hinge'], [10, 0, 'ball'], [13, 0, 'ball'], [11, 10, 'hinge'], [14, 13, 'hinge'], [12, 11, 'ball'], [15, 14, 'ball']]
/** M: 12 numbers for each matrix, links first. -> 3 numbers for each joint: axis times angle of its turn against the link before it. */
export function turnsOf(M, out = new Float32Array(3 * JOINTS.length)) {
  const k = 1 / (M[0] * M[0] + M[4] * M[4] + M[8] * M[8])
  JOINTS.forEach(([b, a], j) => {
    const r = (x, y) => k * (M[12 * a + x] * M[12 * b + y] + M[12 * a + 4 + x] * M[12 * b + 4 + y] + M[12 * a + 8 + x] * M[12 * b + 8 + y])
    const v = [r(2, 1) - r(1, 2), r(0, 2) - r(2, 0), r(1, 0) - r(0, 1)], s = Math.hypot(...v), angle = Math.atan2(s, r(0, 0) + r(1, 1) + r(2, 2) - 1), f = s > 1e-6 ? angle / s : 0.5
    for (let c = 0; c < 3; c++) out[3 * j + c] = f * v[c]
  })
  return out
}
