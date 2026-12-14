// Geodetic frames for streamed map data: WGS84 <-> ECEF, local east-north-up
// (ENU) frames and the Docklands model frame that Moglob and the London world
// share. Doubles on the CPU; only the final local matrices reach float32.
// Port of londat docklands/geo/ellipsoid.js (enuFrame, geodeticToEcef) and the
// modelFrame constants of docklands/geo/regions/docklands.js (2026-10-11 fit).
// Design and frame conventions: docs/convergence-plan-20261214.md.

const A = 6378137,
  F = 1 / 298.257223563
const E2 = F * (2 - F)
export const D2R = Math.PI / 180

/** geodetic (lon, lat in degrees, h metres above the ellipsoid) -> ECEF metres */
export function geodeticToEcef(lon, lat, h = 0) {
  const l = lon * D2R,
    p = lat * D2R,
    sp = Math.sin(p),
    cp = Math.cos(p)
  const N = A / Math.sqrt(1 - E2 * sp * sp)
  return [(N + h) * cp * Math.cos(l), (N + h) * cp * Math.sin(l), (N * (1 - E2) + h) * sp]
}

/** Unit east, north and up vectors (ECEF) at lon, lat. */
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
 * A local frame at `origin` with an optional grid rotation (`model`). Returns
 * point transforms and a column-major 4x4 ECEF -> local matrix (Matrix4.fromArray).
 * With no `model` the local frame is x east, y up, z south (three.js y-up ENU).
 */
export function localFrame({ origin, model = { a: 1, b: 0, tx: 0, tn: 0, ty: 0 } } = DOCKLANDS) {
  const o = geodeticToEcef(origin.lon, origin.lat, origin.h ?? 0)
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
  return Object.freeze({
    origin,
    ecefToLocal,
    toLocal: (lon, lat, h = origin.h ?? 0) => ecefToLocal(geodeticToEcef(lon, lat, h)),
    /** Column-major ECEF -> local matrix. */
    matrix: () => [X[0], Y[0], Z[0], 0, X[1], Y[1], Z[1], 0, X[2], Y[2], Z[2], 0, ...t, 1],
  })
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
