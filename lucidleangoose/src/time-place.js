// Time and place: the logic behind the "Time and place" sheet (time-place-panel.js),
// with no DOM, so that Node tests can run it. The sun events of a day at a place,
// the zone of a place, the height slider's scale, the saved shots of each world and
// the share hash (#<world>?view=..&time=..&lon=..). Every change of the world goes
// through the world tools (engine/webmcp-world.js call()); nothing here moves a camera.
// URL forms and the design: docs/controls-20261215.md.
import { solarPosition, wallString, zoneOffsetMs, isoUtc } from './engine/time-systems.js'

const MIN = 60000
const DAY = 864e5

/** Sun elevations of the named events, degrees (geometric). -0.833: the upper limb with mean refraction. */
export const EVENT_ELEVATION = { sunrise: -0.833, sunset: -0.833, dusk: -6 }
/** The order of the time buttons. */
export const EVENTS = ['now', 'sunrise', 'noon', 'sunset', 'dusk', 'midnight']
export const EVENT_LABEL = {
  now: 'Now',
  sunrise: 'Sunrise',
  noon: 'Noon',
  sunset: 'Sunset',
  dusk: 'Dusk',
  midnight: 'Midnight',
}

/**
 * The zone of a place for the clock of the sheet: Europe/London in Great Britain and
 * Northern Ireland (the box of the two), else a nominal zone from the longitude
 * (UTC+10 at Sydney: the mean solar time rounded to the hour, not the civil zone).
 */
export function placeZone(lon, lat) {
  if (Number.isFinite(lon) && Number.isFinite(lat) && lon > -8.7 && lon < 1.8 && lat > 49.8 && lat < 60.9)
    return { zone: 'Europe/London', nominal: false }
  const h = Number.isFinite(lon) ? Math.round(lon / 15) : 0
  return { zone: h === 0 ? 'UTC' : 'UTC' + (h > 0 ? '+' : '-') + Math.abs(h), nominal: true }
}

/** The instant (ms) of 00:00 on the date (YYYY-MM-DD) in zone. */
export function dayStart(date, zone) {
  const [y, m, d] = date.split('-').map(Number)
  const u = Date.UTC(y, m - 1, d)
  // Two passes: the offset at the guessed instant (correct across a change of the clocks).
  let t = u - zoneOffsetMs(u, zone)
  t = u - zoneOffsetMs(t, zone)
  return t
}
/** The date (YYYY-MM-DD) and time (HH:MM) of an instant in zone. */
export function wallParts(ms, zone) {
  const s = wallString(ms, zone)
  return { date: s.slice(0, 10), time: s.slice(11, 16), minutes: +s.slice(11, 13) * 60 + +s.slice(14, 16) }
}

/**
 * The sun events of the day `date` (YYYY-MM-DD in `zone`) at lon, lat: sunrise,
 * noon (highest sun), sunset, dusk (end of civil twilight, -6 degrees) and
 * midnight (lowest sun), each an instant in ms rounded to the minute, or null
 * where the sun does not cross that height that day (polar day or night).
 */
export function sunEvents(date, zone, lon, lat) {
  const t0 = dayStart(date, zone)
  const STEP = 10 * MIN
  const el = (t) => solarPosition(t, lon, lat).elevation_deg
  const n = Math.round(DAY / STEP)
  const samples = []
  for (let i = 0; i <= n; i++) samples.push(el(t0 + i * STEP))
  // Crossing of height h in the direction dir (+1 rising, -1 setting), refined by bisection to a minute.
  function crossing(h, dir) {
    for (let i = 0; i < n; i++) {
      const a = samples[i] - h,
        b = samples[i + 1] - h
      if ((dir > 0 && a < 0 && b >= 0) || (dir < 0 && a >= 0 && b < 0)) {
        let lo = t0 + i * STEP,
          hi = lo + STEP
        while (hi - lo > 20000) {
          const mid = (lo + hi) / 2
          if ((el(mid) - h) * dir < 0) lo = mid
          else hi = mid
        }
        return Math.round((lo + hi) / 2 / MIN) * MIN
      }
    }
    return null
  }
  // Highest and lowest sun: the best sample, then a golden-section search in the samples beside it.
  function extreme(sign) {
    let k = 0
    for (let i = 1; i < n; i++) if (sign * samples[i] > sign * samples[k]) k = i
    let lo = t0 + Math.max(0, k - 1) * STEP,
      hi = t0 + Math.min(n, k + 1) * STEP
    const g = (Math.sqrt(5) - 1) / 2
    while (hi - lo > 20000) {
      const a = hi - g * (hi - lo),
        b = lo + g * (hi - lo)
      if (sign * el(a) > sign * el(b)) hi = b
      else lo = a
    }
    return Math.round((lo + hi) / 2 / MIN) * MIN
  }
  return {
    sunrise: crossing(EVENT_ELEVATION.sunrise, 1),
    noon: extreme(1),
    sunset: crossing(EVENT_ELEVATION.sunset, -1),
    dusk: crossing(EVENT_ELEVATION.dusk, -1),
    midnight: extreme(-1),
  }
}

