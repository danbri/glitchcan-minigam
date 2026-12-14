// Geodetic frames for streamed map data and for whole bodies: geodetic <->
// body-fixed Cartesian (ECEF on Earth) for any body of crs.js BODIES (an
// ellipsoid, or a sphere where a = b), local east-north-up (ENU) frames, the
// Docklands model frame that Moglob and the London world share, and the globe
// helpers (globeFrame) that a scene frame needs when the camera leaves the
// street for orbit: the body's centre, the local tangent frame ("up") under
// any point, altitude, horizon distance and the sea surface. Doubles on the
// CPU; only the final local matrices reach float32.
// Port of londat docklands/geo/ellipsoid.js (enuFrame, geodeticToEcef) and the
// modelFrame constants of docklands/geo/regions/docklands.js (2026-10-11 fit).
// Design and frame conventions: docs/convergence-plan-20261214.md,
// docs/globe-frame-20261214.md.
import { BODIES } from './crs.js'

const A = 6378137,
  F = 1 / 298.257223563
const E2 = F * (2 - F)
export const D2R = Math.PI / 180
const R2D = 180 / Math.PI

/**
 * Ellipsoid constants of a body: a (equatorial radius), b (polar), f, e2.
 * Earth keeps the defining WGS 84 flattening (1 / 298.257223563), so its
 * numbers are the same as before this module took other bodies.
 */
const shapes = new WeakMap()
export function shapeOf(body = BODIES.earth) {
  let s = shapes.get(body)
  if (!s) {
    const f = body.id === 'earth' ? F : body.f ?? 1 - body.b / body.a
    s = Object.freeze({ a: body.a, b: body.a * (1 - f), f, e2: f * (2 - f), sphere: f === 0 })
    shapes.set(body, s)
  }
  return s
}

/** geodetic (lon, lat in degrees, h metres above the ellipsoid) -> body-fixed (ECEF) metres. Default body: Earth. */
export function geodeticToEcef(lon, lat, h = 0, body = BODIES.earth) {
  const { a, e2 } = body === BODIES.earth ? { a: A, e2: E2 } : shapeOf(body)
  const l = lon * D2R,
    p = lat * D2R,
    sp = Math.sin(p),
    cp = Math.cos(p)
  const N = a / Math.sqrt(1 - e2 * sp * sp)
  return [(N + h) * cp * Math.cos(l), (N + h) * cp * Math.sin(l), (N * (1 - e2) + h) * sp]
}

/**
 * Body-fixed (ECEF) metres -> [lon, lat (degrees), h (metres above the
 * ellipsoid)]. Exact on a sphere; Bowring plus two refinements on an
 * ellipsoid (sub-millimetre from the surface to beyond geostationary height).
 */
export function ecefToGeodetic([X, Y, Z], body = BODIES.earth) {
  const s = shapeOf(body)
  const p = Math.hypot(X, Y)
  const lon = Math.atan2(Y, X)
  if (s.sphere) {
    const r = Math.hypot(p, Z)
    return [lon * R2D, Math.atan2(Z, p) * R2D, r - s.a]
  }
  const { a, b, e2 } = s,
    ep2 = (a * a - b * b) / (b * b)
  const th = Math.atan2(Z * a, p * b)
  let lat = Math.atan2(Z + ep2 * b * Math.sin(th) ** 3, p - e2 * a * Math.cos(th) ** 3)
  for (let k = 0; k < 2; k++) {
    const N = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2)
    const h = p / Math.cos(lat) - N
    lat = Math.atan2(Z, p * (1 - (e2 * N) / (N + h)))
  }
  const N = a / Math.sqrt(1 - e2 * Math.sin(lat) ** 2)
  const h = Math.abs(lat) < 1.5 ? p / Math.cos(lat) - N : Z / Math.sin(lat) - N * (1 - e2)
  return [lon * R2D, lat * R2D, h]
}

/** Unit east, north and up vectors (body-fixed axes) at geodetic lon, lat (up: the ellipsoid normal). */
export function enuBasis(lon, lat) {
  const l = lon * D2R,
    p = lat * D2R
  const sl = Math.sin(l),
    cl = Math.cos(l),
    sp = Math.sin(p),
    cp = Math.cos(p)
  return { east: [-sl, cl, 0], north: [-sp * cl, -sp * sl, cp], up: [cp * cl, cp * sl, sp] }
}

/**
 * The Docklands model frame (Moglob's "model frame", Lucid Goose's London
 * metres): origin One Canada Square (BNG E 537550 N 180300) at ODN 0,
 * x = a e - b n + tx (grid east), y = u + ty (metres above ODN at the origin),
 * z = -(b e + a n + tn) (grid south). Fit error 0.086 m max within the box.
 */
