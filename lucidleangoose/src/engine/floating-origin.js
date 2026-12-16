// Floating origin. World positions stay in doubles (three.js matrices are
// plain JS arrays); only positions relative to a camera-near origin reach
// float32 on the GPU. The origin moves when the eye goes more than
// `threshold` world units from it (horizontally; in 3D with vertical: true),
// to the eye's point snapped to a `cell` grid, so it moves seldom and by
// whole cells.
// Design, measurements and limits: docs/floating-origin-20261214.md; the
// vertical origin and the shader height uniform: docs/globe-frame-20261214.md.
import { Matrix4, Vector3 } from 'three'

export const ORIGIN_DEFAULTS = Object.freeze({ threshold: 1024, cell: 512, vertical: false })

/**
 * @param {{threshold?:number, cell?:number, vertical?:boolean}} options
 *   threshold: eye-to-origin distance (world units) that starts a recentre.
 *   cell: the origin snaps to multiples of this (cell < threshold * sqrt 2,
 *     or cell < threshold * 2 / sqrt 3 with vertical, keeps the eye inside
 *     the threshold after a recentre: no oscillation).
 *   vertical: also move the origin in y (a globe: street to orbit). Off by
 *     default: worlds here are local tangent frames a few km high at most.
 *     With it on, a mesh shader must not take its origin-relative y for a
 *     height: gpu-mesh.js adds the origin back (draw.origin) and takes heights
 *     from bodyUniform below.
 */
export function floatingOrigin(options = {}) {
  const { threshold, cell, vertical } = { ...ORIGIN_DEFAULTS, ...options }
  const limit = vertical ? (threshold * 2) / Math.sqrt(3) : threshold * Math.SQRT2
  if (!(threshold > 0) || !(cell > 0) || cell >= limit)
    throw new RangeError('floatingOrigin: need 0 < cell < threshold * ' + (vertical ? '2 / sqrt 3' : 'sqrt 2'))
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
  const tx = origin.x,
    ty = origin.y,
    tz = origin.z
  for (let c = 0; c < 16; c += 4) {
    const w = e[c + 3]
    o[c] = e[c] - tx * w
    o[c + 1] = e[c + 1] - ty * w
    o[c + 2] = e[c + 2] - tz * w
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

/**
 * The body uniform of a mesh pass, 8 numbers in world units:
 * [sx, sy, sz, R, ux, uy, uz, 0]: s is the point at height 0 under the eye
 * (relative to `origin`), u the unit up there and R the radius of the sphere
 * that osculates the body there. A shader's height of a position p (relative
 * to the origin) is, with d = p - s:
 *   R > 0:  h = (d.d + 2 R d.u) / (|d + R u| + R)   (= |p - centre| - R, without cancellation)
 *   R = 0:  h = d.u                                  (a flat world: p.y + origin.y)
 * With no globe the result is [0, -origin.y, 0, 0, 0, 1, 0, 0]: the absolute y.
 * Heights are exact under the camera and good to metres across the view;
 * precision is relative to |d| (no large number reaches float32).
 * globe: geo-frame.js globeFrame; eye: world units. docs/globe-frame-20261214.md
 */
export function bodyUniform(globe, eye, origin, out = new Float64Array(8)) {
  if (!globe) {
    out.set([0, -origin.y, 0, 0, 0, 1, 0, 0])
    return out
  }
  const k = globe.scale
  const q = globe.geodetic([eye.x / k, eye.y / k, eye.z / k])
  const { up } = globe.tangentAt(q.lon, q.lat)
  const { radius } = globe.osculating([eye.x / k, eye.y / k, eye.z / k])
  const s = globe.point(q.lon, q.lat, 0)
  out[0] = s[0] * k - origin.x
  out[1] = s[1] * k - origin.y
  out[2] = s[2] * k - origin.z
  out[3] = radius * k
  out[4] = up[0]
  out[5] = up[1]
  out[6] = up[2]
  out[7] = 0
  return out
}

/** The height that a shader computes from bodyUniform (same formula, doubles): p relative to the origin. */
export function bodyHeight(u, p) {
  const d = [p[0] - u[0], p[1] - u[1], p[2] - u[2]]
  const k = d[0] * u[4] + d[1] * u[5] + d[2] * u[6]
  if (!(u[3] > 0)) return k
  const R = u[3]
  const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]
  return (dd + 2 * R * k) / (Math.hypot(d[0] + R * u[4], d[1] + R * u[5], d[2] + R * u[6]) + R)
}
