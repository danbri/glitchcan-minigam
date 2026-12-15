/**
 * Named coordinate reference systems for positions that leave or enter the
 * engine (agent tools, URLs, reports). Inside the engine, geo-referenced
 * worlds draw in a local scene frame (metres east, up, south from the scene
 * origin; see geo-frame.js). That frame is an implementation detail: outside
 * the engine, positions are WGS 84 by default.
 *
 *   EPSG:4326   WGS 84 longitude and latitude, degrees (the default).
 *   EPSG:27700  OSGB36 / British National Grid, easting and northing, metres.
 *   local       The scene frame: [x east, y up, z south] metres from the scene
 *               origin. For worlds with no geo reference, world units.
 *   IAU_2015:60600  Titan (2015) - Sphere / Ocentric: planetocentric latitude,
 *               longitude east-positive from the meridian that faces Saturn,
 *               degrees, on a sphere of 2,575,000 m (Drift City).
 *
 * Each CRS names its body (BODIES): Earth for the EPSG systems, Titan for
 * IAU_2015:60600. A world on one body refuses the CRS of another.
 *
 * WGS 84 <-> OSGB36 uses the published 7-parameter Helmert transformation
 * (Ordnance Survey, "A guide to coordinate systems in Great Britain"), which is
 * good to about 5 m in Great Britain. OSTN15 (cm level) is not included.
 * Heights above ODN are WGS 84 ellipsoid height minus a geoid separation that
 * is constant for the scene (about 1 m error across London).
 */
const D2R = Math.PI / 180
const R2D = 180 / Math.PI

export const DEFAULT_CRS = 'EPSG:4326'
export const CRS = Object.freeze({
  'EPSG:4326': Object.freeze({
    id: 'EPSG:4326',
    name: 'WGS 84',
    axes: ['lon', 'lat'],
    unit: 'degree',
    body: 'earth',
    note: 'Longitude and latitude in degrees. Heights in metres.',
  }),
  'EPSG:27700': Object.freeze({
    id: 'EPSG:27700',
    name: 'OSGB36 / British National Grid',
    axes: ['easting', 'northing'],
    unit: 'metre',
    body: 'earth',
    note: 'Ordnance Survey grid, metres. Through a Helmert transformation, about 5 m accuracy.',
  }),
  'IAU_2015:60600': Object.freeze({
    id: 'IAU_2015:60600',
    name: 'Titan (2015) - Sphere / Ocentric',
    axes: ['lon', 'lat'],
    unit: 'degree',
    body: 'titan',
    note:
      'Titan planetocentric latitude and longitude (east-positive, 0 at the meridian that faces Saturn), degrees, on the ' +
      'IAU 2015 sphere of 2,575 km. Heights in metres above that sphere.',
  }),
  local: Object.freeze({
    id: 'local',
    name: 'Scene frame',
    axes: ['x', 'y', 'z'],
    unit: 'metre (world units where the world has no geo reference)',
    body: null,
    note: 'x east, y up, z south from the scene origin. Internal; not stable between versions.',
  }),
})
const ALIASES = {
  wgs84: 'EPSG:4326',
  wgs_84: 'EPSG:4326',
  'wgs 84': 'EPSG:4326',
  'epsg:4326': 'EPSG:4326',
  4326: 'EPSG:4326',
  bng: 'EPSG:27700',
  osgb: 'EPSG:27700',
  osgb36: 'EPSG:27700',
  'british national grid': 'EPSG:27700',
  'epsg:27700': 'EPSG:27700',
  27700: 'EPSG:27700',
  local: 'local',
  scene: 'local',
  titan: 'IAU_2015:60600',
  'iau_2015:60600': 'IAU_2015:60600',
  'iau2015:60600': 'IAU_2015:60600',
  'iau:60600': 'IAU_2015:60600',
}
/** Canonical id for a CRS name or alias, or null. */
export function crsId(name) {
  if (name == null) return DEFAULT_CRS
  const key = String(name).trim()
  return CRS[key] ? key : (ALIASES[key.toLowerCase()] ?? null)
}
export const CRS_NAMES = Object.freeze([...Object.keys(CRS), ...Object.keys(ALIASES)])

