import { localFrame } from '../../../src/engine/geo-frame.js'
import { sunInFrame } from '../../../src/engine/sun-sky.js'
import { sunEquatorial } from '../../../src/engine/time-systems.js'
import { windowClock } from '../../../src/engine/night-windows.js'
import { waterSettings } from '../../../src/engine/looks.js'

const frame = localFrame()
const radians = Math.PI / 180
const day = Date.UTC(2026, 8, 25)
const sin = (a) => Math.sin(a * radians)
const cos = (a) => Math.cos(a * radians)
// Short lunar series. Leading longitude and latitude terms, mean obliquity.
// Geocentric, no topocentric parallax or atmospheric refraction.
function moonInFrame(ms) {
  const d = ms / 86400000 - 10957.5
  const M = 134.963 + 13.064993 * d,
    D = 297.85 + 12.190749 * d,
    F = 93.272 + 13.22935 * d
  const l =
    218.316 +
    13.176396 * d +
    6.289 * sin(M) +
    1.274 * sin(2 * D - M) +
    0.658 * sin(2 * D) +
    0.214 * sin(2 * M) -
    0.186 * sin(357.53 + 0.9856 * d)
  const b = 5.128 * sin(F) + 0.28 * sin(M + F) + 0.277 * sin(M - F) + 0.173 * sin(2 * D - F)
  const e = 23.439 - 0.00000036 * d
  const x = cos(b) * cos(l),
    y = cos(b) * sin(l) * cos(e) - sin(b) * sin(e),
    z = cos(b) * sin(l) * sin(e) + sin(b) * cos(e)
  const g = sunEquatorial(ms).gast_deg
  const v = frame.dirToLocal([x * cos(g) + y * sin(g), -x * sin(g) + y * cos(g), z])
  return v.map((x) => x / Math.hypot(...v))
}
// Independent model phase, 12 h 25 min per cycle. No observed gauge datum.
export function tideHeight(phase) {
  return 0.25 + 2.65 * Math.sin(phase * 2 * Math.PI)
}
export function lighting(hour) {
  const ms = day + hour * 3600000
  const sun = sunInFrame(frame, ms),
    moon = moonInFrame(ms)
  const blend = (a, b) => Math.max(0, Math.min(1, (sun[1] - a) / (b - a)))
  const daylight = blend(-0.107, 0.075)
  const warmth = blend(-0.13, -0.02) * (1 - blend(0.105, 0.56))
  const windows = windowClock({ sunInstant: ms }).gpu
  const river = waterSettings('river').color
  const key = daylight > 0.35 ? sun : moon
  return { ms, sun, moon, key, daylight, warmth, windows, river }
}
export const times = { dawn: 7.72, day: 11.5, dusk: 17.91, night: 18.94 }
