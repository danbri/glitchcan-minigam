// Time and place: the logic behind the "Time and place" sheet (time-place-panel.js),
// with no DOM, so that Node tests can run it. The sun events of a day at a place,
// the zone of a place, the height slider's scale, the saved shots of each world and
// the share hash (#<world>?view=..&time=..&lon=..). Every change of the world goes
// through the world tools (engine/webmcp-world.js call()); nothing here moves a camera.
// URL forms and the design: docs/controls-20261215.md.
import { solarPosition, wallString, zoneOffsetMs, isoUtc } from './engine/time-systems.js'
import { formatEvents, parseEvents } from './engine/placed-scenes.js'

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

// Moglob's named views (?view=area, cw, under, plan, rotherhithe, greenland, pier, plane) as saved shots.
const MOGLOB_VIEWS = [
  { id: 'area', label: 'Whole area', go: { lon: -0.039966, lat: 51.498052, height_m: 0, range_m: 8200, heading_deg: 341.5, pitch_deg: 35.5 } },
  { id: 'cw', label: 'Canary Wharf', go: { lon: -0.018794, lat: 51.504531, height_m: 0, range_m: 1500, heading_deg: 321.5, pitch_deg: 28.6 } },
  { id: 'under', label: 'Underground', comp: 'under', go: { lon: -0.01893, lat: 51.504713, height_m: -10, range_m: 750, heading_deg: 318.7, pitch_deg: 24.1 } },
  { id: 'plan', label: 'Plan', go: { lon: -0.039966, lat: 51.498052, height_m: 0, range_m: 9500, heading_deg: 0.9, pitch_deg: 88.8 } },
  { id: 'rotherhithe', label: 'Rotherhithe, night (photo)', go: { lon: -0.02981, lat: 51.49669, height_m: -19.2, range_m: 300, heading_deg: 44.8, pitch_deg: 5 }, time: 'night' },
  { id: 'greenland', label: 'Greenland Pier, night (photo)', go: { lon: -0.02899, lat: 51.496698, height_m: -20.8, range_m: 300, heading_deg: 41.2, pitch_deg: 5 }, time: 'night' },
  { id: 'pier', label: 'Canary Wharf Pier, night (photo)', go: { lon: -0.025919, lat: 51.504051, height_m: -20.1, range_m: 300, heading_deg: 85.1, pitch_deg: 5 }, time: 'night' },
  { id: 'plane', label: 'From a plane (photo)', go: { lon: -0.028093, lat: 51.505079, height_m: 520.6, range_m: 1200, heading_deg: 225.3, pitch_deg: 13.6 }, time: 'day' },
]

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
    // Moglob's named views (londat docklands/views.js VIEWS, model frame -> WGS 84; docs/compositor-20261215.md,
    // section 6). Photo views that look up or nearly level are drawn at go_to's lowest pitch, 5 degrees down,
    // from the photo's eye. `comp`: a compositor preset that the view sets (compositor.js PRESETS).
    ...MOGLOB_VIEWS,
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
// #<route>?view=<label>&time=<ISO 8601 or look>&place=<name or id>&lon=&lat=&alt=&range=&heading=&pitch=&point=x,y,z
//   &follow=<character id>&params=<name>:<value>,<name>:<v1>;<v2>;<v3>&vars=<name>:<value>,...&event=<scene>.<event>,...
//   &height=<m>
// vars: story variables (story-vars.js; booleans and numbers) that the link sets before it places the camera, so
// a link can carry a story gate (vars=ready_for_wizards:true) as it carries the time.
// event: events of placed scenes (placed-scenes.js; a whale chapter, a fox matchup) that fire when the scene shows.
// height: the target's height (metres above the frame zero) in a geo world, when the view looks at a point well above
// the ground (a roof): without it the link frames the ground under the point.
// place is the one key for the named thing the view frames (a landmark, character or object; a Drift
// City place id in #titancity): there is no second focus key.
// <route> is the route of the scene (a world id, an alias such as fox, or lucid/<slug>).
// Keys that the worlds already read (view; Drift City's time and place) keep their meaning.
// Design: docs/controls-20261215.md (time and place), docs/multiverse-20261215.md (every scene).
export const SHARE_KEYS = ['view', 'body', 'time', 'place', 'lon', 'lat', 'height', 'alt', 'range', 'heading', 'pitch', 'point', 'follow', 'params', 'vars', 'event', 'fly']
const NUM = { lon: 6, lat: 6, height: 1, alt: 0, range: 1, heading: 1, pitch: 1 }
const fix = (v, d) => String(Number(Number(v).toFixed(d)))
/** A free camera for worlds whose default view follows a character (go_to refuses to move it). */
export const FREE_VIEW = Object.freeze({ moglob: { world: 'moglob', view: 'aerial' }, london: { world: 'london' } })