// ---- the height slider: a log scale from street level to orbit
export const SLIDER_STEPS = 1000
/** Slider position (0 to SLIDER_STEPS) of a height h between min and max (log scale). */
export function heightToSlider(h, min, max) {
  const x = Math.log(Math.min(max, Math.max(min, h)) / min) / Math.log(max / min)
  return Math.round(x * SLIDER_STEPS)
}
/** The height of a slider position, rounded to 2 significant figures. */
export function sliderToHeight(v, min, max) {
  const h = min * (max / min) ** (Math.min(SLIDER_STEPS, Math.max(0, v)) / SLIDER_STEPS)
  const p = 10 ** Math.max(0, Math.floor(Math.log10(h)) - 1)
  return Math.round(h / p) * p
}
/** "2 m", "850 m", "12 km", "20,000 km". */
export function formatHeight(m) {
  if (!Number.isFinite(m)) return ''
  if (m < 1000) return Math.round(m) + ' m'
  const km = m / 1000
  return (km < 10 ? km.toFixed(1).replace(/\.0$/, '') : Math.round(km).toLocaleString('en-GB')) + ' km'
}
/**
 * The pitch for an eye height: as given up to 20 km; above, steeper with the
 * height, to 89 degrees (looking straight down) from 2,000 km, so that the eye
 * stays above the point and the globe stays in view. range_m worlds keep it.
 */
export function pitchForHeight(pitch, h, key = 'alt_m') {
  const p = Math.max(5, Math.min(89, pitch))
  if (key !== 'alt_m' || h <= 2e4) return p
  const k = Math.min(1, Math.log10(h / 2e4) / 2)
  return Math.round(Math.max(p, 30 + 59 * k) * 10) / 10
}
/**
 * The height range of a world for the slider: { min, max, key } where key is
 * the go_to argument (alt_m on the globes, range_m elsewhere), or null.
 */
export function heightRange(worldId, geo) {
  if (worldId === 'titancity') return { min: 2, max: 1e7, key: 'alt_m', body: 'titan' }
  if (geo?.globe) return { min: 2, max: geo.alt_max_m ?? 2e7, key: 'alt_m' }
  if (geo) return { min: 2, max: 30000, key: 'alt_m' }
  return { min: 0.5, max: 2000, key: 'range_m' }
}

// ---- saved shots: a time and a place per world, each a list of tool calls
// `go` is go_to's arguments; `time` is a set_time value, or { event } for a sun
// event of the place on the date shown in the sheet; `place_of` 'view' reads lon
// and lat from get_view (Titan's orbit over the city).
export const SHOTS = Object.freeze({
  moglob: [
    {
      id: 'proposal-midnight',
      label: 'Proposal at midnight, from the river',
      go: { lon: -0.026583, lat: 51.504111, range_m: 900, pitch_deg: 12, heading_deg: 60 },
      time: '2026-12-14T00:00Z',
    },
    {
      id: 'sydney-noon',
      label: 'Sydney at local noon, from 400 km',
      go: { lon: 151.21, lat: -33.87, alt_m: 400000 },
      time: { event: 'noon' },
    },
    {
      id: 'earth',
      label: 'Earth from 20,000 km',
      go: { lon: -0.0195, lat: 51.5049, alt_m: 2e7, pitch_deg: 89, heading_deg: 0 },
    },
    {
      id: 'london-dusk-street',
      label: 'London at dusk, street level',
      go: { lon: -0.0195, lat: 51.5049, height_m: 2, range_m: 160, pitch_deg: 6, heading_deg: 250 },
      time: { event: 'dusk' },
    },
  ],
  london: [
    {
      id: 'proposal-midnight',
      label: 'Riverside at midnight',
      go: { lon: -0.026583, lat: 51.504111, range_m: 900, pitch_deg: 12, heading_deg: 60 },
      time: '2026-12-14T00:00Z',
    },
    {
      id: 'london-dusk-street',
      label: 'Canary Wharf at dusk, street level',
      go: { lon: -0.0195, lat: 51.5049, height_m: 2, range_m: 160, pitch_deg: 6, heading_deg: 250 },
      time: { event: 'dusk' },
    },
  ],
  titancity: [
    { id: 'market', label: 'Night market', go: { place: 'market_1' }, time: 'night' },
    { id: 'roof', label: 'Rooftop', go: { place: 'roof_1' } },
    { id: 'aerial', label: 'Aerial', go: { place: 'aerial' }, time: 'day' },
    { id: 'orbit', label: 'Orbit, 5,000 km', go: { alt_m: 5e6 }, place_of: 'view' },
  ],
})
/** The saved shots of a world ([] for none). */
export const shotsOf = (worldId) => SHOTS[worldId] ?? []

