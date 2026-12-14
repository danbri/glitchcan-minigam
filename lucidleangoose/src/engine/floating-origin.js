// Floating origin. World positions stay in doubles (three.js matrices are
// plain JS arrays); only positions relative to a camera-near origin reach
// float32 on the GPU. The origin moves when the eye goes more than
// `threshold` world units from it (horizontally), to the eye's point snapped
// to a `cell` grid, so it moves seldom and by whole cells.
// Design, measurements and limits: docs/floating-origin-20261214.md.
import { Matrix4, Vector3 } from 'three'

export const ORIGIN_DEFAULTS = Object.freeze({ threshold: 1024, cell: 512, vertical: false })

/**
 * @param {{threshold?:number, cell?:number, vertical?:boolean}} options
 *   threshold: eye-to-origin distance (world units) that starts a recentre.
 *   cell: the origin snaps to multiples of this (cell < threshold * sqrt 2
 *     keeps the eye inside the threshold after a recentre: no oscillation).
 *   vertical: also move the origin in y. Off by default: worlds here are
 *     local tangent frames a few km high at most, and shaders use world y
 *     for heights (water cut, mist, wet lines).
 */
export function floatingOrigin(options = {}) {
  const { threshold, cell, vertical } = { ...ORIGIN_DEFAULTS, ...options }
  if (!(threshold > 0) || !(cell > 0) || cell >= threshold * Math.SQRT2)
    throw new RangeError('floatingOrigin: need 0 < cell < threshold * sqrt 2')
  const origin = new Vector3()
  let recentres = 0
  const snap = (v) => Math.round(v / cell) * cell
  return {
    origin,
    threshold,
    cell,
    vertical,
    get recentres() {
      return recentres
    },
    /** Distance (world units) from the origin to `eye` that the recentre test uses. */
    offset(eye) {
      const dx = eye.x - origin.x,
        dz = eye.z - origin.z,
        dy = vertical ? eye.y - origin.y : 0
      return Math.hypot(dx, dy, dz)
    },
    /** Move the origin if the eye is past the threshold. Returns true on a recentre. */
    update(eye) {
      if (this.offset(eye) <= threshold) return false
      origin.set(snap(eye.x), vertical ? snap(eye.y) : 0, snap(eye.z))
      recentres++
      return true
    },
    reset() {
      origin.set(0, 0, 0)
    },
  }
}

/** out = vp * T(origin), in doubles: maps origin-relative positions to clip space. */
export function relativeViewProjection(vp, origin, out = new Matrix4()) {
  const e = vp.elements,
    o = out.elements
  if (out !== vp) for (let i = 0; i < 12; i++) o[i] = e[i]
  for (let r = 0; r < 4; r++)
    o[12 + r] = e[r] * origin.x + e[4 + r] * origin.y + e[8 + r] * origin.z + e[12 + r]
  return out
}

/** out = T(-origin) * m, in doubles: an object matrix relative to the origin. */
export function rebaseMatrix(m, origin, out = new Matrix4()) {
  const e = m.elements,
    o = out.elements
  const t = [origin.x, origin.y, origin.z]
  for (let c = 0; c < 16; c += 4) {
    const w = e[c + 3]
    o[c] = e[c] - t[0] * w
    o[c + 1] = e[c + 1] - t[1] * w
    o[c + 2] = e[c + 2] - t[2] * w
    o[c + 3] = w
  }
  return out
}

/**
 * The origin of a world: created on first use from `world.originOptions`.
 * Kept on the world so every renderer and both XR eyes share one origin.
 */
export function originOf(world) {
  return (world.floatingOrigin ??= floatingOrigin(world.originOptions))
}
