// The sun, sky and light of a globe world (geo-frame.js globeFrame) for any
// place on the body and any instant. Two modes:
//   instant: set_time gave an ISO 8601 instant. The sun is one direction in
//            the scene frame, from the instant (time-systems.js
//            sunDirectionEcef), so the terminator is right on the whole body.
//            Light follows the sun's elevation at each surface point
//            (gpu-mesh.js), the sky is analytic and follows the sun's
//            elevation under the eye (gpu-ocean.js), and the look (day or
//            night) follows the sun at the looked-at point.
//   look:    no instant (a lighting name, or no set_time). The look's sun is
//            turned by the tangent frame under the eye, so "day" is day at
//            any place; the baked sky cube is turned the same way.
// Design and measurements: docs/sun-sky-20261214.md.
import { sunDirectionEcef } from './time-systems.js'

const D2R = Math.PI / 180
/** Sine of -6 degrees: below it the look is night (time-systems.js lookFromSun). */
export const NIGHT_SIN = Math.sin(-6 * D2R)
/** Ambient light left at night, as a fraction of the day's (Moglob: after dark 0.072 against 1.5). */
export const NIGHT_AMBIENT = 0.048

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Unit sun direction in a local frame (geo-frame.js localFrame) at an instant (ms UTC). */
export function sunInFrame(frame, ms) {
  return norm(frame.dirToLocal(sunDirectionEcef(ms)))
}

/** The smallest rotation that takes +y to the unit vector `up`, applied to v (gpu-ocean.js globeData turns the sky cube the same way). */
export function turnToUp(v, up) {
  const [ux, uy, uz] = up
  if (uy < -0.999999) return [v[0], -v[1], -v[2]] // half a turn about x
  const f = 1 / (1 + uy)
  const vx = uz,
    vz = -ux
  return [
    (1 - f * vz * vz) * v[0] - vz * v[1] + f * vx * vz * v[2],
    vz * v[0] + (1 - f * (vx * vx + vz * vz)) * v[1] - vx * v[2],
    f * vx * vz * v[0] + vx * v[1] + (1 - f * vx * vx) * v[2],
  ]
}

/**
 * Direct and ambient light at a surface point from the sine of the sun's
 * elevation there. The mesh shader (gpu-mesh.js sunLight) has the same
 * formula: direct light fades from 4 degrees to -2 (the sun's disc and the
 * refraction at the horizon), the sky's light from 3 degrees to -12 (nautical
 * twilight), down to NIGHT_AMBIENT.
 */
export function sunLight(s) {
  return {
    key: smooth(-0.035, 0.07, s),
    ambient: NIGHT_AMBIENT + (1 - NIGHT_AMBIENT) * smooth(-0.21, 0.05, s),
  }
}

/**
 * The sky state of one frame: everything the renderers need.
 *   globe    geo-frame.js globeFrame of the world
 *   eye      the eye, world units ({x, y, z})
 *   target   the looked-at point, world units (optional; the eye without it)
 *   instant  ms UTC, or null for the look mode
 *   preset   the look's preset now (day or night)
 *   day, night  the world's day and night presets (sky colours, light, ambient)
 * Returns { mode, sun, up, sunUp, targetSunUp, light, ambient, cube, sky }.
 * `cube` (instant mode) replaces the bake's sun and colours: the cube is baked
 * in the frame's axes, so it is right near the frame origin, where the water
 * and the glass that sample it are. `sky` holds the analytic sky's colours.
 */
export function globeSky({ globe, eye, target = eye, instant = null, preset, day = preset, night = preset }) {
  const k = globe.scale
  const up = globe.tangent([eye.x / k, eye.y / k, eye.z / k]).up
  const tUp = target === eye ? up : globe.tangent([target.x / k, target.y / k, target.z / k]).up
  if (instant == null) {
    const sun = turnToUp(norm(preset.sun), up)
    return { mode: 'look', sun, up, sunUp: dot(sun, up), targetSunUp: dot(sun, tUp), light: null, ambient: null, cube: null, sky: null }
  }
  const sun = sunInFrame(globe.frame, instant)
  // The cube's colours: the look at the frame origin (its y is the origin's up), in 1/16 steps (a new bake only then).
  const w = Math.round(16 * smooth(-0.1, 0.1, sun[1])) / 16
  const mix = (a, b) => a.map((x, i) => b[i] + (x - b[i]) * w)
  const colours = {
    top: mix(day.top, night.top),
    middle: mix(day.middle, night.middle),
    horizon: mix(day.horizon, night.horizon),
  }
  return {
    mode: 'instant',
    sun,
    up,
    sunUp: dot(sun, up),
    targetSunUp: dot(sun, tUp),
    light: day.light ?? 3.1,
    ambient: day.ambient ?? 1.5,
    cube: { sun, ...colours, stars: 0 },
    sky: { day: [day.top, day.middle, day.horizon], night: [night.top, night.middle, night.horizon] },
  }
}

/**
 * The look (day or night) of the instant mode from the sine of the sun's
 * elevation at the looked-at point, with 0.5 degree of hysteresis so that a
 * view on the terminator does not flicker.
 */
export function lookOf(s, was) {
  const h = 0.5 * D2R
  if (was === 'night') return s > NIGHT_SIN + h ? 'day' : 'night'
  return s < NIGHT_SIN - h ? 'night' : 'day'
}