export const DOCKLANDS = Object.freeze({
  origin: Object.freeze({ lon: -0.019497988, lat: 51.504902222, h: 45.448 }),
  model: Object.freeze({
    a: 0.9994702116731193,
    b: 0.02705486218699722,
    tx: 0.009070344521249834,
    tn: 0.003921958702577293,
    ty: 0,
  }),
  // Buildings with a centroid inside this box (model metres) are left out of
  // the Moglob cells and drawn by the Docklands model (here: the London world).
  box: Object.freeze({ x0: -5150, x1: 2350, z0: -2000, z1: 3600 }),
})

/**
 * A local frame at `origin` on `body` (default Earth) with an optional grid
 * rotation (`model`). Returns point transforms, a column-major 4x4 body-fixed
 * -> local matrix (Matrix4.fromArray) and its inverse (toGeodetic).
 * With no `model` the local frame is x east, y up, z south (three.js y-up ENU).
 */
export function localFrame({ origin, model = { a: 1, b: 0, tx: 0, tn: 0, ty: 0 }, body = BODIES.earth } = DOCKLANDS) {
  const o = geodeticToEcef(origin.lon, origin.lat, origin.h ?? 0, body)
  const { east: E, north: N, up: U } = enuBasis(origin.lon, origin.lat)
  const { a, b, tx, tn, ty } = model
  // Rows of ECEF-direction -> local axes.
  const X = [0, 1, 2].map((i) => a * E[i] - b * N[i])
  const Y = U
  const Z = [0, 1, 2].map((i) => -(b * E[i] + a * N[i]))
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
  const t = [tx - dot(X, o), ty - dot(Y, o), -tn - dot(Z, o)]
  const ecefToLocal = ([x, y, z]) => {
    const p = [x, y, z]
    return [dot(X, p) + t[0], dot(Y, p) + t[1], dot(Z, p) + t[2]]
  }
  // Inverse of the 3 x 3 part. The model frame's X and Z rows carry the
  // grid's scale factor (|X| = |Z| = sqrt(a^2 + b^2)), so not the transpose.
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  const c0 = cross(Y, Z),
    c1 = cross(Z, X),
    c2 = cross(X, Y)
  const det = dot(X, c0)
  const C = [c0, c1, c2].map((c) => c.map((v) => v / det))
  const localToEcef = ([x, y, z]) => {
    const d = [x - t[0], y - t[1], z - t[2]]
    return [0, 1, 2].map((k) => C[0][k] * d[0] + C[1][k] * d[1] + C[2][k] * d[2])
  }
  /** Local direction -> body-fixed direction (not normalised). */
  const dirToEcef = ([x, y, z]) => [0, 1, 2].map((k) => C[0][k] * x + C[1][k] * y + C[2][k] * z)
  /** Body-fixed direction -> local direction (not normalised). */
  const dirToLocal = (p) => [dot(X, p), dot(Y, p), dot(Z, p)]
  return Object.freeze({
    origin,
    body,
    ecefToLocal,
    localToEcef,
    dirToEcef,
    dirToLocal,
    toLocal: (lon, lat, h = origin.h ?? 0) => ecefToLocal(geodeticToEcef(lon, lat, h, body)),
    /** Local point -> [lon, lat, h above the ellipsoid]. */
    toGeodetic: (p) => ecefToGeodetic(localToEcef(p), body),
    /** Column-major ECEF -> local matrix. */
    matrix: () => [X[0], Y[0], Z[0], 0, X[1], Y[1], Z[1], 0, X[2], Y[2], Z[2], 0, ...t, 1],
  })
}

/** A plain ENU frame (x east, y up, z south) at lon, lat, h on any body: the street frame of a place. */
export function enuFrame(lon, lat, h = 0, body = BODIES.earth) {
  return localFrame({ origin: { lon, lat, h }, body })
}

/** Distance (metres) from a point at height h above a sphere of radius R to its horizon. */
export const horizonDistance = (h, R) => Math.sqrt(Math.max(0, h) * (2 * R + Math.max(0, h)))

const norm3 = (p) => {
  const l = Math.hypot(p[0], p[1], p[2]) || 1
  return [p[0] / l, p[1] / l, p[2] / l]
}

/**
 * The globe of a scene frame: everything a renderer and a camera need to fly
 * from the street to orbit and to any point on the frame's body with one
 * frame. Positions stay in the scene frame (an affine map of body-fixed
 * coordinates, in doubles); `scale` is world units per metre (0.1 in the
 * London and Moglob worlds). The floating origin (floating-origin.js, with
 * vertical: true) keeps what reaches float32 near the eye; this object gives
 * the local tangent frame that follows the camera.
 *
 * Heights: `altitude(p)` is metres above the ellipsoid minus the frame
 * origin's own ellipsoid height, so at the frame origin it equals the frame's
 * y (metres above ODN in the Docklands frame).
 */
