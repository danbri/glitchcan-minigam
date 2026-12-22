// Metres in the landing site's tangent frame. +Y is out, -Z points up the valley.
import { meshSDF } from '../../../src/engine/sdf-mesh.js'
import { RADIUS, lodMix, vault, melt, erode } from './plan.js'

function hash(x, z) {
  let k = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(z, 0x734cf95d)
  k = Math.imul(k ^ (k >>> 16), 0x45d9f3b)
  k = Math.imul(k ^ (k >>> 16), 0x45d9f3b)
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296
}
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z)
  let a = x - i,
    b = z - j
  a *= a * (3 - 2 * a)
  b *= b * (3 - 2 * b)
  return (
    (1 - b) * ((1 - a) * hash(i, j) + a * hash(i + 1, j)) +
    b * ((1 - a) * hash(i, j + 1) + a * hash(i + 1, j + 1))
  )
}
const { min, max, sqrt, abs, sin } = Math
const sq = (x) => x * x

function lens(x, y, z, w, h, d) {
  return (sqrt(sq(x / w) + sq(y / h) + sq(z / d)) - 1) * min(w, h, d)
}

// Folded water ice. Normalise the ellipsoids by the smallest axis, and
// bound the extra slope of the strata before using the field for travel.
export function ice(x, y, z) {
  const bound = max(abs(x) - 38, abs(z) - 29, y - 31, -y - 20)
  if (bound > 0) return bound + 1
  let rock = melt(lens(x + 13, y - 3, z, 17, 19, 21), lens(x - 14, y - 4, z + 3, 19, 16, 21), 5)
  rock = melt(rock, lens(x + 3, y - 13, z - 6, 19, 5, 11), 2)
  rock = melt(rock, lens(x - 3, y - 10, z + 13, 15, 6, 11), 2)
  rock = melt(rock, lens(x + 16, y - 9, z - 14, 12, 6, 11), 2)
  rock = melt(rock, lens(x - 18, y - 3, z - 12, 14, 9, 10), 3)
  rock = melt(rock, lens(x - 23, y - 12, z + 3, 10, 12, 10), 3)
  rock = melt(rock, lens(x + 20, y - 13, z + 3, 11, 13, 12), 3)
  const band = y + 0.17 * x + 0.32 * sin(z * 0.49 + x * 0.24)
  rock +=
    (1 - 0.78 * lodMix(y, 15, 22)) *
    (0.65 * sin(band * 1.65) +
      0.22 * sin(band * 4.1) +
      0.76 * sin(x * 0.83 + z * 0.42 + sin(y * 0.65)) * sin(z * 0.61))
  // Three intersecting galleries, one opening to daylight through the roof.
  // The last subtraction has precedence, so stratification never plugs the bore.
  const mouth = lodMix(abs(z), 5, 19)
  const erosion = erode(mouth, sin(band * 1.71), sin(x * 0.7 + z * 0.43), sin(y * 0.68 - z * 0.69))
  const tunnel = sqrt(max(0, vault(x, y, max(0, abs(z) - 48)) + 36)) - 6 - erosion
  const vent = sqrt(sq(x - 3) + sq(z + 3)) - 5
  const gallery = sqrt(sq(y - 4) + sq(z + 0.16 * x + 2)) - 4.4
  const window = sqrt(sq(y - 8) + sq(x - 18)) - 5.7
  const voids = melt(melt(tunnel, vent, 2), melt(gallery, window, 2), 2)
  return max(rock, -voids)
}

function terrain(x, z) {
  const r = sqrt(x * x + z * z)
  const bend = (-r * r) / (RADIUS + sqrt(RADIUS * RADIUS - r * r))
  let v =
    0.1 * noise(x * 0.48, z * 0.48) +
    0.22 * noise(x * 0.17, z * 0.16) +
    0.32 * noise(x * 0.07, z * 0.07) -
    0.27
  // Fade the unfiltered metre-scale octaves before the valley grid widens.
  v *= 1 - lodMix(r, 40, 85)
  // Ridged fractal relief, with a gently braided outwash plain near the arch.
  for (let s = 6; s < 90000; s *= 3.16) {
    const w = lodMix(r, s * 1.3, s * 4.8)
    if (!w) break
    if (r > s * 14) continue
    const ridge = 1 - abs(2 * noise(17 + (0.63 * x + 0.78 * z) / s, 71 + (0.78 * x - 0.63 * z) / s) - 1)
    v +=
      w *
      (1 - lodMix(r, 6 * s, 14 * s)) *
      s *
      (0.06 + 0.44 * ridge * ridge) *
      (0.45 + noise((z / s) * 0.42, (x / s) * 0.38))
  }
  return bend + v * (0.054 + 0.94 * lodMix(max(abs(x) * 1.23, r * 0.43), 12, 66))
}

