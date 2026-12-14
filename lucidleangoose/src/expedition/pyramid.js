// The terrain is unchanged during streaming. Revisit only 8-row workgroups
// whose subtree contains one or more of the uploaded building rows.
import { bandCounts, bandIndex } from './pyramid-plan.js'

export function createPyramidPlan() {
  // WGSL packs four remapped rows per uniform vector. Bindings must start
  // on 256-byte boundaries. All levels share one upload and one buffer.
  const stride = Math.ceil(bandCounts[0] / 64) * 64
  const rows = new Uint32Array(stride * bandCounts.length)
  const counts = new Uint8Array(bandCounts.length)
  const marked = new Uint8Array(rows.length)
  const plan = {
    rows,
    counts,
    widths: bandCounts,
    stride,
    update(order, start, end) {
      if (!order) {
        // Region changes and terrain recentering invalidate every level.
        for (let l = 0; l < counts.length; l++) {
          counts[l] = bandCounts[l]
          for (let b = 0; b < counts[l]; b++) rows[l * stride + b] = b * 8
        }
        return
      }
      marked.fill(0)
      counts.fill(0)
      for (let i = start; i < end; i++) {
        const base = (order[i] >> 3) * counts.length
        for (let l = 0; l < counts.length; l++) {
          const b = bandIndex[base + l]
          const offset = stride * l
          // This band's parents were all marked on its first occurrence.
          if (marked[offset + b]) break
          marked[offset + b] = 1
          rows[offset + counts[l]++] = b * 8
        }
      }
    },
  }
  return plan
}
