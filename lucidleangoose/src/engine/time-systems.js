// Named time systems for the world tools, as crs.js names coordinate systems.
// A time value names its system; a result says which system it used and
// whether the value maps to a real instant (UTC). Design and table:
// docs/time-and-place-layers-20261214.md. Tests: tests/time-systems.test.js.
//
// The sun: the NOAA solar position algorithm (after Meeus, "Astronomical
// Algorithms", 2nd ed., ch. 25, low accuracy), with the hour angle from the
// apparent sidereal time. About 0.01 degree from 1950 to 2050; tested against
// Meeus example 25.a, the NREL SPA worked example and Astronomy Engine values.

export const TIME_SYSTEMS = Object.freeze({
  iso8601: {
    name: 'ISO 8601 instant (UTC, or a wall-clock time of the place)',
    instant: true,
    implemented: true,
  },
  lighting: { name: 'A look (day, dusk, night, snow)', instant: false, implemented: true },
  geologic: {
    name: 'Geologic time (years before present, named intervals)',
    instant: true,
    implemented: false,
    missing:
      'no world here has data for deep time (land, sea level and climate of that epoch), so it cannot be shown',
  },
  'titan-utc': {
    name: "ISO 8601 instant on Titan (Titan's day and Saturn's year; titan-time.js)",
    instant: true,
    implemented: true,
  },
  'titan-settler': {
    name: "The settlers' calendar of the Drift stories",
    instant: false,
    implemented: false,
    missing:
      "the settlers' story clock is not in the engine yet; it needs the owner's answer on which Titan year the story's 100 years are (drift-city skill, open question)",
  },
  narrative: {
    name: 'A named moment of a story or scene',
    instant: false,
    implemented: false,
    missing: 'no world here has named story moments yet (no story clock)',
  },
})
export const LIGHTING = Object.freeze(['day', 'dusk', 'night', 'snow'])
export const NO_INSTANT = 'a look, not an instant'

const D2R = Math.PI / 180
const R2D = 180 / Math.PI
const mod = (a, n) => ((a % n) + n) % n

/**
 * The sun's apparent equatorial place at an instant (ms since 1970 UTC):
 * declination, right ascension and the apparent sidereal time at Greenwich,
 * all in degrees. One algorithm for every use: solarPosition (a place's sky)
 * and sunDirectionEcef (the sun in body-fixed axes, for a whole globe).
 */
export function sunEquatorial(ms) {
  const jd = ms / 86400000 + 2440587.5
  const d = jd - 2451545
  const T = d / 36525
  const L0 = mod(280.46646 + T * (36000.76983 + T * 0.0003032), 360)
  const M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * D2R
  const C =
    Math.sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * M) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * M) * 0.000289
  const omega = (125.04 - 1934.136 * T) * D2R
  const lambda = (L0 + C - 0.00569 - 0.00478 * Math.sin(omega)) * D2R // apparent longitude
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60
  const eps = (eps0 + 0.00256 * Math.cos(omega)) * D2R
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda))
  const ra = mod(Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) * R2D, 360)
  // Apparent sidereal time at Greenwich: mean sidereal time plus the equation of the equinoxes.
  const gmst = 280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - (T * T * T) / 38710000
  const gast = mod(gmst - 0.00478 * Math.sin(omega) * Math.cos(eps), 360)
  return { declination_deg: dec * R2D, right_ascension_deg: ra, gast_deg: gast }
}

/** Sun position at an instant (ms since 1970 UTC) seen from lon, lat (degrees, WGS 84). */
export function solarPosition(ms, lon, lat) {
  const { declination_deg, right_ascension_deg: ra, gast_deg } = sunEquatorial(ms)
  const dec = declination_deg * D2R
  const H = mod(gast_deg + lon - ra, 360) * D2R
  const phi = lat * D2R
  const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)))
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi))
  return {
    elevation_deg: alt * R2D, // geometric: no refraction
    azimuth_deg: mod(az * R2D + 180, 360), // true, clockwise from north
    declination_deg,
    right_ascension_deg: ra,
  }
}

/**
 * The subsolar point at an instant: where the sun is at the zenith (geocentric
 * direction; geodetic latitude, as solarPosition reads a latitude).
 * { lon, lat } in degrees, lon in [-180, 180).
 */
export function subsolarPoint(ms) {
  const { declination_deg, right_ascension_deg, gast_deg } = sunEquatorial(ms)
  return { lon: mod(right_ascension_deg - gast_deg + 180, 360) - 180, lat: declination_deg }
}

/**
 * Unit vector toward the sun in Earth-fixed axes (ECEF: x to 0 N 0 E, z to the
 * north pole) at an instant. Its dot product with the ellipsoid normal of a
 * place is the sine of solarPosition's elevation there (geometric, geocentric:
 * the parallax of 0.0024 degree is left out).
 */
