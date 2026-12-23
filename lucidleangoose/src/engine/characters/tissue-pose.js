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
/** The table. file: readHeadSdf() of ana-quiet.bin. all: number of nodes of the tissue volume. Its error in new poses: 3.8 mm (root mean square), more in a deep knee bend. */
export function quietTable({ a, quiet }, all) {
  const turns = new Float32Array(3 * JOINTS.length), f = new Float32Array(9 * JOINTS.length), out = new Float32Array(3 * all), n = a.node.length
  return {
    /** M: 12 numbers for each matrix. -> how far each skin node of the quiet tissue is from where the bones alone put it, in the world, m at the size of the rest pose; 0 for nodes inside. */
    shift(M) {
      turnsOf(M, turns); const k = quiet.scale / Math.hypot(M[0], M[4], M[8])
      for (let j = 0; j < JOINTS.length; j++) { const x = turns[3 * j], y = turns[3 * j + 1], z = turns[3 * j + 2]; f.set([x, y, z, x * x, x * y, x * z, y * y, y * z, z * z], 9 * j) }
      for (let i = 0; i < n; i++) {
        let x = 0, y = 0, z = 0; for (let p = a.first[i]; p < a.first[i + 1]; p++) { const o = 27 * p, g = 9 * a.joint[p]; for (let c = 0; c < 9; c++) { const v = f[g + c], q = o + 3 * c; x += v * a.w[q]; y += v * a.w[q + 1]; z += v * a.w[q + 2] } }
        const m = 12 * a.main[i], o = 3 * a.node[i]; for (let r = 0; r < 3; r++) out[o + r] = k * (M[m + 4 * r] * x + M[m + 4 * r + 1] * y + M[m + 4 * r + 2] * z)
      }
      return out
    },
  }
}