// ---- share: the time and place in the route hash
// #<world>?view=<label>&time=<ISO 8601 or look>&place=<name>&lon=&lat=&alt=&range=&heading=&pitch=&point=x,y,z
// Keys that the worlds already read (view; Drift City's time and place) keep their meaning.
export const SHARE_KEYS = ['view', 'time', 'place', 'lon', 'lat', 'alt', 'range', 'heading', 'pitch', 'point']
const NUM = { lon: 6, lat: 6, alt: 0, range: 1, heading: 1, pitch: 1 }
const fix = (v, d) => String(Number(Number(v).toFixed(d)))

/**
 * The route hash of a time and place. `s` = { world, view, time, place, lon, lat,
 * alt, range, heading, pitch, point }; absent or null values are left out.
 * `keep` is an earlier hash whose other options (night, tiles, act ...) stay.
 */
export function shareHash(s, keep = '') {
  const q = new URLSearchParams(keep.split('?')[1] ?? '')
  for (const k of SHARE_KEYS) q.delete(k)
  if (s.view) q.set('view', s.view)
  if (s.place) q.set('place', s.place)
  for (const k of ['lon', 'lat', 'alt', 'range', 'heading', 'pitch'])
    if (s[k] != null && Number.isFinite(Number(s[k]))) q.set(k, fix(s[k], NUM[k]))
  if (Array.isArray(s.point)) q.set('point', s.point.map((v) => fix(v, 2)).join(','))
  if (s.time) q.set('time', s.time)
  // Readable: ':', '/' and ',' stay as they are; a flag with no value (?night) stays bare.
  const enc = (v) => encodeURIComponent(v).replace(/%3A/gi, ':').replace(/%2F/gi, '/').replace(/%2C/gi, ',')
  const query = [...q].map(([k, v]) => (v === '' ? enc(k) : enc(k) + '=' + enc(v))).join('&')
  return '#' + s.world + (query ? '?' + query : '')
}

/**
 * Read a route hash: { world, view, time, place, go } where go is go_to's
 * arguments for the camera (lon and lat, or point, with range_m or alt_m,
 * heading_deg, pitch_deg), or null when the hash has no position.
 */
export function readShare(hash) {
  const h = String(hash ?? '').replace(/^#/, '')
  const [world, search = ''] = h.split('?')
  const q = new URLSearchParams(search)
  const num = (k) => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null)
  const out = { world: world || null, view: q.get('view'), time: q.get('time'), place: q.get('place'), go: null }
  const go = {}
  const lon = num('lon'),
    lat = num('lat')
  if (lon != null && lat != null) Object.assign(go, { lon, lat })
  const point = q.get('point')?.split(',').map(Number)
  if (!go.lon && point?.length === 3 && point.every(Number.isFinite)) go.point = point
  if (go.lon != null || go.point) {
    if (num('range') != null) go.range_m = num('range')
    else if (num('alt') != null) go.alt_m = num('alt')
    if (num('heading') != null) go.heading_deg = num('heading')
    if (num('pitch') != null) go.pitch_deg = num('pitch')
    out.go = go
  }
  return out
}

/**
 * The share state of a get_view result: lon, lat and range (or Titan's eye and
 * height), heading and pitch, the clock's instant or look.
 */
export function shareFromView(view, worldId) {
  const s = { world: worldId }
  const t = view?.time
  if (t?.instant) s.time = typeof t.instant === 'number' ? isoUtc(t.instant) : t.instant
  else if (t?.look && t.time_system === 'lighting') s.time = t.look
  if (view?.body === 'titan') {
    if (view.eye?.lon != null) Object.assign(s, { lon: view.eye.lon, lat: view.eye.lat, alt: view.eye.height_m })
    return s
  }
  const c = view?.camera ?? {}
  if (view?.target?.lon != null) Object.assign(s, { lon: view.target.lon, lat: view.target.lat })
  else if (view?.target?.x != null) s.point = [view.target.x, view.target.y, view.target.z]
  else return s
  // range in get_view is in world units (scene units); geo worlds report metres in camera.range already scaled
  if (c.range != null) s.range = c.range
  if (c.heading_deg != null) s.heading = c.heading_deg
  if (c.pitch_deg != null) s.pitch = c.pitch_deg
  return s
}