// The height probe interpolates the *same triangles* as the drawn floor.
const N = 160,
  L = 2 * N + 1
const axis = Float64Array.from({ length: L }, (_, i) => {
  const s = abs(i - N)
  return Math.sign(i - N) * (s <= 80 ? s * 0.5 : 40 * Math.exp((s - 80) * 0.105))
})
const H = new Float32Array(L * L)
for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) H[i + L * j] = terrain(axis[i], axis[j])
function cell(x) {
  const a = abs(x)
  const t = a <= 40 ? a * 2 : 80 + Math.log(a / 40) / 0.105
  return max(0, min(L - 2, Math.floor(N + Math.sign(x) * t)))
}
export function floor(x, z) {
  if (max(abs(x), abs(z)) > axis[L - 1]) return 0
  const i = cell(x),
    j = cell(z),
    k = i + L * j
  const a = (x - axis[i]) / (axis[i + 1] - axis[i]),
    b = (z - axis[j]) / (axis[j + 1] - axis[j])
  return a + b <= 1
    ? H[k] * (1 - a - b) + H[k + 1] * a + H[k + L] * b
    : H[k + L + 1] * (a + b - 1) + H[k + 1] * (1 - b) + H[k + L] * (1 - a)
}

// A low sun rakes the arch from the left. Cache shadows at the crossings.
export function light(x, y, z) {
  if (x < -39 || x > 115 || abs(z) > 60 || y > 31) return 1
  let shade = 1
  for (let t = 0.28; t < 105; t += 0.24 + t * 0.105) {
    const d = ice(x - 0.766 * t, y + 0.46 * t, z + 0.45 * t)
    if (d < 0) return 0
    shade = min(shade, (d * 12) / t)
  }
  return shade
}
export function landing() {
  const positions = new Float32Array(L * L * 3),
    normals = positions.slice(),
    colors = positions.slice()
  const indices = new Uint32Array((L - 1) * (L - 1) * 6)
  let k = 0
  for (let j = 0; j < L; j++)
    for (let i = 0; i < L; i++) {
      const a = i + j * L,
        x = axis[i],
        z = axis[j],
        y = H[a]
      positions.set([x, y, z], 3 * a)
      // Along either axis a cell can be metres wide but kilometres long.
      // Filter both slope estimates over the coarser footprint.
      const w = max(0.5, 0.09 * max(abs(x), abs(z)))
      const edge = axis[L - 1]
      const x0 = max(-edge, x - w),
        x1 = min(edge, x + w)
      const z0 = max(-edge, z - w),
        z1 = min(edge, z + w)
      const nx = (floor(x0, z) - floor(x1, z)) / (x1 - x0)
      const nz = (floor(x, z0) - floor(x, z1)) / (z1 - z0)
      const f = 1 / Math.hypot(nx, 1, nz)
      normals.set([nx * f, f, nz * f], 3 * a)
      colors.set([light(x, y, z), lodMix(ice(x, y, z), -0.5, 4), 0], 3 * a)
      if (i < L - 1 && j < L - 1) {
        indices.set([a, a + L, a + 1, a + 1, a + L, a + L + 1], k)
        k += 6
      }
    }
  return { positions, normals, colors, indices }
}

export function crag() {
  return meshSDF(ice, [-40, -3, -31, 40, 32, 31], 192, {
    color: ([x, y, z], [a, b, c], ao) => [light(x + 0.15 * a, y + 0.15 * b, z + 0.15 * c), ao, 1],
    occlusion: 0.66,
  })
}

// Independent seeded size bands. Each stone is a curved opaque splat.
export function gravel() {
  const bands = []
  for (const [scale, count, extent] of [
    [1.25, 1600, 120],
    [0.29, 6500, 66],
    [0.078, 12500, 44],
    [0.024, 10800, 13],
    [0.081, 920, 2.7],
    [0.019, 3900, 3.2],
  ]) {
    const stones = []
    for (let i = 0; i < count; i++) {
      const x = (hash(i, count) * 2 - 1) * extent,
        z = (hash(i, 2 * count) * 2 - 1) * extent + (extent <= 13 ? -33 : 0)
      if ((extent > 4 && noise(x * 0.26, z * 0.27) < 0.25) || ice(x, floor(x, z), z) < 0) continue
      const r = scale * (0.19 + 0.81 * sq(hash(i, 12)))
      if (r > 0.18 && (abs(x) < 4 || (abs(x) < 8 && z > 30))) continue
      const y = floor(x, z) + r * 0.16
      stones.push(x, y, z, r, hash(i, 776), light(x, y + r * 0.25, z))
    }
    bands.push({ scale, data: new Float32Array(stones) })
  }
  return bands
}