export function sunDirectionEcef(ms) {
  const { lon, lat } = subsolarPoint(ms)
  const l = lon * D2R,
    p = lat * D2R
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]
}

/**
 * The look of a world from the sun's elevation (geometric, degrees). Night
 * below -6 (the end of civil twilight, as Moglob's night switch); dusk from -6
 * to 6 where the world has dusk; else day.
 */
export function lookFromSun(elevation, looks = ['day', 'night']) {
  if (elevation < -6) return { look: 'night', why: 'the sun is more than 6° below the horizon' }
  if (elevation < 6) {
    if (looks.includes('dusk')) return { look: 'dusk', why: 'the sun is within 6° of the horizon' }
    return {
      look: 'day',
      why: 'the sun is within 6° of the horizon (twilight); this world has day and night only',
    }
  }
  return { look: 'day', why: 'the sun is more than 6° above the horizon' }
}

// ---------- wall clock <-> UTC through Intl (no tables of rules)
const FMT = new Map()
function fmt(tz) {
  let f = FMT.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    FMT.set(tz, f)
  }
  return f
}
/** Offset of zone tz from UTC at instant t (ms; wall clock minus UTC). */
export function zoneOffsetMs(t, tz) {
  const fixed = fixedOffset(tz)
  if (fixed != null) return fixed
  const p = {}
  for (const x of fmt(tz).formatToParts(new Date(t))) p[x.type] = x.value
  const wall = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second)
  return wall - Math.floor(t / 1000) * 1000
}
function fixedOffset(tz) {
  if (/^(UTC|GMT|Z)$/i.test(tz)) return 0
  const m = /^(?:UTC|GMT)([+-])(\d{1,2})(?::?(\d\d))?$/i.exec(tz)
  if (!m) return null
  return (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] ?? 0)) * 60000
}
/** A time zone name (IANA, UTC, UTC+2, UTC-05:30) or null when unknown. */
export function checkZone(tz) {
  if (typeof tz !== 'string' || !tz.trim()) return null
  const z = tz.trim()
  if (fixedOffset(z) != null) return z.toUpperCase()
  try {
    new Intl.DateTimeFormat('en', { timeZone: z })
    return z
  } catch {
    return null
  }
}

const ISO_ABS = /^(-?\d{4,6})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?(Z|[+-]\d\d:?\d\d)$/i
const ISO_WALL = /^(-?\d{4,6})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?)?$/