/** Lucid scene parameters as one value: "radius:1.5,tint:0.1;0.2;0.3" (numbers; arrays with ';'). */
export function formatParams(params) {
  const out = []
  for (const [k, v] of Object.entries(params ?? {})) {
    if (!/^[A-Za-z_][\w.-]*$/.test(k)) continue
    if (Array.isArray(v) && v.every((x) => Number.isFinite(Number(x)))) out.push(k + ':' + v.map((x) => fix(x, 4)).join(';'))
    else if (typeof v === 'number' && Number.isFinite(v)) out.push(k + ':' + fix(v, 4))
    else if (typeof v === 'boolean') out.push(k + ':' + v)
  }
  return out.join(',')
}
/** The inverse of formatParams: { name: number | number[] | boolean }, bad items left out. */
export function parseParams(text) {
  const out = {}
  for (const item of String(text ?? '').split(',')) {
    const i = item.indexOf(':')
    if (i < 1) continue
    const k = item.slice(0, i),
      raw = item.slice(i + 1)
    if (!/^[A-Za-z_][\w.-]*$/.test(k) || raw === '') continue
    if (raw === 'true' || raw === 'false') out[k] = raw === 'true'
    else if (raw.includes(';')) {
      const v = raw.split(';').map(Number)
      if (v.every(Number.isFinite)) out[k] = v
    } else if (Number.isFinite(Number(raw))) out[k] = Number(raw)
  }
  return out
}

/** Story variables as one value: "ready_for_wizards:true,earth:-1" (booleans and numbers; text is left out). */
export function formatVars(vars) {
  const keep = {}
  for (const [k, v] of Object.entries(vars ?? {})) if (/^[A-Za-z_]\w{0,63}$/.test(k) && (typeof v === 'boolean' || typeof v === 'number')) keep[k] = v
  return formatParams(keep)
}
/** The inverse of formatVars: { name: boolean | number }, lists and bad items left out. */
export function parseVars(text) {
  const out = {}
  for (const [k, v] of Object.entries(parseParams(text))) if (!Array.isArray(v) && /^[A-Za-z_]\w{0,63}$/.test(k)) out[k] = v
  return out
}

/**
 * The route hash of a time and place. `s` = { route or world, view, time, place, lon, lat,
 * alt, range, heading, pitch, point, follow, params }; absent or null values are left out.
 * `keep` is an earlier hash whose other options (night, tiles, act, fit ...) stay.
 */
export function shareHash(s, keep = '') {
  const q = new URLSearchParams(keep.split('?')[1] ?? '')
  for (const k of SHARE_KEYS) q.delete(k)
  if (s.view) q.set('view', s.view)
  // The body only when it is not the world's own (Earth -1 in #moglob).
  if (s.body) q.set('body', s.body)
  if (s.place) q.set('place', s.place)
  if (s.follow) q.set('follow', s.follow)
  for (const k of ['lon', 'lat', 'height', 'alt', 'range', 'heading', 'pitch'])
    if (s[k] != null && Number.isFinite(Number(s[k]))) q.set(k, fix(s[k], NUM[k]))
  if (Array.isArray(s.point)) q.set('point', s.point.map((v) => fix(v, 2)).join(','))
  if (s.time) q.set('time', s.time)
  const params = typeof s.params === 'string' ? s.params : formatParams(s.params)
  if (params) q.set('params', params)
  const vars = typeof s.vars === 'string' ? s.vars : formatVars(s.vars)
  if (vars) q.set('vars', vars)
  const events = typeof s.events === 'string' ? s.events : formatEvents(s.events)
  if (events) q.set('event', events)
  // fly: arrive by a flight from the world's default start (docs/flight-20261215.md, section 10)
  if (s.fly) q.set('fly', '1')
  // Readable: ':', '/', ',' and ';' stay as they are; a flag with no value (?night) stays bare.
  const enc = (v) =>
    encodeURIComponent(v).replace(/%3A/gi, ':').replace(/%2F/gi, '/').replace(/%2C/gi, ',').replace(/%3B/gi, ';')
  const query = [...q].map(([k, v]) => (v === '' ? enc(k) : enc(k) + '=' + enc(v))).join('&')
  return '#' + (s.route ?? s.world) + (query ? '?' + query : '')
}

/**
 * Read a route hash: { route, world, view, time, place, follow, params, go, frame }.
 * go is go_to's arguments for the camera (lon and lat, or point, with range_m or alt_m,
 * heading_deg, pitch_deg), or null when the hash has no position; frame is range_m or
 * alt_m, heading_deg and pitch_deg alone (for place and follow), or null.
 */