export function globeFrame(frame, { scale = 1 } = {}) {
  const body = frame.body ?? BODIES.earth
  const shape = shapeOf(body)
  const h0 = frame.origin.h ?? 0
  const centre = frame.ecefToLocal([0, 0, 0])
  const toWorld = (p) => [p[0] * scale, p[1] * scale, p[2] * scale]
  const toMetres = (p) => [p[0] / scale, p[1] / scale, p[2] / scale]
  /** Mean radius of curvature (metres) at a latitude: sqrt(M N). */
  const gaussRadius = (lat) => {
    const s = Math.sin(lat * D2R),
      w = 1 - shape.e2 * s * s
    return (shape.a * Math.sqrt(1 - shape.e2)) / w
  }
  const R0 = gaussRadius(frame.origin.lat)
  const g = {
    body,
    frame,
    scale,
    shape,
    /** The body's centre in the scene frame, metres. */
    centre,
    /** Gaussian radius (metres) at the frame origin: the curvature of the sea surface near it. */
    radius: R0,
    /** Scene-frame metres -> { lon, lat, h (above the ellipsoid) }. */
    geodetic(p) {
      const [lon, lat, h] = frame.toGeodetic(p)
      return { lon, lat, h }
    },
    /** Scene-frame metres of lon, lat and a height above the frame zero (ODN at the origin in Docklands). */
    point: (lon, lat, height = 0) => frame.toLocal(lon, lat, h0 + height),
    /** Metres above the ellipsoid, less the frame origin's ellipsoid height. */
    altitude: (p) => frame.toGeodetic(p)[2] - h0,
    /** Unit east, north and up of the ellipsoid at lon, lat, as scene-frame directions. */
    tangentAt(lon, lat) {
      const { east, north, up } = enuBasis(lon, lat)
      return { east: norm3(frame.dirToLocal(east)), north: norm3(frame.dirToLocal(north)), up: norm3(frame.dirToLocal(up)) }
    },
    /** The local tangent frame under a scene-frame point (metres): { lon, lat, h, east, north, up }. */
    tangent(p) {
      const q = g.geodetic(p)
      return { ...q, ...g.tangentAt(q.lon, q.lat) }
    },
    /** Unit up (ellipsoid normal) under a scene-frame point. */
    upAt: (p) => g.tangent(p).up,
    /** Horizon distance (metres) of a scene-frame point, on the Gaussian sphere under it. */
    horizon(p) {
      const q = g.geodetic(p)
      return horizonDistance(q.h, gaussRadius(q.lat))
    },
    /**
     * The sphere that osculates the ellipsoid under `p` (Gaussian radius), raised
     * to the frame zero: { centre (scene metres), radius }. A shader's height
     * above the body is |x - centre| - radius; under `p` it equals altitude().
     */
    osculating(p) {
      const q = g.geodetic(p)
      const R = gaussRadius(q.lat) + h0
      const { up } = g.tangentAt(q.lon, q.lat)
      const s = frame.toLocal(q.lon, q.lat, h0)
      return { centre: [s[0] - up[0] * R, s[1] - up[1] * R, s[2] - up[2] * R], radius: R }
    },
    /**
     * The frame y of the sea surface (the ellipsoid at the frame zero) under
     * frame x, z near the origin: -(x^2 + z^2) / 2R plus the higher-order term
     * of a sphere. The water pass draws the same formula (gpu-ocean.js).
     */
    seaY: (x, z) => seaSurfaceY(x, z, R0),
    toWorld,
    toMetres,
  }
  return Object.freeze(g)
}

/** Frame y of a sphere of radius R tangent to y = 0 at the origin, under x, z (exact, not the parabola). */
export function seaSurfaceY(x, z, R) {
  const d2 = x * x + z * z
  // R - sqrt(R^2 - d^2), written without cancellation.
  return -d2 / (R + Math.sqrt(Math.max(0, R * R - d2)))
}

/** Column-major 4x4 product a * b in doubles (both plain arrays of 16). */
export function mul4(a, b) {
  const r = new Array(16)
  for (let c = 0; c < 4; c++)
    for (let row = 0; row < 4; row++) {
      let s = 0
      for (let k = 0; k < 4; k++) s += a[k * 4 + row] * b[c * 4 + k]
      r[c * 4 + row] = s
    }
  return r
}

/** Apply a column-major 4x4 to a point. */
export function apply4(m, [x, y, z]) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ]
}

/** glTF is y-up; 3D Tiles is z-up. Rotate +90 degrees about X. */
export const Y_UP_TO_Z_UP = Object.freeze([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1])

/** Level-z cell of the geodetic quadtree (180 / 2^z degrees, x from 180 W, y from 90 S). */
export function cellOf(z, lon, lat) {
  const s = 180 / 2 ** z
  return [z, Math.floor((lon + 180) / s), Math.floor((lat + 90) / s)]
}

export function cellBox(z, x, y) {
  const s = 180 / 2 ** z
  return [-180 + x * s, -90 + y * s, -180 + (x + 1) * s, -90 + (y + 1) * s]
}