// ---------- bodies
/**
 * The bodies that worlds stand on. A geo-referenced world names its body; its
 * default CRS is the body's `crs`.
 *   earth  WGS 84 ellipsoid (EPSG:7030).
 *   titan  The sphere of IAU_2015:60600 as registered (PROJ 9 database, from
 *          the IAU WGCCRE 2015 report, Archinal et al. 2018): 2,575,000 m.
 *          `measured_mean_radius_m` is the Cassini radar mean radius
 *          (2,574.73 +- 0.09 km, Zebker et al. 2009); it is 270 m smaller.
 *          Positions use the registered sphere, so that a lat, lon and height
 *          here mean the same as in any other IAU_2015:60600 software.
 */
const EARTH = Object.freeze({
  id: 'earth',
  name: 'Earth',
  crs: 'EPSG:4326',
  a: 6378137,
  b: 6356752.314245,
  lon_positive: 'east',
  // The sky pass (gpu-ocean.js): air to black space from 20 to 150 km; a thin blue limb (scale height 1.2 % of R).
  sky: Object.freeze({ space_from_m: 20e3, space_to_m: 150e3, limb_height: 0.012, limb: 'blue' }),
})
export const BODIES = Object.freeze({
  earth: EARTH,
  // Earth -1, the mirrored "glitchiverse" Earth (owner, 2026-12-15): Earth reflected in the plane of the prime
  // meridian, so east and west change places. Its lon, lat at a point are Earth's -lon, lat there: the same data,
  // mirrored when it is shown (mirrorOf), not copied. docs/multiverse-20261215.md, section 0a.
  'earth-1': Object.freeze({ ...EARTH, id: 'earth-1', name: 'Earth -1', mirror_of: 'earth' }),
  titan: Object.freeze({
    id: 'titan',
    name: 'Titan',
    crs: 'IAU_2015:60600',
    a: 2575000,
    b: 2575000,
    radius_m: 2575000,
    measured_mean_radius_m: 2574730,
    lon_positive: 'east',
    prime_meridian: 'the meridian that faces Saturn (Titan keeps one face towards Saturn)',
    // IAU WGCCRE 2015 rotation model: pole RA, Dec (degrees, ICRF) and the
    // prime meridian angle W = W0 + Wdot * days since J2000 TDB.
    rotation: Object.freeze({ alpha0: 39.4827, delta0: 83.4279, W0: 186.5855, Wdot: 22.5769768 }),
    // Titan's haze is thick and high (the main haze to about 200 km, a detached layer near 500 km): the sky pass
    // keeps the hazy sky to 150 km and fades to space by 600 km, and the limb is a broad orange band (8 % of R,
    // about 200 km). docs/titan-world-20261214.md section 9.
    sky: Object.freeze({ space_from_m: 150e3, space_to_m: 600e3, limb_height: 0.08, limb: 'orange' }),
  }),
})
/** For a mirrored body (Earth -1): { of: the body whose data it shows, lon: maps its lon to that body's }; else null. */
export function mirrorOf(body) {
  const b = typeof body === 'string' ? BODIES[body] : body
  return b?.mirror_of ? { of: BODIES[b.mirror_of], lon: (lon) => -lon, heading: (h) => (360 - h) % 360 } : null
}
/** The body of a CRS id (canonical or alias), or null for local and unknown names. */
export function bodyOfCrs(name) {
  const id = crsId(name)
  const b = id && CRS[id].body
  return b ? BODIES[b] : null
}

/**
 * Body-fixed Cartesian position (metres) of lon, lat (degrees) and height h
 * (metres) on a body. Axes as the IAU body-fixed frames: X to 0 N 0 E, Y to
 * 0 N 90 E, Z to the north pole. Latitude is planetographic on an ellipsoid
 * and planetocentric on a sphere (the same thing there).
 */