export function readShare(hash) {
  const h = String(hash ?? '').replace(/^#/, '')
  const [route, search = ''] = h.split('?')
  const q = new URLSearchParams(search)
  const num = (k) => (q.has(k) && q.get(k) !== '' && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : null)
  const out = {
    route: route || null,
    world: route || null,
    view: q.get('view'),
    // Only when the link names a body (body=earth-1 in #moglob).
    ...(q.get('body') ? { body: q.get('body') } : {}),
    time: q.get('time'),
    place: q.get('place'),
    follow: q.get('follow') || null,
    params: q.has('params') ? parseParams(q.get('params')) : null,
    // Only when the link sets story variables.
    ...(q.get('vars') ? { vars: parseVars(q.get('vars')) } : {}),
    // Only when the link asks for events of placed scenes.
    ...(q.get('event') && parseEvents(q.get('event')).length ? { events: parseEvents(q.get('event')) } : {}),
    // Only when the link asks to arrive by a flight (fly, fly=1; fly=0 is a cut).
    ...(q.has('fly') && q.get('fly') !== '0' ? { fly: true } : {}),
    go: null,
    frame: null,
  }
  const frame = {}
  if (num('range') != null) frame.range_m = num('range')
  else if (num('alt') != null) frame.alt_m = num('alt')
  if (num('heading') != null) frame.heading_deg = num('heading')
  if (num('pitch') != null) frame.pitch_deg = num('pitch')
  if (Object.keys(frame).length) out.frame = frame
  const go = {}
  const lon = num('lon'),
    lat = num('lat')
  if (lon != null && lat != null) Object.assign(go, { lon, lat }, num('height') != null ? { height_m: num('height') } : {})
  const point = q.get('point')?.split(',').map(Number)
  if (go.lon == null && point?.length === 3 && point.every(Number.isFinite)) go.point = point
  if (go.lon != null || go.point) out.go = { ...go, ...frame }
  // lon, lat and heading are in the named body (Earth -1: the mirrored Earth); go_to takes it with them.
  if (out.body) out.go = { ...(out.go ?? {}), body: out.body }
  return out
}

/**
 * The same link, arriving by a flight (fly=1) when it has a position or a place to fly to; a link to a scene with
 * no position (a pocket place, an artwork) is left as it is. docs/flight-20261215.md, section 10.
 */
export function flyLink(link) {
  const t = String(link ?? '')
  const i = t.indexOf('#')
  const hash = i >= 0 ? t.slice(i) : '#' + t.replace(/^\/+/, '')
  const s = readShare(hash)
  if (!s.route || !(s.go || s.place)) return t
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  if (q.has('fly')) return t
  return t + (hash.includes('?') ? '&' : '?') + 'fly=1'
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
  if (view?.globe?.body === 'earth-1') s.body = 'earth-1'
  if (view?.target?.lon != null) {
    Object.assign(s, { lon: view.target.lon, lat: view.target.lat })
    // A target well above the ground (a roof, a tower top): keep its height, or the link frames the street under it.
    const above = view.target.above_ground_m
    if (above != null && Math.abs(above) > 15 && view.target.height_m != null) s.height = view.target.height_m
  }
  else if (view?.target?.x != null) s.point = [view.target.x, view.target.y, view.target.z]
  else return s
  // range in get_view is in world units (scene units); geo worlds report metres in camera.range already scaled
  if (c.range != null) s.range = c.range
  if (c.heading_deg != null) s.heading = c.heading_deg
  // go_to takes a look-down angle of 5 to 89 degrees.
  if (c.pitch_deg != null) s.pitch = Math.max(5, Math.min(89, c.pitch_deg))
  return s
}

/**
 * The link state of any scene's view (a get_view result, which has route, follows,
 * follow_set, focus and params): shareFromView, plus the route of the scene, its
 * named view, the framed thing (place), follow and the changed Lucid parameters.
 * A camera that the world itself makes follow a character (Squibb's patrol, the
 * fox) cannot be placed by go_to: the link then keeps the route and drops the pose.
 */
export function shareOf(view, worldId) {
  const s = shareFromView(view, worldId)
  const route = String(view?.route ?? '').replace(/^#/, '').split('?')[0]
  s.route = route && route !== 'multiverse' ? route : worldId
  // The free view of a world applies on the world's own route (not on #patrol, #fox ...).
  const free = s.route === worldId ? FREE_VIEW[worldId] : null
  if (view?.viewpoint && !view?.follows) s.view = view.viewpoint.toLowerCase()
  else if (free?.view && (s.lon != null || s.point)) s.view = free.view
  const pose = ['lon', 'lat', 'point', 'range', 'heading', 'pitch', 'alt']
  const drop = (keys) => keys.forEach((k) => delete s[k])
  if (view?.follows && view.follow_set) {
    // The person chose to follow (go_to follow, or follow= in a link): keep the frame, not the point.
    s.follow = view.follows
    drop(['lon', 'lat', 'point', 'view'])
  } else if (view?.follows && !free) drop(pose)
  else if (view?.focus) {
    s.place = view.focus
    drop(['lon', 'lat', 'point'])
  }
  // In #ana the place (the orchard) is a part of the address, not a thing that the view frames.
  if (route === 'ana') s.place = new URLSearchParams(String(view.route).split('?')[1] ?? '').get('place') ?? undefined
  if (view?.params && Object.keys(view.params).length) s.params = view.params
  if (view?.story_vars && formatVars(view.story_vars)) s.vars = view.story_vars
  if (view?.placed_events?.length) s.events = view.placed_events
  return s
}
