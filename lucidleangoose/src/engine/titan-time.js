// The titan-utc time system: an ISO 8601 instant gives the Sun and Saturn in
// the sky of a place on Titan (IAU_2015:60600). Pure functions, no state.
// Model, sources and measured accuracy: docs/drift-convergence-20261214.md
// ("Time on Titan"). Tests: tests/titan-time.test.js.
//
//   Saturn about the Sun: Keplerian elements with linear rates (Standish,
//     "Approximate positions of the planets", JPL, table 1, valid 1800-2050),
//     ecliptic J2000, rotated to the ICRF equator.
//   Titan about Saturn and Titan's day: the IAU WGCCRE 2015 rotation model of
//     Titan (pole RA 39.4827, Dec 83.4279, W = 186.5855 + 22.5769768 d). Titan
//     is tidally locked: its prime meridian faces Saturn, so one turn of W
//     (15.945 days) is one orbit of Saturn and one solar day (15.95 days, longer
//     by the Saturn year's share). Titan's place on its orbit is the point
//     opposite its prime meridian, 1,221,870 km from Saturn. Titan's orbital
//     eccentricity (0.0288) and inclination (0.35 deg) are not modelled: Saturn
//     stays at 0 N 0 E, where the real Saturn wanders by up to about 3.3 deg of
//     longitude (optical libration, 2e) and 0.3 deg of latitude.
//   The Sun from Titan: minus (Saturn from the Sun + Titan from Saturn), in
//     Titan's body-fixed axes. No light time, no aberration (both under 0.01 deg).
// The settlers' calendar (titan-settler) is a story clock, not an instant: it is
// not here (the owner has not said which "Titan year" the story's 100 years are).

import { BODIES, azElAt } from './crs.js'

const D2R = Math.PI / 180
const R2D = 180 / Math.PI
const J2000_MS = Date.UTC(2000, 0, 1, 12) // 2000-01-01T12:00Z; TT - UTC (69 s) is ignored: 0.018 deg of Titan's turn
const AU_KM = 149597870.7
const OBLIQUITY = 23.43928 * D2R

/** Titan's mean distance from Saturn (km) and its orbit (days). */
export const TITAN_ORBIT = Object.freeze({
  a_km: 1221870,
  sidereal_days: 360 / BODIES.titan.rotation.Wdot,
})
/** Saturn's sidereal year (days, from the element rate) and its pole (IAU 2015). */
export const SATURN_POLE = Object.freeze({
  alpha0: 40.589,
  alpha1: -0.036,
  delta0: 83.537,
  delta1: -0.004,
})
// Standish table 1 (1800-2050): a (AU), e, I, L, long. peri., long. node (deg), and rates per Julian century.
export const SATURN_ELEMENTS = Object.freeze({
  a: [9.53667594, -0.0012506],
  e: [0.05386179, -0.00050991],
  I: [2.48599187, 0.00193609],
  L: [49.95424423, 1222.49362201],
  peri: [92.59887831, -0.41897216],
  node: [113.66242448, -0.28867794],
})
export const SATURN_YEAR_DAYS = (360 / SATURN_ELEMENTS.L[1]) * 36525

const days = (ms) => (ms - J2000_MS) / 86400000
const mod = (a, n) => ((a % n) + n) % n
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

/** Saturn's heliocentric position (km, ICRF equatorial axes) at an instant (ms UTC). */
export function saturnHelio(ms) {
  const T = days(ms) / 36525
  const el = (k) => SATURN_ELEMENTS[k][0] + SATURN_ELEMENTS[k][1] * T
  const a = el('a'),
    e = el('e'),
    I = el('I') * D2R,
    L = el('L'),
    peri = el('peri'),
    node = el('node')
  const w = (peri - node) * D2R
  const M = mod(L - peri + 180, 360) - 180
  let E = (M + e * R2D * Math.sin(M * D2R)) * D2R
  for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M * D2R) / (1 - e * Math.cos(E))
  const xp = a * (Math.cos(E) - e),
    yp = a * Math.sqrt(1 - e * e) * Math.sin(E)
  const O = node * D2R
  const cw = Math.cos(w),
    sw = Math.sin(w),
    cO = Math.cos(O),
    sO = Math.sin(O),
    cI = Math.cos(I),
    sI = Math.sin(I)
  const x = (cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp
  const y = (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp
  const z = sw * sI * xp + cw * sI * yp
  // ecliptic J2000 -> equatorial (ICRF to well under 0.01 deg)
  const ce = Math.cos(OBLIQUITY),
    se = Math.sin(OBLIQUITY)
  return [x * AU_KM, (ce * y - se * z) * AU_KM, (se * y + ce * z) * AU_KM]
}

// IAU body-fixed axes of a body with pole (alpha0, delta0) and prime meridian
// angle W, as ICRF unit vectors: X to 0 N 0 E, Y to 0 N 90 E, Z north.
function bodyAxes(alpha0, delta0, W) {
  const a = alpha0 * D2R,
    d = delta0 * D2R,
    w = W * D2R
  const Z = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]
  const node = [-Math.sin(a), Math.cos(a), 0] // ascending node of the body's equator on the ICRF equator
  const q = [
    Z[1] * node[2] - Z[2] * node[1],
    Z[2] * node[0] - Z[0] * node[2],
    Z[0] * node[1] - Z[1] * node[0],
  ]
  const X = [0, 1, 2].map((i) => Math.cos(w) * node[i] + Math.sin(w) * q[i])
  const Y = [0, 1, 2].map((i) => -Math.sin(w) * node[i] + Math.cos(w) * q[i])
  return { X, Y, Z }
}
/** Titan's body-fixed axes in ICRF at an instant (the IAU 2015 rotation model). */
export function titanAxes(ms) {
  const r = BODIES.titan.rotation
  return bodyAxes(r.alpha0, r.delta0, mod(r.W0 + r.Wdot * days(ms), 360))
}
const toBody = (axes, v) => [dot(v, axes.X), dot(v, axes.Y), dot(v, axes.Z)]
const geo = (v) => ({
  lon: mod(Math.atan2(v[1], v[0]) * R2D + 180, 360) - 180,
  lat: Math.asin(unit(v)[2]) * R2D,
})

