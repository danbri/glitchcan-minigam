// Compare controls independently, then try unfamiliar locations on both sides.
// node scripts/ape-support.mjs > docs/studies/05-figures/ape-support.json
import { reachTrial } from './ape-reach.mjs'

const standard = [[0.36, 0.6, 0.8], [0.44, 0.35, 0.69], [0.29, 0.82, 0.94]]
const other = [[0.38, 0.46, 0.73], [0.34, 0.71, 0.88], [0.27, 0.78, 0.84], [0.45, 0.55, 0.82],
  [0.31, 0.85, 0.88], [0.42, 0.42, 0.78], [0.29, 0.49, 0.76], [0.39, 0.73, 0.91]]
const rows = []
const last = [[0.34, 0.4, 0.71], [0.4, 0.54, 0.79], [0.37, 0.68, 0.86],
  [0.3, 0.76, 0.86], [0.32, 0.81, 0.91], [0.26, 0.83, 0.9]]
function compare(points, options, series) {
  for (const hz of [60, 72, 90]) for (const side of [-1, 1]) for (const [x, y, z] of points) {
    const point = [x * side, y, z]
    const { support, maxGap, lateMargin, bad } = reachTrial({ hz, mode: 'feedback', side, point, releaseLean: false, ...options })
    rows.push({ series, hz, point, ...options, mass: support.mass, lostMs: support.lostMs, longestMs: support.longestMs,
      lateLostMs: support.lateLostMs, peakBW: support.peakBW, maxGap, lateMargin, bad })
  }
}

compare(standard, { inclusive: false, lean: 0 }, 'original')
compare(standard, { lean: 0 }, 'mass')
for (const pace of [0.52, 0.6, 0.7, 0.82, 0.95]) compare([standard[2]], { lean: 0, pace }, 'pace')
for (const lean of [0.01, 0.025, 0.04, 0.055, 0.07, -0.015]) compare([standard[2]], { lean }, 'lean')
compare(other, { lean: 0 }, 'other')
compare(other, { lean: 0.025 }, 'other')
for (const releaseLean of [false, true]) for (const limit of [0.1, 0.15]) {
  compare([other[2], other[4], standard[2]], { lean: 0.025, releaseLean, limit }, 'close')
}
compare(other, { lean: 0.025, releaseLean: true }, 'other')
compare(last, { lean: 0.025, releaseLean: true }, 'last')

console.log(JSON.stringify(rows, (_, v) => typeof v === 'number' ? +v.toFixed(5) : v, 2))
