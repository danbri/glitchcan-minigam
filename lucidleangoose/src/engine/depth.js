// One depth convention for every WebGPU pass: reversed Z in a float32 buffer.
// Near plane -> depth 1, far plane -> depth 0, cleared to 0, tested with
// 'greater'. Float depth plus reversed Z keeps about 7 significant digits of
// distance at every range, so a 0.02 m near plane and a 40 km far plane both
// work. Design and measurements: docs/floating-origin-20261214.md.

export const DEPTH_FORMAT = 'depth32float'
export const REVERSED_Z = true
/** Depth clear value: the far plane. */
export const DEPTH_CLEAR = REVERSED_Z ? 0 : 1
/** NDC z of the near and far planes (WGSL constants for unprojection). */
export const NEAR_Z = REVERSED_Z ? 1 : 0
export const FAR_Z = REVERSED_Z ? 0 : 1

const flip = { less: 'greater', 'less-equal': 'greater-equal', greater: 'less', 'greater-equal': 'less-equal' }

/** Map a compare operation written for standard Z ('less' = nearer) to the engine convention. */
export function depthCompare(op) {
  return REVERSED_Z ? (flip[op] ?? op) : op
}

/**
 * Left-multiply a WebGPU-convention projection (clip z in [0, w], near -> 0)
 * by R = [1 0 0 0; 0 1 0 0; 0 0 -1 1; 0 0 0 1], in place: z' = w - z.
 * Works for perspective, orthographic and the asymmetric XR projections, with
 * no need to know near and far. x, y and w are unchanged, so screen positions,
 * frustum planes and splat sort keys are unchanged. `m` is a three.js Matrix4
 * or a column-major array of 16.
 */
export function reverseDepth(m) {
  if (!REVERSED_Z) return m
  const e = m.elements ?? m
  for (let c = 0; c < 16; c += 4) e[c + 2] = e[c + 3] - e[c + 2]
  return m
}

/** View-space distance -> stored depth for a perspective projection (reversed or standard). */
export function depthAt(distance, near, far, reversed = REVERSED_Z) {
  const d = (near * (far - distance)) / (distance * (far - near))
  return reversed ? d : 1 - d
}

/**
 * Headset depth range in metres. With reversed float depth a 40 km far plane
 * costs no near precision, so streamed cells stay visible in XR (it was 1.3 km).
 */
export const XR_DEPTH = Object.freeze({ near: 0.045, far: 40000 })