export function bodyFixed(lon, lat, h = 0, body = BODIES.earth) {
  return toEcef(lon, lat, h, body)
}
/** Inverse of bodyFixed: { lon, lat, h }. */
export function fromBodyFixed(xyz, body = BODIES.earth) {
  if (body.a === body.b) {
    const [x, y, z] = xyz,
      r = Math.hypot(x, y, z)
    return { lon: Math.atan2(y, x) * R2D, lat: Math.asin(r ? z / r : 0) * R2D, h: r - body.a }
  }
  return fromEcef(xyz, body)
}
/** Unit east, north and up vectors (body-fixed axes) at lon, lat on a sphere. */
export function enuAt(lon, lat) {
  const l = lon * D2R,
    p = lat * D2R
  const sl = Math.sin(l),
    cl = Math.cos(l),
    sp = Math.sin(p),
    cp = Math.cos(p)
  return { e: [-sl, cl, 0], n: [-sp * cl, -sp * sl, cp], u: [cp * cl, cp * sl, sp] }
}
/** A body-fixed direction as azimuth (clockwise from north) and elevation, degrees, at lon, lat. */
export function azElAt(v, lon, lat) {
  const { e, n, u } = enuAt(lon, lat)
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const len = Math.hypot(v[0], v[1], v[2]) || 1
  const E = dot(v, e) / len,
    N = dot(v, n) / len,
    U = dot(v, u) / len
  return {
    azimuth_deg: (((Math.atan2(E, N) * R2D) % 360) + 360) % 360,
    elevation_deg: Math.asin(Math.max(-1, Math.min(1, U))) * R2D,
  }
}
/** Great-circle distance (metres) on a sphere of the body's radius (a). */
export function greatCircle(lon1, lat1, lon2, lat2, body = BODIES.earth) {
  const p1 = lat1 * D2R,
    p2 = lat2 * D2R
  const dp = p2 - p1,
    dl = (lon2 - lon1) * D2R
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2
  return 2 * body.a * Math.asin(Math.min(1, Math.sqrt(h)))
}
/** Initial bearing (degrees clockwise from north) from point 1 to point 2 on a sphere. */
export function bearingTo(lon1, lat1, lon2, lat2) {
  const p1 = lat1 * D2R,
    p2 = lat2 * D2R,
    dl = (lon2 - lon1) * D2R
  const y = Math.sin(dl) * Math.cos(p2)
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)
  return (((Math.atan2(y, x) * R2D) % 360) + 360) % 360
}

// ---------- ellipsoids and ECEF
const WGS84 = { a: 6378137, b: 6356752.314245 }
const AIRY = { a: 6377563.396, b: 6356256.909 }
const e2 = ({ a, b }) => (a * a - b * b) / (a * a)

function toEcef(lon, lat, h, el) {
  const E2 = e2(el),
    p = lat * D2R,
    l = lon * D2R
  const s = Math.sin(p),
    N = el.a / Math.sqrt(1 - E2 * s * s)
  return [(N + h) * Math.cos(p) * Math.cos(l), (N + h) * Math.cos(p) * Math.sin(l), (N * (1 - E2) + h) * s]
}
function fromEcef([x, y, z], el) {
  const E2 = e2(el),
    p = Math.hypot(x, y)
  let lat = Math.atan2(z, p * (1 - E2)),
    h = 0
  for (let i = 0; i < 8; i++) {
    const s = Math.sin(lat),
      N = el.a / Math.sqrt(1 - E2 * s * s)
    h = p / Math.cos(lat) - N
    lat = Math.atan2(z, p * (1 - (E2 * N) / (N + h)))
  }
  return { lon: Math.atan2(y, x) * R2D, lat: lat * R2D, h }
}

// OS Helmert WGS 84 -> OSGB36 (seconds of arc, ppm).
const HELMERT = { tx: -446.448, ty: 125.157, tz: -542.06, s: 20.4894, rx: -0.1502, ry: -0.247, rz: -0.8421 }
function helmert([x, y, z], sign) {
  const t = HELMERT,
    k = 1 + (sign * t.s) / 1e6,
    as = D2R / 3600
  const rx = sign * t.rx * as,
    ry = sign * t.ry * as,
    rz = sign * t.rz * as
  return [
    sign * t.tx + k * x - rz * y + ry * z,
    sign * t.ty + rz * x + k * y - rx * z,
    sign * t.tz - ry * x + rx * y + k * z,
  ]
}