function fieldsOk(y, mo, d, h = 0, mi = 0, s = 0) {
  if (mo < 1 || mo > 12 || h > 23 || mi > 59 || s > 59) return false
  const days = new Date(Date.UTC(2000, mo, 0)).getUTCDate() // 29 for February
  if (d < 1 || d > days) return false
  if (mo === 2 && d === 29 && !((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0)) return false
  return true
}
function utcOf(y, mo, d, h, mi, s, frac) {
  const t = new Date(0)
  t.setUTCFullYear(y, mo - 1, d)
  t.setUTCHours(h, mi, s, Math.round(Number(frac || 0) * 1000))
  return t.getTime()
}

/**
 * Wall-clock time "YYYY-MM-DD[THH:MM[:SS]]" in zone tz -> ms UTC. A date alone
 * is noon. In a repeated hour (clocks go back) the first instant; in a skipped
 * hour (clocks go forward) the time moves on by the gap (Moglob's rule,
 * londat docklands/geo/clock.js).
 */
export function fromWall(text, tz) {
  const m = ISO_WALL.exec(String(text).trim())
  if (!m) return NaN
  const [y, mo, d, h, mi, s] = [m[1], m[2], m[3], m[4] ?? 12, m[5] ?? 0, m[6] ?? 0].map(Number)
  if (!fieldsOk(y, mo, d, h, mi, s)) return NaN
  const u = utcOf(y, mo, d, h, mi, s, m[7])
  const before = zoneOffsetMs(u - 864e5, tz),
    after = zoneOffsetMs(u + 864e5, tz)
  const ok = [u - before, u - after].filter((t) => t + zoneOffsetMs(t, tz) === u).sort((p, q) => p - q)
  return ok.length ? ok[0] : u - before
}

/** "2026-12-14T15:30:00Z" (seconds; milliseconds only when present). */
export function isoUtc(ms) {
  const s = new Date(ms).toISOString()
  return s.endsWith('.000Z') ? s.slice(0, -5) + 'Z' : s
}
/** The wall clock of zone tz at instant ms, "YYYY-MM-DDTHH:MM:SS". */
export function wallString(ms, tz) {
  return isoUtc(ms + zoneOffsetMs(ms, tz)).slice(0, 19)
}

class TimeRefusal extends Error {}
const no = (m) => {
  throw new TimeRefusal(m)
}

/**
 * Read a time value in a named time system.
 *   time         string: ISO 8601 with Z or an offset, a wall-clock time of the
 *                place without an offset, "now", or a lighting name
 *   time_system  optional; default iso8601 in Earth worlds, lighting for a lighting name
 *   time_zone    zone for a wall-clock time (default: the place's zone)
 *   place        { earth: boolean, time_zone, looks: [...] } of the open world
 *   now          ms for "now" (default Date.now())
 * Returns { time_system, value, instant (ms or null), reason, wall_clock, time_zone }
 * or throws a TimeRefusal whose message names what is missing.
 */
export function readTime({ time, time_system, time_zone }, place = {}, now = Date.now()) {
  const value = typeof time === 'string' ? time.trim() : ''
  if (!value) no('Give a time: ISO 8601, "now", or a lighting name (day, dusk, night, snow).')
  const lower = value.toLowerCase()
  let system =
    time_system ??
    (LIGHTING.includes(lower)
      ? 'lighting'
      : place.titan
        ? 'titan-utc'
        : place.earth === false
          ? null
          : 'iso8601')
  if (system == null)
    no(
      'This world is not on Earth, so an ISO 8601 instant has no sun here; give a lighting name (day, dusk, night, snow).',
    )
  const info = TIME_SYSTEMS[system]
  if (!info)
    no(
      'Unknown time_system ' +
        JSON.stringify(system) +
        '. Known: ' +
        Object.keys(TIME_SYSTEMS).join(', ') +
        '.',
    )
  if (!info.implemented) no('time_system ' + system + ' is known, but ' + info.missing + '.')
  if (system === 'lighting') {
    if (!LIGHTING.includes(lower))
      no('A lighting name is one of ' + LIGHTING.join(', ') + ' (not ' + JSON.stringify(value) + ').')
    return { time_system: 'lighting', value: lower, instant: null, reason: NO_INSTANT }
  }
  // iso8601 and titan-utc: the same ISO 8601 instant; titan-utc places it on Titan (titan-time.js)
  if (LIGHTING.includes(lower))
    no(
      JSON.stringify(value) +
        ' is a look, not an ISO 8601 time. Give time_system "lighting", or an instant such as 2026-12-14T15:30Z.',
    )
  if (system === 'titan-utc' && !place.titan)
    no(
      'titan-utc gives the Sun and Saturn for a place on Titan; this world is not on Titan (Drift City is).',
    )
  if (system === 'iso8601' && place.earth === false)
    no(
      'This world is not on Earth; iso8601 gives a sun position only for a place on Earth.' +
        (place.titan
          ? ' On Titan use time_system titan-utc (the same ISO 8601 instant).'
          : ' Use a lighting name.'),
    )
  // Titan has no time zones: a time without an offset is read as UTC there.
  const zone =
    time_zone != null
      ? checkZone(time_zone)
      : system === 'titan-utc'
        ? 'UTC'
        : (place.time_zone ?? 'UTC')
  if (!zone)
    no(
      'Unknown time_zone ' +
        JSON.stringify(time_zone) +
        ': an IANA name such as Europe/London, UTC, or UTC+2.',
    )
  let instant
  let wall = false
  if (lower === 'now') instant = now
  else {
    const abs = ISO_ABS.exec(value)
    if (abs) {
      const [y, mo, d, h, mi, s] = abs.slice(1, 7).map((v) => Number(v ?? 0))
      if (!fieldsOk(y, mo, d, h, mi, s)) no('Not a valid date and time: ' + JSON.stringify(value) + '.')
      const off = abs[8].toUpperCase()
      const sign = off === 'Z' ? 0 : off[0] === '-' ? -1 : 1
      const digits = off.replace(/[^0-9]/g, '')
      const offMs = sign * (+digits.slice(0, 2) * 60 + +digits.slice(2, 4)) * 60000
      instant = utcOf(y, mo, d, h, mi, s, abs[7]) - offMs
    } else if (ISO_WALL.test(value)) {
      instant = fromWall(value, zone)
      wall = true
    } else instant = NaN
    if (!Number.isFinite(instant))
      no(
        'Not an ISO 8601 time: ' +
          JSON.stringify(value) +
          '. Examples: 2026-12-14T15:30Z, 2026-12-14T15:30+01:00, 2026-12-14T15:30 (the wall clock of the place), now.',
      )
  }
  return {
    time_system: system,
    value,
    instant,
    reason: null,
    wall_clock: wallString(instant, zone),
    time_zone: zone,
    ...(wall ? { read_as: 'the wall-clock time of the place, zone ' + zone } : {}),
  }
}
export { TimeRefusal }

/** Year (UTC) of an instant, or null. */
export const yearOf = (ms) => (Number.isFinite(ms) ? new Date(ms).getUTCFullYear() : null)
