// node scripts/metal-check.mjs [directory of fresh PNG captures]
// Compare the published lossless frames. ffmpeg only decodes pixels.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const plates = fileURLToPath(new URL('../docs/studies/02-metal/', import.meta.url))
const crop = { x: 390, y: 565, width: 195, height: 290 }
const { x, y, width, height } = crop
function pixels(version, view = 'pack') {
  const file = version === 'wire' && process.argv[2]
    ? join(process.argv[2], view + '.png') : join(plates, version + '-' + view + '.webp')
  const rgb = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { maxBuffer: 3000000 })
  if (rgb.length !== 864 * 1080 * 3) throw Error('Expected the 864 × 1080 studio frame')
  return Array.from({ length: width * height }, (_, i) => {
    const index = ((y + Math.floor(i / width)) * 864 + x + i % width) * 3
    return rgb.subarray(index, index + 3)
  })
}

function count(mask) {
  let pixels = 0, longestRow = 0, run = 0, solid3x3 = 0
  for (let i = 0; i < mask.length; i++) {
    const col = i % width
    if (col === 0 || !mask[i]) run = 0
    if (!mask[i]) continue
    pixels++
    longestRow = Math.max(longestRow, ++run)
    if (col && col + 1 < width && [-width, 0, width].every(d => mask[i + d - 1] && mask[i + d] && mask[i + d + 1])) solid3x3++
  }
  return { pixels, longestRow, solid3x3 }
}

const pale = {}
for (const version of ['before', 'after', 'wire']) {
  pale[version] = count(pixels(version).map(([r, g, b]) => g >= 140 && b >= 140 && Math.abs(r - g) < 55))
}
// A screen-space proxy for the cool undercoat, not an estimate of its physical area.
// Requiring the same shift under both lamps excludes highlights that move with the key.
function cooler(view) {
  const prev = pixels('after', view)
  return pixels('wire', view).map(([r, g, b], i) =>
    r <= prev[i][0] - 12 && (g >= prev[i][1] + 12 || b >= prev[i][2] + 12))
}
const key = cooler('pack'), rake = cooler('pack-rake')
const cool = { key: count(key), rake: count(rake), both: count(key.map((p, i) => p && rake[i])) }
console.log(JSON.stringify({ crop, pale, cool }, null, 2))
if (!cool.both.pixels || cool.both.solid3x3 || pale.wire.longestRow > 2) {
  throw Error('Inspect for missing primer or broad chips')
}