// ---------- Transverse Mercator, National Grid parameters
const NG = { F0: 0.9996012717, lat0: 49 * D2R, lon0: -2 * D2R, E0: 400000, N0: -100000 }
function meridional(phi) {
  const { a, b } = AIRY,
    n = (a - b) / (a + b),
    n2 = n * n,
    n3 = n2 * n
  const d = phi - NG.lat0,
    s = phi + NG.lat0
  return (
    b *
    NG.F0 *
    ((1 + n + 1.25 * n2 + 1.25 * n3) * d -
      (3 * n + 3 * n2 + (21 / 8) * n3) * Math.sin(d) * Math.cos(s) +
      ((15 / 8) * n2 + (15 / 8) * n3) * Math.sin(2 * d) * Math.cos(2 * s) -
      (35 / 24) * n3 * Math.sin(3 * d) * Math.cos(3 * s))
  )
}
/** OSGB36 geodetic (degrees) -> National Grid easting, northing (metres). */
export function osgb36ToGrid(lon, lat) {
  const { a } = AIRY,
    E2 = e2(AIRY),
    F0 = NG.F0
  const phi = lat * D2R,
    lam = lon * D2R
  const s = Math.sin(phi),
    c = Math.cos(phi),
    t = Math.tan(phi)
  const nu = (a * F0) / Math.sqrt(1 - E2 * s * s)
  const rho = (a * F0 * (1 - E2)) / Math.pow(1 - E2 * s * s, 1.5)
  const eta2 = nu / rho - 1
  const M = meridional(phi)
  const I = M + NG.N0
  const II = (nu / 2) * s * c
  const III = (nu / 24) * s * c ** 3 * (5 - t * t + 9 * eta2)
  const IIIA = (nu / 720) * s * c ** 5 * (61 - 58 * t * t + t ** 4)
  const IV = nu * c
  const V = (nu / 6) * c ** 3 * (nu / rho - t * t)
  const VI = (nu / 120) * c ** 5 * (5 - 18 * t * t + t ** 4 + 14 * eta2 - 58 * t * t * eta2)
  const L = lam - NG.lon0
  return {
    easting: NG.E0 + IV * L + V * L ** 3 + VI * L ** 5,
    northing: I + II * L ** 2 + III * L ** 4 + IIIA * L ** 6,
  }
}
/** National Grid easting, northing (metres) -> OSGB36 geodetic (degrees). */
export function gridToOsgb36(easting, northing) {
  const { a } = AIRY,
    E2 = e2(AIRY),
    F0 = NG.F0
  let phi = (northing - NG.N0) / (a * F0) + NG.lat0
  for (let i = 0; i < 20; i++) {
    const r = northing - NG.N0 - meridional(phi)
    if (Math.abs(r) < 1e-5) break
    phi += r / (a * F0)
  }
  const s = Math.sin(phi),
    c = Math.cos(phi),
    t = Math.tan(phi)
  const nu = (a * F0) / Math.sqrt(1 - E2 * s * s)
  const rho = (a * F0 * (1 - E2)) / Math.pow(1 - E2 * s * s, 1.5)
  const eta2 = nu / rho - 1
  const VII = t / (2 * rho * nu)
  const VIII = (t / (24 * rho * nu ** 3)) * (5 + 3 * t * t + eta2 - 9 * t * t * eta2)
  const IX = (t / (720 * rho * nu ** 5)) * (61 + 90 * t * t + 45 * t ** 4)
  const X = 1 / (c * nu)
  const XI = (1 / (c * 6 * nu ** 3)) * (nu / rho + 2 * t * t)
  const XII = (1 / (c * 120 * nu ** 5)) * (5 + 28 * t * t + 24 * t ** 4)
  const XIIA = (1 / (c * 5040 * nu ** 7)) * (61 + 662 * t * t + 1320 * t ** 4 + 720 * t ** 6)
  const dE = easting - NG.E0
  return {
    lat: (phi - VII * dE ** 2 + VIII * dE ** 4 - IX * dE ** 6) * R2D,
    lon: (NG.lon0 + X * dE - XI * dE ** 3 + XII * dE ** 5 - XIIA * dE ** 7) * R2D,
  }
}

/** WGS 84 lon, lat (degrees) -> British National Grid { easting, northing } (Helmert, about 5 m). */
export function wgs84ToBng(lon, lat, h = 0) {
  const o = fromEcef(helmert(toEcef(lon, lat, h, WGS84), 1), AIRY)
  return osgb36ToGrid(o.lon, o.lat)
}
/** British National Grid easting, northing -> WGS 84 { lon, lat } (Helmert, about 5 m). */
export function bngToWgs84(easting, northing, h = 0) {
  const o = gridToOsgb36(easting, northing)
  const w = fromEcef(helmert(toEcef(o.lon, o.lat, h, AIRY), -1), WGS84)
  return { lon: w.lon, lat: w.lat }
}
