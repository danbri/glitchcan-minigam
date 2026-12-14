// A continuous path through improved 3D Perlin noise. Non-integral offsets
// keep independent channels from all crossing zero on the same beat.
// This has no random state, so replay is independent of drawing frequency.
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

const field = new ImprovedNoise()
export function perlin(t, seed = 0) {
  const v = field.noise(t + 0.731 * seed + 0.362, 5.334 + seed * 11.63, 3.183 + seed * 3.823)
  return Math.max(-1, Math.min(1, v * 1.46))
}