/**
 * The Sun and Saturn for Titan at an instant (ms UTC). Directions are unit
 * vectors in Titan's body-fixed axes (IAU_2015:60600: X to 0 N 0 E, Y to
 * 0 N 90 E, Z north). Also: the subsolar point, Titan's orbit phase, and
 * Saturn's season (the Sun's latitude over Saturn's equator, which is also
 * nearly Titan's: the two poles are 0.3 deg apart).
 */
export function titanSky(ms) {
  if (!Number.isFinite(ms)) throw new RangeError('titanSky: not an instant')
  const axes = titanAxes(ms)
  const sat = saturnHelio(ms)
  // Titan's position from Saturn: opposite its prime meridian (which faces Saturn).
  const titanFromSaturn = axes.X.map((c) => -c * TITAN_ORBIT.a_km)
  const toSun = [0, 1, 2].map((i) => -(sat[i] + titanFromSaturn[i]))
  const sun = unit(toBody(axes, toSun))
  const saturn = unit(
    toBody(
      axes,
      axes.X.map((c) => c),
    ),
  ) // = [1, 0, 0]: the sub-Saturn point
  const T = days(ms) / 36525
  const pole = bodyAxes(
    SATURN_POLE.alpha0 + SATURN_POLE.alpha1 * T,
    SATURN_POLE.delta0 + SATURN_POLE.delta1 * T,
    0,
  ).Z
  const sunFromSaturn = unit(sat.map((c) => -c))
  const subsolar = geo(sun)
  // Orbit phase: the angle of Titan around Saturn, from the Sun's side (0 = Titan between Saturn and the Sun,
  // so the sub-Saturn hemisphere has night; 180 = Titan behind Saturn, the sub-Saturn hemisphere has noon).
  const phase = mod(180 - subsolar.lon, 360)
  return {
    sun,
    saturn,
    subsolar_lat_deg: subsolar.lat,
    subsolar_lon_deg: subsolar.lon,
    sun_distance_km: Math.hypot(...toSun),
    saturn_distance_km: TITAN_ORBIT.a_km,
    orbit_phase_deg: phase,
    saturn_season_deg: Math.asin(Math.max(-1, Math.min(1, dot(sunFromSaturn, pole)))) * R2D,
  }
}

/**
 * The sky of a place on Titan (lon east, lat; IAU_2015:60600) at an instant:
 * the Sun and Saturn as azimuth (clockwise from north) and elevation
 * (geometric, degrees), and the local solar time in Titan hours (24 to a
 * Titan solar day of 15.95 Earth days; 12 is noon).
 */
export function titanSkyAt(ms, lon, lat) {
  const s = titanSky(ms)
  const sun = azElAt(s.sun, lon, lat)
  const saturn = azElAt(s.saturn, lon, lat)
  const hour = mod(12 + (lon - s.subsolar_lon_deg) / 15, 24)
  return {
    ...s,
    sun_azimuth_deg: sun.azimuth_deg,
    sun_elevation_deg: sun.elevation_deg,
    saturn_azimuth_deg: saturn.azimuth_deg,
    saturn_elevation_deg: saturn.elevation_deg,
    local_solar_hour: hour,
  }
}

/** Titan's mean solar day (Earth days): the sidereal turn lengthened by Saturn's motion round the Sun. */
export const TITAN_SOLAR_DAY_DAYS = 1 / (1 / TITAN_ORBIT.sidereal_days - 1 / SATURN_YEAR_DAYS)
