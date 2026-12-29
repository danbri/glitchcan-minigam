// World tools for an AI agent in the browser: the views, worlds, time of day
// and characters of Lucid Goose, with Moglob's tool names and argument shapes
// where the meaning is the same (londat docklands/api.js). Registered through
// WebMCP when the browser has document.modelContext or navigator.modelContext,
// and always on window.lucidGoose.tools. Characters go through the existing
// creature packets (agent-control.js); nothing here opens a connection.
// Tool list, examples and limits: docs/webmcp-20261214.md.
import { creditStrip, sourcesOf, visibleCredits } from './sources.js'
import { drawnNight, nightFacts } from './night-windows.js'
import { Frustum, Matrix4, Vector3 } from 'three'
import { DOCKLANDS, localFrame } from './geo-frame.js'
import { registerTools } from '../webmcp.js'
import { CRS, DEFAULT_CRS, crsId, mirrorOf, wgs84ToBng } from './crs.js'
import { titanSkyAt } from './titan-time.js'
import {
  LIGHTING,
  NO_INSTANT,
  TIME_SYSTEMS,
  TimeRefusal,
  isoUtc,
  lookFromSun,
  readTime,
  solarPosition,
  subsolarPoint,
} from './time-systems.js'
import { QUAY as QUAY_M, worldGraph } from './kg-world.js'
import { BROWSER_AGENT, CREATABLE, PERSON, agentCaller, createCameraRegistry, personFollows } from './cameras.js'
import { readShare, shareHash, shareOf } from '../time-place.js'
import { multiversePlaces, MAP_ROUTE } from '../multiverse.js'
import { storyVars, parseStoryValue } from './story-vars.js'
import { flyCamera, flightFrameOf } from './flight-run.js'

export const WORLD_API_VERSION = '0.5.0'

// Geo-referenced worlds. Inside the engine they draw in a scene frame (x east
// on the National Grid, y up, z south, metres from One Canada Square; see
// geo-frame.js) at 0.1 world unit a metre. Tools report positions in a named
// CRS (crs.js): WGS 84 by default, British National Grid or the scene frame on request. radius_m bounds go_to targets.
// time_zone: the zone of a wall-clock time without an offset; looks: what
// set_time can show (time-systems.js lookFromSun).
// Water the scenic gaze of a flight may glance at (flight.js scenic subjects; docs/flight-20261215.md section 10):
// the docks and reaches of the Thames round Canary Wharf, WGS 84 (approximate centres, for a glance).
const WATER_SIGHTS = Object.freeze([
  { name: 'West India Docks', lon: -0.0205, lat: 51.5052, size_m: 300 },
  { name: 'Millwall Dock', lon: -0.0185, lat: 51.4957, size_m: 300 },
  { name: 'the Thames at Limehouse Reach', lon: -0.0300, lat: 51.4990, size_m: 500 },
  { name: 'the Thames at Greenwich Reach', lon: -0.0110, lat: 51.4855, size_m: 500 },
  { name: 'the Thames at Blackwall Reach', lon: 0.0050, lat: 51.5040, size_m: 500 },
  { name: 'Royal Victoria Dock', lon: 0.0215, lat: 51.5075, size_m: 400 },
])

export const GEO_WORLDS = Object.freeze({
  london: { scale: 0.1, radius_m: 10000, time_zone: 'Europe/London', looks: ['day', 'night'] },
  // globe: go_to takes any lon and lat on Earth and an eye up to alt_max_m (docs/globe-frame-20261214.md).
  moglob: { scale: 0.1, radius_m: 40000, time_zone: 'Europe/London', looks: ['day', 'night'], globe: true, alt_max_m: 2e7 },
})
// Eye heights and ranges in a world with no globe (its camera far plane and data end near here).
const FLAT_ALT_MAX_M = 30000,
  FLAT_RANGE_MAX_M = 50000
// Routes that open another world (src/main.js navigate()).
const ALIASES = { patrol: 'moglob', fox: 'london', gull: 'london', crumble: 'london' }
const TITAN_CAMERA =
  'Drift City in world expedition has one camera, the person\'s view; its cameras are not in the camera registry. ' +
  'World titancity (Drift City on the engine) has them (docs/cameras-20261214.md, step 5).'

const MOODS = {
  calm: 'neutral',
  curious: 'curious',
  excited: 'surprised',
  sleepy: 'sleepy',
  grumpy: 'angry',
  playful: 'happy',
}
const EMOTIONS = ['neutral', 'happy', 'curious', 'sad', 'angry', 'surprised', 'thinking', 'sleepy']
const GESTURES = ['nod', 'shake', 'tilt', 'blink', 'ears', 'bounce', 'lookaway', 'wink']
const ACTIONS = ['stop', 'wander']
// Goals the shared characters take (src/engine/characters/system.js, goalFrom).
const CHARACTER_GOALS = ['home', 'work', 'eat', 'browse', 'sit', 'wander', 'wait', 'talk:<id>', 'follow:<id>', 'place:<place id>', 'eat:<stall id>', 'sit:<bench id>', 'hail', 'hail:<place id>']
// Goals of the self-driving vehicles (engine/traffic/, world.traffic): also lon and lat, east_m and north_m, action stop
const VEHICLE_GOALS = ['place:<street:name or door id>', 'rank', 'wander']
const TIMES = LIGHTING

const P = (type, description, extra = {}) => ({ type, description, ...extra })
const obj = (properties, required = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
})
const axes = (description) => ({
  type: 'array',
  minItems: 2,
  maxItems: 2,
  items: { type: 'number', minimum: -1, maximum: 1 },
  description,
})

class Refusal extends Error {}
const refuse = (message) => {
  throw new Refusal(message)
}

/** Check input against the small JSON Schema subset these tools use. */
export function checkArgs(schema, value, where = 'arguments') {
  const t = schema.type
  if (t === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return where + ' must be an object'
    for (const key of schema.required ?? []) if (!Object.hasOwn(value, key)) return 'missing ' + key
    for (const [key, v] of Object.entries(value)) {
      const sub = schema.properties?.[key]
      if (!sub) {
        if (schema.additionalProperties === false)
          return (
            'unknown argument ' + key + ' (allowed: ' + Object.keys(schema.properties).join(', ') + ')'
          )
        continue
      }
      const e = checkArgs(sub, v, key)
      if (e) return e
    }
    return null
  }
  if (t === 'array') {
    if (!Array.isArray(value)) return where + ' must be an array'
    if (schema.minItems != null && value.length < schema.minItems)
      return where + ' needs at least ' + schema.minItems + ' items'
    if (schema.maxItems != null && value.length > schema.maxItems)
      return where + ' takes at most ' + schema.maxItems + ' items'
    for (const item of value) {
      const e = checkArgs(schema.items, item, where)
      if (e) return e
    }
    return null
  }
  if (t === 'number' || t === 'integer') {
    if (typeof value !== 'number' || !Number.isFinite(value)) return where + ' must be a finite number'
    if (t === 'integer' && !Number.isInteger(value)) return where + ' must be an integer'
    if (schema.minimum != null && value < schema.minimum)
      return where + ' must be at least ' + schema.minimum
    if (schema.maximum != null && value > schema.maximum)
      return where + ' must be at most ' + schema.maximum
    return null
  }
  if (t === 'string') {
    if (typeof value !== 'string') return where + ' must be a string'
    if (schema.minLength != null && value.trim().length < schema.minLength)
      return where + ' is too short'
    if (schema.maxLength != null && value.length > schema.maxLength)
      return where + ' takes at most ' + schema.maxLength + ' characters'
    if (schema.enum && !schema.enum.includes(value))
      return where + ' must be one of ' + schema.enum.join(', ')
    return null
  }
  if (t === 'boolean') return typeof value === 'boolean' ? null : where + ' must be true or false'
  return null
}

// ---------- geodesy: scene frame (metres) <-> WGS 84 (inverse of geo-frame.js localFrame)
const A = 6378137,
  F = 1 / 298.257223563,
  E2 = F * (2 - F)
const R2D = 180 / Math.PI
function ecefToGeodetic([x, y, z]) {
  const lon = Math.atan2(y, x),
    p = Math.hypot(x, y)
  let lat = Math.atan2(z, p * (1 - E2)),
    h = 0
  for (let i = 0; i < 6; i++) {
    const s = Math.sin(lat),
      N = A / Math.sqrt(1 - E2 * s * s)
    h = p / Math.cos(lat) - N
    lat = Math.atan2(z, p * (1 - (E2 * N) / (N + h)))
  }
  return { lon: lon * R2D, lat: lat * R2D, h }
}
let docklands = null
export function docklandsFrame() {
  if (docklands) return docklands
  const frame = localFrame(DOCKLANDS)
  const m = frame.matrix()
  const R = [
    [m[0], m[4], m[8]],
    [m[1], m[5], m[9]],
    [m[2], m[6], m[10]],
  ]
  const t = [m[12], m[13], m[14]]
  const { a, b } = DOCKLANDS.model
  const k2 = a * a + b * b,
    k = Math.sqrt(k2)
  docklands = {
    toLocal: (lon, lat, h) => frame.toLocal(lon, lat, h),
    /** scene-frame metres [x, y, z] -> { lon, lat, h (ellipsoid) } */
    toGeodetic([x, y, z]) {
      // Rows X and Z carry the grid scale k (|X| = |Z| = k, k^2 = a^2 + b^2),
      // Y is a unit vector, and all three are orthogonal.
      const d = [(x - t[0]) / k2, y - t[1], (z - t[2]) / k2]
      const e = [0, 1, 2].map((i) => R[0][i] * d[0] + R[1][i] * d[1] + R[2][i] * d[2])
      return ecefToGeodetic(e)
    },
    /** Unit horizontal model direction [x, z] for a true heading in degrees. */
    direction(headingDeg) {
      const h = headingDeg / R2D,
        e = Math.sin(h),
        n = Math.cos(h)
      return [(a * e - b * n) / k, -(b * e + a * n) / k]
    },
    /** True heading in degrees of a horizontal model direction [dx, dz]. */
    heading(dx, dz) {
      // Invert x = a e - b n, -z = b e + a n (up to the scale k, which atan2 drops).
      const e = a * dx - b * dz,
        n = -b * dx - a * dz
      return (Math.atan2(e, n) * R2D + 360) % 360
    },
  }
  return docklands
}

// The scene frame is fitted to the National Grid at One Canada Square
// (geo-frame.js: E 537550, N 180300, 0.086 m within the Docklands box).
const GRID_ORIGIN = { easting: 537550, northing: 180300 }

const round = (v, d = 1) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d + 0 : null)
const COMPASS = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
]
const compass = (deg) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8]
function relative(bearing) {
  const d = ((bearing + 540) % 360) - 180
  const a = Math.abs(d)
  if (a < 20) return 'ahead'
  if (a > 150) return 'behind'
  const side = d > 0 ? 'right' : 'left'
  return a < 65 ? 'ahead ' + side : a < 115 ? side : 'behind ' + side
}

function result(data) {
  return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data }
}
function failure(message) {
  return {
    content: [{ type: 'text', text: 'Error: ' + message }],
    structuredContent: { error: message },
    isError: true,
  }
}

/**
 * Build the world tools over a host:
 *   player      the Player (camera, controls, world, view, trackingCamera)
 *   worlds      [{ id, name, place }] from src/worlds/index.js
 *   current()   { id } of the open world ('lucid' for a gallery model), or null
 *   navigate(route) set the route hash; ready() is true once a world has loaded
 *   name(id)    a character's display name
 *   onChange()  refresh page controls after a change
 *   frame(cb)   schedule an animation frame (default requestAnimationFrame)
 *   reducedMotion() true when the person prefers reduced motion
 *   kgBase      base URL of the knowledge graph files (default: the app's base URL)
 *   fetchJSON(url) optional loader of the graph files (tests)
 *   cameras     the camera registry (cameras.js); made here when absent
 */
export function worldTools(host) {
  const now = host.now ?? (() => performance.now())
  const frame = host.frame ?? ((cb) => globalThis.requestAnimationFrame(cb))
  const sleep = host.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)))
  const reducedMotion =
    host.reducedMotion ?? (() => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const name = host.name ?? ((id) => id)
  const seqs = new Map()

  const player = () => host.player
  const world = () => host.player?.world ?? null
  function worldInfo() {
    const cur = host.current?.() ?? null
    const id = cur?.id ?? null
    const meta = host.worlds.find((w) => w.id === id)
    return { id, name: meta?.name ?? cur?.name ?? null, place: meta?.place ?? null }
  }
  const geo = () => GEO_WORLDS[worldInfo().id] ?? null
  const titan = () => world()?.expedition?.api ?? world()?.titanCity?.api ?? null
  // Drift City in its own renderer (#expedition): one camera, the person's. On the engine (#titancity) the
  // camera registry applies: the call's camera goes to the city's tools.
  const expedition = () => world()?.expedition?.api ?? null
  const tcall = (name, args = {}) => titan().call(name, args, { camera: camOf() })
  const titanCamera = () => (expedition() ? { camera_id: 'person', camera_note: TITAN_CAMERA } : { camera_id: camOf().id })
  // Cameras (cameras.js): the person's view is one of several. `cam` is the
  // camera of the call in progress (set by call(), as outCrs by withCrs).
  const cams =
    host.cameras ??
    createCameraRegistry({ player: () => host.player, unitsPerMetre: () => geo()?.scale ?? 1, onChange: () => host.onCameras?.() })
  cams.locate = (id) => {
    const q = String(id).toLowerCase()
    const person = world()?.characterSystem?.head?.(id)
    if (person) return person
    // a car or cab of the traffic (engine/traffic/): follow= and go_to follow track it too
    const car = world()?.traffic?.locate?.(q)
    if (car) return car
    return characters().find((c) => c.id.toLowerCase() === q || c.name.toLowerCase() === q)?.at ?? null
  }
  const motion = cams.personMotion
  let cam = null
  const camOf = () => cam ?? cams.person()
  // The globe of a globe world (geo-frame.js globeFrame), or null.
  const globeOf = () => (geo()?.globe ? (world()?.globe ?? null) : null)
  // East, north and up (scene-frame unit vectors) under a world-unit point of a globe world.
  const tangentUnder = (G, at) => G.tangent(at.map((v) => v / G.scale))
  // The knowledge graph of a geo-referenced world (kg-world.js), made on first
  // use and kept with the world object; its files load on the first call that needs them.
  const graphs = new WeakMap()
  function graphOf() {
    const w = world()
    if (!w || !geo()) return null
    let G = graphs.get(w)
    if (!G) {
      G = worldGraph(w, {
        worldId: worldInfo().id,
        toLocal: (lon, lat) => docklandsFrame().toLocal(lon, lat, DOCKLANDS.origin.h),
        base: host.kgBase ?? import.meta.env?.BASE_URL ?? '/',
        fetchJSON: host.fetchJSON,
      })
      graphs.set(w, G)
    }
    return G
  }

  // Camera eye and target in the scene frame: metres for a
  // geo-referenced world, world units otherwise.
  // The eye and target of the call's camera (the person's, or the caller's own; cameras.js).
  function pose() {
    const c = camOf()
    const g = geo()
    const s = g ? 1 / g.scale : 1
    const eye = c.object.position.toArray().map((v) => v * s)
    const target = c.target.toArray().map((v) => v * s)
    return { eye, target, scale: s }
  }
  // The character the call's camera follows, or null.
  function following() {
    const c = camOf()
    if (c.id === 'person') return personFollows(player()) ?? chosenFollow() ?? world()?.sparring?.following?.() ?? null
    return c.follows?.id ?? null
  }
  // ---- the person's view following a character they chose (go_to follow, follow= in a link).
  // The eye and target move with the character; the person still orbits and zooms around it.
  let chosen = null
  function chosenFollow() {
    return chosen && chosen.world === world() && !personFollows(player()) ? chosen.id : null
  }
  function stopFollow() {
    // a placed scene's own views (the fox encounter, cameras.js followRig) let go too
    if (chosen?.scene) world()?.sparring?.view?.('free')
    chosen = null
  }
  function startFollow(id) {
    // a character of a placed scene with views of its own (the fox encounter): its rig follows it
    const own = characters().find((c) => c.id.toLowerCase() === String(id).toLowerCase() || c.name.toLowerCase() === String(id).toLowerCase())?.id ?? id
    if (world()?.sparring?.followCharacter?.(own)) {
      chosen = { id: own, world: world(), scene: true }
      return own
    }
    const at = cams.locate(id)
    if (!at) refuse('Unknown character ' + JSON.stringify(id) + ' to follow (list_characters), or it has no position now.')
    const me = { id: characters().find((c) => c.id === String(id).toLowerCase() || c.name.toLowerCase() === String(id).toLowerCase())?.id ?? id, world: world(), last: null }
    chosen = me
    const step = () => {
      if (chosen !== me || world() !== me.world) return
      const p = player()
      const now = cams.locate(me.id)
      if (now && p?.camera && p.controls && motion.status !== 'moving') {
        // the character's own move, plus an eased pull of the view's centre onto it (a hailed cab turning a corner,
        // or a follow that starts with the character off centre, comes back to the middle in about half a second)
        const t = p.controls.target
        const pull = 0.12
        const at = [t.x, t.y, t.z]
        const d = [0, 1, 2].map((i) => {
          const move = me.last ? now[i] - me.last[i] : 0
          return move + pull * (now[i] - at[i] - move)
        })
        if (d.some((v) => Math.abs(v) > 1e-6)) {
          p.camera.position.x += d[0]
          p.camera.position.y += d[1]
          p.camera.position.z += d[2]
          p.controls.target.x += d[0]
          p.controls.target.y += d[1]
          p.controls.target.z += d[2]
          p.controls.update?.()
          p.stillFrame = null
        }
        me.last = now.slice()
      } else if (motion.status === 'moving') me.last = null
      frame(step)
    }
    frame(step)
    return me.id
  }
  // ---- focus: the thing a go_to place framed, while the view still looks at it
  let focused = null
  function focusNow(target) {
    if (!focused || focused.world !== world() || camOf().id !== 'person') return null
    const d = Math.hypot(...focused.target.map((v, i) => v - target[i]))
    return d <= Math.max(0.05, 1e-4 * Math.hypot(...target)) ? focused.id : null
  }
  // ---- Lucid scene parameters (the open artwork's state), the ones changed from the scene's values
  function lucidOf() {
    const mesh = world()?.objects?.get?.('sdf')
    return mesh?.lucidState && mesh.lucidDocument ? mesh : null
  }
  function changedParams() {
    const mesh = lucidOf()
    if (!mesh) return null
    const out = {}
    for (const [k, def] of Object.entries(mesh.lucidDocument.params ?? {})) {
      if (def?.value === undefined) continue
      const v = mesh.lucidState.params?.[k]
      if (v === undefined || JSON.stringify(v) === JSON.stringify(def.value)) continue
      if (typeof v === 'number' || typeof v === 'boolean' || (Array.isArray(v) && v.every((x) => typeof x === 'number')))
        out[k] = v
    }
    return out
  }
  function setParams(params) {
    const mesh = lucidOf()
    if (!mesh) refuse('params are for a Lucid scene (#lucid/<scene>); this world has none.')
    const bad = []
    for (const [k, v] of Object.entries(params)) {
      try {
        mesh.lucidState.set(k, v)
      } catch (e) {
        bad.push(k + ': ' + String(e?.message || e))
      }
    }
    player().stillFrame = null
    return bad
  }
  // The look the world shows now (day or night), or null.
  function timeOfDay() {
    const w = world()
    if (!w) return null
    if (w.setNight) return w.preset?.night ? 'night' : 'day'
    return null
  }
  // The world clock as get_view and set_time report it: the time system, the
  // value as given, the instant (UTC) or null with the reason, the sun and the look.
  function timeReport() {
    const w = world()
    const look = timeOfDay()
    if (!w || !look) return null
    const c = w.clock
    if (!c) return { time_system: 'lighting', value: look, instant: null, reason: NO_INSTANT, look }
    // A globe world at an instant: the sun of the place looked at now, and the
    // subsolar point (the sun lights the whole globe; docs/sun-sky-20261214.md).
    if (w.globe && w.sunInstant != null && c.instant) {
      const place = viewPlace()
      const sun = solarPosition(w.sunInstant, place.lon, place.lat)
      const sub = subsolarPoint(w.sunInstant)
      return {
        ...c,
        place: { crs: 'EPSG:4326', ...place, of: 'the looked-at point of the view' },
        sun_elevation_deg: round(sun.elevation_deg, 2),
        sun_azimuth_deg: round(sun.azimuth_deg, 2),
        subsolar: { crs: 'EPSG:4326', lon: round(sub.lon, 3), lat: round(sub.lat, 3) },
        look,
        look_reason:
          lookFromSun(sun.elevation_deg, geo()?.looks ?? ['day', 'night']).why +
          ' at the looked-at point; the look follows it as the view moves',
        light: 'the sun lights the whole globe from the instant: each point by the sun\'s elevation there, the sky by the sun under the eye',
      }
    }
    const out = { ...c, look }
    if (c.look !== look) out.note = 'The look was changed by hand after set_time (the Night button).'
    return out
  }
  // Output CRS for the call in progress (set by withCrs).
  let outCrs = DEFAULT_CRS
  function withCrs(args, fn) {
    const id = crsId(args?.crs)
    if (!id)
      refuse('Unknown crs ' + JSON.stringify(args.crs) + '. Use one of: ' + Object.keys(CRS).join(', ') + '.')
    const given = args?.crs != null && id !== 'local'
    if (given && titan() && CRS[id].body !== 'titan' && args.world == null)
      refuse('Drift City is on Titan; ' + id + ' is a coordinate system of Earth. Use IAU_2015:60600 (the default here) or local.')
    if (given && !titan() && CRS[id].body === 'titan' && args.world == null)
      refuse(id + ' is a coordinate system of Titan (Drift City, world expedition); this world is not on Titan.')
    if (given && !geo() && !titan() && args.world == null)
      refuse('This world is not geo-referenced; only crs "local" (world units) applies here.')
    const before = outCrs
    // Each world speaks the CRS of its body: WGS 84 on Earth, IAU_2015:60600 on Titan.
    const set = () =>
      (outCrs = titan()
        ? args?.crs == null || CRS[id].body !== 'titan'
          ? id === 'local' ? 'local' : 'IAU_2015:60600'
          : id
        : geo() && CRS[id].body !== 'titan'
          ? id
          : 'local')
    set()
    let result
    try {
      result = fn(set)
    } catch (e) {
      outCrs = before
      throw e
    }
    if (result && typeof result.then === 'function')
      return result.finally(() => {
        outCrs = before
      })
    outCrs = before
    return result
  }
  // A scene-frame position (metres) in the output CRS.
  function geoPoint(xyz) {
    if (outCrs === 'local') return { x: round(xyz[0], 2), y: round(xyz[1], 2), z: round(xyz[2], 2) }
    const g = docklandsFrame().toGeodetic(xyz)
    const height_m = round(g.h - DOCKLANDS.origin.h)
    if (outCrs === 'EPSG:27700')
      return {
        easting: round(GRID_ORIGIN.easting + xyz[0], 2),
        northing: round(GRID_ORIGIN.northing - xyz[2], 2),
        height_m,
      }
    return { lon: round(g.lon, 6), lat: round(g.lat, 6), height_m, ellipsoid_h_m: round(g.h) }
  }
  // get_view in Drift City: the camera in IAU_2015:60600 (or Drift's local metres), its view, the clock and
  // Drift's own get_view (titan_get_view) under `titan`.
  function titanPos(at, local) {
    if (outCrs === 'local')
      return local ? { x: round(local.x, 2), y: round(local.y, 2), z: round(local.z, 2), anchor: local.anchor } : null
    return { lon: round(at.lon, 6), lat: round(at.lat, 6), height_m: round(at.alt, 1) }
  }
  function titanView(base) {
    const t = tcall('get_view')
    const at = t?.at
    const out = { ...base, crs: outCrs, crs_name: CRS[outCrs].name, body: 'titan', units: 'metres' }
    if (at) {
      out.eye = titanPos(at, t.local)
      if (at.view)
        out.camera = { heading_deg: round(at.view.az), pitch_deg: round(-at.view.el) }
      if (outCrs !== 'local') out.height = 'height_m is metres above the IAU 2015 sphere of Titan (2,575 km)'
    }
    out.time = t?.clock
      ? { time_system: 'titan-utc', ...t.clock, look: t.time }
      : t?.time
        ? { time_system: 'lighting', value: t.time, instant: null, reason: NO_INSTANT, look: t.time }
        : null
    out.motion = motion.status
    out.titan = t
    return out
  }
  const crsInfo = () => ({
    crs: outCrs,
    crs_name: CRS[outCrs].name,
    ...(outCrs === 'local' ? {} : { height: 'height_m is metres above ODN (approximate, about 1 m)' }),
  })

  // The route of the page now (#<route>?<options>), or null.
  const routeNow = () => host.route?.() ?? globalThis.location?.hash ?? null
  // The page address a link starts from: the page's own, less ?offscreen (a capture option).
  function pageBase() {
    const loc = host.page?.() ?? globalThis.location
    if (!loc?.origin) return null
    const search = new URLSearchParams(loc.search ?? '')
    search.delete('offscreen')
    const qs = search.toString()
    return loc.origin + loc.pathname + (qs ? '?' + qs.replace(/=(&|$)/g, '$1') : '')
  }
  // The deep link of the view (docs/multiverse-20261215.md): always in the CRS of the world's body.
  function shareOfView(seen) {
    const before = outCrs
    const crs = titan() ? 'IAU_2015:60600' : geo() ? 'EPSG:4326' : 'local'
    outCrs = crs
    try {
      const v = seen && before === crs ? seen : viewCore()
      // Story variables ride along (vars=), so a gated place opens for whoever follows the link.
      const s = shareOf({ ...v, story_vars: storyVars.all() }, worldInfo().id ?? 'lucid')
      const hash = shareHash(s, v.route ?? '')
      const base = pageBase()
      return { share_hash: hash, share_url: base ? base + hash : hash }
    } finally {
      outCrs = before
    }
  }
  function getView() {
    const v = viewCore()
    if (!world()) return v
    try {
      return { ...v, ...(storyVars.map.size ? { story_vars: storyVars.all() } : {}), ...shareOfView(v) }
    } catch {
      return v
    }
  }
  function viewCore() {
    const w = world()
    const info = worldInfo()
    const base = {
      app: 'lucid-goose',
      api_version: WORLD_API_VERSION,
      world: info,
      route: routeNow(),
      loaded: !!w && host.ready?.() !== false,
      ...rendererField(),
    }
    if (!w) return base
    if (titan()) return { ...titanView(base), ...titanCamera() }
    const p = player()
    const c = camOf()
    const { eye, target } = pose()
    const g = geo()
    const d = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]
    const range = Math.hypot(...d)
    const flat = Math.hypot(d[0], d[2])
    let heading = g
      ? docklandsFrame().heading(d[0], d[2])
      : (Math.atan2(d[0], -d[2]) * R2D + 360) % 360
    let pitch = Math.atan2(-d[1], flat) * R2D
    const G = globeOf()
    let altitude = null
    if (G) {
      // On a globe: heading and pitch in the tangent frame under the target (any point on the body).
      const t = tangentUnder(G, target)
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
      const L = range || 1
      heading = (Math.atan2(dot(d, t.east), dot(d, t.north)) * R2D + 360) % 360
      pitch = Math.asin(Math.max(-1, Math.min(1, -dot(d, t.up) / L))) * R2D
      altitude = G.altitude(eye)
    }
    const view = {
      ...base,
      ...crsInfo(),
      units: g ? 'metres' : 'world units',
      viewpoint: c.id === 'person' ? (p.view?.label ?? null) : null,
      viewpoints: (p.view?.viewpoints ?? []).map((v) => v.label),
      camera: {
        id: c.id,
        name: c.name,
        owner: c.owner,
        purpose: c.purpose,
        heading_deg: round(heading),
        pitch_deg: round(pitch),
        fov_deg: round(c.object.fov),
        range: round(range, 2),
      },
      follows: following(),
      follow_set: c.id === 'person' && !!chosenFollow(),
      time: timeReport(),
      motion: c.motion.status,
    }
    const params = changedParams()
    if (params) view.params = params
    view.eye = g ? geoPoint(eye) : { x: round(eye[0], 2), y: round(eye[1], 2), z: round(eye[2], 2) }
    view.target = g ? geoPoint(target) : { x: round(target[0], 2), y: round(target[1], 2), z: round(target[2], 2) }
    // How far the target is above the ground under it (a roof): share links keep its height (time-place.js).
    if (G && view.target?.lon != null && typeof w.groundHeightAt === 'function') {
      const ground = w.groundHeightAt(view.target.lon, view.target.lat)
      if (Number.isFinite(ground) && view.target.height_m != null) view.target.above_ground_m = round(view.target.height_m - ground, 1)
    }
    // The state of the placed scene the person is in (a fox matchup), as events a link asks for again.
    const placedEvents = w.moglob?.placed?.shareEvents?.()
    if (placedEvents?.length) view.placed_events = placedEvents
    const fid = focusNow(target)
    if (fid) view.focus = fid
    if (G) view.globe = { altitude_m: round(altitude), alt_max_m: geo().alt_max_m, body: w.body ?? G.body.id }
    // Earth -1: drawn mirrored (moglob.js world.mirror) its lon and heading are the frame's own; righted, it shows
    // Earth's geography, and its lon and heading are still Earth -1's (Earth's negated).
    const mirror = G ? lonMirror(w) : null
    if (mirror) {
      view.camera.heading_deg = round(mirror.heading(heading))
      for (const p of [view.eye, view.target]) if (p?.lon != null) p.lon = round(mirror.lon(p.lon), 6)
    }
    return view
  }

  // Named things with a world position (world units): pins and characters.
  function pins() {
    const w = world()
    if (!w) return []
    const v = new Vector3()
    // Place layer pins are reported as place items (placeItems), with their status.
    return (w.pins ?? []).filter((pin) => !String(pin.layer ?? '').startsWith('place:')).map((pin) => {
      v.fromArray(pin.position)
      if (pin.object?.isObject3D) {
        pin.object.updateMatrixWorld?.()
        pin.object.localToWorld(v)
      }
      return { name: pin.title, detail: pin.detail || undefined, kind: 'landmark', at: v.toArray() }
    })
  }
  function characters() {
    const w = world()
    // The shared characters (src/engine/characters/, docs/characters-20261215.md): Drift City's people, the
    // Canary Wharf and Moglob street crowds, the lantern market.
    const known = [...(w?.characterSystem ? w.characterSystem.characters() : []), ...controlled(w), ...vehicles(w)]
    return [...known, ...others(known)]
  }
  // The entities (src/entities.js) that take no steering packet: Ana, a jellyfish, the nearest person of a crowd
  function others(known) {
    const have = new Set(known.map((c) => c.id.toLowerCase()))
    return entities().list().filter((e) => !have.has(e.id.toLowerCase())).map((e) => ({
      id: e.id, name: e.name, kind: 'character', mode: 'local', state: null,
      intents: e.own?.steer ? ['task', 'place', 'wear', 'expressions', 'expression', 'emotion', 'settings', 'cue'] : [],
      cues: e.own?.cues?.() ?? [], at: entities().where(e),
    }))
  }
  const NO_ENTITIES = { list: () => [], find: () => null }
  const entities = () => host.entities ?? NO_ENTITIES
  // The self-driving cars and cabs nearest the eye (engine/traffic/, world.traffic)
  function vehicles(w) {
    if (!w?.traffic) return []
    const e = camOf().object.position
    return w.traffic.characters(e.x, e.z, 8)
  }
  function controlled(w) {
    const controls = w?.controls
    if (!controls) return []
    const g = geo()
    const out = []
    for (const id of controls.list()) {
      const s = controls.sense(id)
      if (!s) continue
      let at = null
      const object = w.objects?.get(id === 'squibb' ? 'dragon' : id)
      const where = controls.where?.(id)
      if (where) at = where
      else if (Array.isArray(s.signals?.position) && g) at = s.signals.position.map((v) => v * g.scale)
      else if (object?.isObject3D) at = object.getWorldPosition(new Vector3()).toArray()
      out.push({
        id,
        name: name(id),
        kind: 'character',
        mode: s.mode,
        state: s.signals?.state ?? null,
        intents: s.intents,
        cues: s.cues ?? (s.cue ? [s.cue] : []),
        at,
      })
    }
    return out
  }
  function inView(points) {
    const camera = camOf().object
    camera.updateMatrixWorld()
    const frustum = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const v = new Vector3()
    return points.map((x) => ({ ...x, visible: !!x.at && frustum.containsPoint(v.fromArray(x.at)) }))
  }
  // Distance and direction from the eye; positions in the get_view frame.
  function locate(item) {
    const { eye, target, scale } = pose()
    const g = geo()
    const at = item.at.map((v) => v * scale)
    const dx = at[0] - eye[0],
      dz = at[2] - eye[2]
    const bearing = g ? docklandsFrame().heading(dx, dz) : (Math.atan2(dx, -dz) * R2D + 360) % 360
    const look = g
      ? docklandsFrame().heading(target[0] - eye[0], target[2] - eye[2])
      : (Math.atan2(target[0] - eye[0], -(target[2] - eye[2])) * R2D + 360) % 360
    const out = {
      ...item,
      at: g ? geoPoint(at) : { x: round(at[0], 2), y: round(at[1], 2), z: round(at[2], 2) },
      distance: round(Math.hypot(dx, at[1] - eye[1], dz)),
      bearing_deg: round(bearing),
      direction: relative(bearing - look),
    }
    return out
  }

  async function describeView({ maxItems = 8 } = {}) {
    const w = world()
    if (!w) refuse('No world is open yet. Call list_worlds, then go_to with a world id.')
    if (titan()) return { ...tcall('describe_view'), ...titanCamera() }
    const mine = cam
    const kg = geo() ? await graphView(maxItems) : null
    cam = mine
    if (world() !== w) refuse('The world changed while the view was read; call describe_view again.')
    const view = getView()
    const g = geo()
    const unit = g ? ' m' : ' units'
    const things = inView([...pins(), ...characters().filter((c) => c.at)])
      .map(locate)
      .sort((a, b) => a.distance - b.distance)
    const seen = things.filter((t) => t.visible)
    const chars = things.filter((t) => t.kind === 'character')
    const placeName = view.world.name + (view.world.place ? ' (' + view.world.place + ')' : '')
    const parts = []
    let where = 'In ' + placeName
    if (view.viewpoint) where += ', ' + view.viewpoint + ' view'
    if (view.time?.instant) {
      where += ', at ' + view.time.instant + ' (sun ' + Math.round(view.time.sun_elevation_deg) + '° '
      where += (view.time.sun_elevation_deg < 0 ? 'below the horizon' : 'up') + ', by ' + view.time.look + ')'
    } else if (view.time) where += ', by ' + view.time.look
    if (g) {
      const wgs = docklandsFrame().toGeodetic(pose().eye)
      where +=
        '. The eye is ' +
        Math.round(wgs.h - DOCKLANDS.origin.h) +
        ' m above ODN at ' +
        wgs.lat.toFixed(5) +
        ', ' +
        wgs.lon.toFixed(5) +
        ', looking ' +
        compass(view.camera.heading_deg)
    } else where += ', looking ' + compass(view.camera.heading_deg) + ' (world frame)'
    parts.push(where + '.')
    if (view.camera.id !== 'person')
      parts.push(
        'This is camera ' + view.camera.id + ' of ' + view.camera.owner.label + ' (' + view.camera.purpose +
          '); the person\'s view is not changed.',
      )
    if (view.follows) parts.push('The camera follows ' + name(view.follows) + '.')
    const named = seen.slice(0, maxItems)
    if (named.length)
      parts.push(
        'In view: ' +
          named
            .map((t) => t.name + ' ' + t.direction + ', ' + Math.round(t.distance) + unit)
            .join('; ') +
          '.',
      )
    else if (!kg?.buildings?.length && !kg?.roads?.length)
      parts.push('No named landmark or character is in view.')
    if (kg?.text) parts.push(kg.text)
    const hidden = chars.filter((c) => !c.visible)
    if (hidden.length)
      parts.push(
        'Out of view: ' +
          hidden
            .map((c) => c.name + ' ' + c.direction + ', ' + Math.round(c.distance) + unit)
            .join('; ') +
          '.',
      )
    // Place layer items (place-layers.js): named with their status.
    const placeAll = placeItems()
    const places = placeAll.filter((p) => p.shown_now && p.visible)
    if (places.length)
      parts.push(
        'Place layers: ' +
          places
            .slice(0, maxItems)
            .map(
              (p) =>
                (p.status_label ? p.status_label + ': ' : '') +
                p.name +
                ' ' +
                p.direction +
                ', ' +
                Math.round(p.distance) +
                unit +
                (p.note ? ' (' + p.note + ')' : ''),
            )
            .join('; ') +
          '.',
      )
    const layers = [...(w.layers?.keys() ?? [])].map((id) => ({
      id,
      on: [...w.layers.get(id)].some((o) => o.visible !== false),
    }))
    const cells = w.moglob?.streamer?.stats
    return {
      text: parts.join(' '),
      world: view.world,
      viewpoint: view.viewpoint,
      time: view.time,
      ...crsInfo(),
      units: g ? 'metres' : 'world units',
      eye: view.eye,
      target: view.target,
      camera: view.camera,
      drawn: camOf().purpose !== 'look',
      follows: view.follows,
      in_view: named,
      characters: chars,
      place_items: placeAll,
      layers,
      ...(cells
        ? {
            moglob_cells: {
              loaded: cells.loaded,
              drawn: cells.drawn,
              vertices: cells.vertices,
              failed: cells.failed,
            },
          }
        : {}),
      ...(kg ? { knowledge: kg.data } : {}),
      not_reported: kg
        ? kg.not_reported
        : 'Landmark pins and characters: a view-frustum test with no occlusion. This world has no knowledge graph.',
    }
  }

  // ---------- the knowledge graph in describe_view, find_places, features_at
  const unitsAt = (xyz, s = 0.1) => xyz.map((v) => v * s)
  // Where a feature's test points are (metres): the roof and the middle of a
  // building, 10 m above the ground for a place, the surface for water, road samples.
  function anchors(G, f, eye, maxD) {
    const base = /^london-(map|context):/.test(f.drawn?.[0]) ? QUAY_M : G.groundAt(f.x, f.z)
    if (f.type === 'Building') {
      const h = f.height_m ?? 10
      return [
        [f.x, base + h - 1, f.z],
        [f.x, base + h * 0.5, f.z],
      ]
    }
    if (f.type === 'Water') return [[f.x, (f.water_level_m ?? G.groundAt(f.x, f.z)) + 1, f.z]]
    if (f.type === 'Road') {
      const near = (f.samples ?? [])
        .map(([x, z]) => [x, z, Math.hypot(x - eye[0], z - eye[2])])
        .filter((s) => s[2] <= maxD)
        .sort((a, b) => a[2] - b[2])
      const out = []
      for (const [x, z] of near) {
        if (out.length >= 8) break
        if (out.some((o) => Math.hypot(o[0] - x, o[2] - z) < 60)) continue
        out.push([x, G.groundAt(x, z) + 1, z])
      }
      return out
    }
    return [[f.x, G.groundAt(f.x, f.z) + 10, f.z]]
  }
  function frustumTest() {
    const camera = camOf().object
    camera.updateMatrixWorld()
    const frustum = new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const v = new Vector3()
    const s = geo()?.scale ?? 1
    return (m) => frustum.containsPoint(v.set(m[0] * s, m[1] * s, m[2] * s))
  }
  // A graph feature as the tools report it; `at` in world units for locate().
  function featureOut(f, at) {
    return {
      name: f.name ?? null,
      type: f.type,
      kind: f.kind ?? null,
      ...(f.osm ? { osm: f.osm, osm_url: f.id } : {}),
      ...(f.wikidata ? { wikidata: f.wikidata } : {}),
      ...(f.height_m != null ? { height_m: f.height_m } : {}),
      ...(f.levels != null ? { levels: f.levels } : {}),
      ...(f.floors != null ? { floors: f.floors } : {}),
      ...(f.height_source ? { height_source: f.height_source } : {}),
      ...(f.description ? { description: f.description } : {}),
      id: f.id,
      drawn: f.drawn?.length ? f.drawn : undefined,
      at: at.map((v) => v * (geo()?.scale ?? 1)),
    }
  }
  async function graphView(maxItems) {
    const G = graphOf()
    const mine = cam
    const index = G && (await G.ready())
    cam = mine
    if (!index)
      return {
        data: { loaded: false, errors: G?.errors ?? [] },
        not_reported: 'The knowledge graph did not load (see knowledge.errors), so buildings and roads have no names.',
      }
    const t0 = now()
    const { eye } = pose()
    const ground = G.groundAt(eye[0], eye[2])
    const maxD = Math.max(1500, Math.min(12000, (eye[1] - ground) * 25))
    const half = Math.min(maxD, 6000)
    const grid = G.grid(eye, half)
    const see = frustumTest()
    const cands = []
    for (const f of index.near(eye[0], eye[2], maxD, (f) => !!f.name)) {
      const pts = anchors(G, f, eye, maxD).filter(see)
      if (!pts.length) continue
      const d = Math.min(...pts.map((a) => Math.hypot(a[0] - eye[0], a[1] - eye[1], a[2] - eye[2])))
      // what a person would name first: tall buildings, places with a Wikidata id, near roads
      const size =
        f.type === 'Building' ? (f.height_m ?? 10) + 10 : f.type === 'Road' ? 30 : f.wikidata ? 80 : 40
      cands.push({ f, pts, d, rank: size / Math.max(d, 50) })
    }
    // The most prominent first, at most MARCHES occlusion tests in one call.
    cands.sort((a, b) => b.rank - a.rank)
    let marches = 0
    const MARCHES = 1500
    const seen = [],
      hidden = [],
      untested = []
    for (const c of cands) {
      if (marches >= MARCHES) {
        untested.push(c)
        continue
      }
      let clear = null
      for (const a of c.pts) {
        marches++
        if (!grid.blocked(a, eye)) {
          clear = a
          break
        }
        if (marches >= MARCHES) break
      }
      if (clear) seen.push({ ...c, at: clear })
      else hidden.push(c)
    }
    const out = (c) => locate(featureOut(c.f, c.at ?? c.pts[0]))
    // tallest first; parts of one building (one name) once, the tallest part
    const named = new Set()
    const buildings = seen
      .filter((c) => c.f.type === 'Building')
      .sort((a, b) => (b.f.height_m ?? 0) - (a.f.height_m ?? 0))
      .filter((c) => !named.has(c.f.name.toLowerCase()) && named.add(c.f.name.toLowerCase()))
      .slice(0, maxItems)
      .map(out)
    const places = seen
      .filter((c) => c.f.type === 'Place' || c.f.type === 'Water')
      .sort((a, b) => a.d - b.d)
      .filter((c) => !named.has(c.f.name.toLowerCase()) && named.add(c.f.name.toLowerCase()))
      .slice(0, maxItems)
      .map(out)
    const roads = seen
      .filter((c) => c.f.type === 'Road')
      .sort((a, b) => a.d - b.d)
      .filter((c) => !named.has(c.f.name.toLowerCase()) && named.add(c.f.name.toLowerCase()))
      .slice(0, maxItems)
      .map(out)
    const unit = ' m'
    const list = (xs, tall) =>
      xs
        .map(
          (t) =>
            t.name +
            (tall && t.height_m ? ' (' + Math.round(t.height_m) + ' m tall)' : '') +
            ' ' +
            t.direction +
            ', ' +
            Math.round(t.distance) +
            unit,
        )
        .join('; ')
    const bits = []
    if (buildings.length) bits.push('Buildings in view: ' + list(buildings, true) + '.')
    if (places.length) bits.push('Places in view: ' + list(places) + '.')
    if (roads.length) bits.push('Roads in view: ' + list(roads) + '.')
    if (hidden.length)
      bits.push(
        hidden.length +
          ' named ' +
          (hidden.length === 1 ? 'thing is' : 'things are') +
          ' in the view but hidden behind buildings or the ground (for example ' +
          hidden
            .slice(0, 3)
            .map((c) => c.f.name)
            .join(', ') +
          ').',
      )
    const credits = index.credits([...buildings, ...places, ...roads].map((x) => index.byId(x.id)).filter(Boolean))
    return {
      text: bits.join(' '),
      buildings,
      roads,
      data: {
        loaded: true,
        buildings,
        places,
        roads,
        hidden: hidden.slice(0, 20).map((c) => ({ name: c.f.name, type: c.f.type, distance: Math.round(c.d) })),
        counts: {
          candidates_in_view: cands.length,
          visible: seen.length,
          hidden: hidden.length,
          not_tested: untested.length,
          occlusion_tests: marches,
        },
        range_m: Math.round(maxD),
        occlusion: {
          method: 'CPU height grid of the drawn footprints and cell tiles, marched from each thing to the eye',
          grid_half_m: half,
          ...grid.stats,
        },
        credits: credits.map((c) => c.credit),
        ms: Math.round(now() - t0),
      },
      not_reported:
        'Named buildings, places, water and roads come from the knowledge graph (knowledge.credits). Occlusion is ' +
        'tested on a ' + grid.stats.cell + ' m height grid of the drawn buildings within ' + half + ' m; beyond it, ' +
        'and for trees, bridges, piers and the place layer models, only the view frustum is tested. Landmark pins and ' +
        'characters: a view-frustum test with no occlusion.',
    }
  }


  // Items of the place layers that are on, located like pins; shown_now is
  // their time gate against the world clock.
  function placeItems() {
    const P = world()?.placeLayers
    if (!P) return []
    const rows = P.items()
      .filter((r) => r.at)
      .map(({ item: it, group, at, shown }) => ({
        name: it.name ?? it.id,
        // A hosted model's night windows: floors, use and their sources (place-layers-scene.js modelNight).
        ...(group?.userData.night ? { night: nightFacts({ ...group.userData.night, floorsFrom: group.userData.night.floors_from, useFrom: group.userData.night.use_from }) } : {}),
        kind: 'place',
        layer: it.layer,
        status: it.status,
        status_label: it.status_label,
        note: it.note,
        shown_now: shown,
        gate: it.gate?.why ?? null,
        credit: it.credit,
        licence: it.licence ?? 'not stated',
        at,
      }))
    return inView(rows).map(locate)
  }

  // Which renderer draws the page (webgpu, webgl2 or none) and why: renderer-choice.js. Read-only.
  function rendererField() {
    try {
      const r = host.renderer?.()
      return r ? { renderer: r } : {}
    } catch {
      return {}
    }
  }
  // A world cannot open with no renderer: refuse at once rather than wait for the load timeout.
  function noRenderer() {
    const r = rendererField().renderer
    if (r?.active === 'none' && r.failed)
      refuse('renderer-unavailable: no renderer could start (' + r.reason + '). The tools that read the view still work; opening a world does not.')
  }
  function listWorlds() {
    const cur = worldInfo().id
    return {
      worlds: host.worlds.map((w) => ({
        id: w.id,
        name: w.name,
        place: w.place,
        route: '#' + w.id,
        current: w.id === cur,
        geo_referenced: !!GEO_WORLDS[w.id],
      })),
      aliases: ALIASES,
      note: 'go_to with world opens one. Geo-referenced worlds take lon and lat in go_to and report them in get_view.',
      ...rendererField(),
    }
  }

  async function findPlaces({ query, limit = 10 }) {
    const q = query.trim().toLowerCase()
    if (q.length < 2) refuse('query needs two or more letters')
    const p = player()
    const out = []
    const G = graphOf()
    const mine = cam
    const index = G && (await G.ready())
    cam = mine
    for (const w of host.worlds)
      if (w.id.includes(q) || w.name.toLowerCase().includes(q) || w.place.toLowerCase().includes(q))
        out.push({ name: w.name, kind: 'world', world: w.id })
    for (const v of p?.view?.viewpoints ?? [])
      if (v.label.toLowerCase().includes(q))
        out.push({ name: v.label, kind: 'viewpoint', view: v.label })
    if (world())
      for (const t of [...pins(), ...characters()])
        if (t.name.toLowerCase().includes(q) || (t.id ?? '').includes(q)) out.push(t.at ? locate(t) : t)
    if (index) {
      const have = new Set(out.map((o) => o.name.toLowerCase()))
      for (const f of index.search(q, limit + have.size))
        if (!have.has(f.name.toLowerCase()) && out.length < limit) out.push(locate(featureOut(f, graphPoint(G, f))))
    }
    return {
      places: out.slice(0, limit),
      ...(G
        ? {
            knowledge: index
              ? { loaded: true, credits: index.credits(out.map((o) => index.byId(o.id)).filter(Boolean)).map((c) => c.credit) }
              : { loaded: false, errors: G.errors },
          }
        : {}),
    }
  }
  // A graph feature's position (metres): its roof, the ground, or the road's middle.
  function graphPoint(G, f) {
    const base = /^london-(map|context):/.test(f.drawn?.[0]) ? QUAY_M : G.groundAt(f.x, f.z)
    return [f.x, base + (f.type === 'Building' ? f.height_m ?? 0 : f.type === 'Place' ? 10 : 1), f.z]
  }

  // features_at: what is at a point (Moglob's tool, londat docklands/api.js), the
  // point in a named CRS or the centre of the view.
  async function featuresAt(args) {
    const g = geo()
    if (!world()) refuse('No world is open yet.')
    if (titan()) {
      if ((args.lon == null) !== (args.lat == null)) refuse('Give both lon and lat, or neither.')
      if (args.easting != null || args.northing != null || args.point != null)
        refuse('Drift City is on Titan: give lon and lat in IAU_2015:60600 (degrees, longitude east), or nothing for the view.')
      return {
        ...tcall('features_at', args.lat != null ? { lat: args.lat, lon: args.lon } : {}),
        crs_name: CRS['IAU_2015:60600'].name,
      }
    }
    if (!g) refuse('features_at needs a geo-referenced world (london or moglob); this world has no map data.')
    if ((args.lon == null) !== (args.lat == null)) refuse('Give both lon and lat, or neither.')
    if ((args.easting == null) !== (args.northing == null)) refuse('Give both easting and northing, or neither.')
    const given = [args.lon != null, args.easting != null, args.point != null].filter(Boolean).length
    if (given > 1) refuse('Give one point: lon and lat, easting and northing, or point.')
    const G = graphOf()
    const mine = cam
    const index = await G.ready()
    cam = mine
    let x, z, how
    let range = null
    if (args.lon != null) {
      ;[x, , z] = docklandsFrame().toLocal(args.lon, args.lat, DOCKLANDS.origin.h)
      how = 'EPSG:4326'
    } else if (args.easting != null) {
      x = args.easting - GRID_ORIGIN.easting
      z = -(args.northing - GRID_ORIGIN.northing)
      how = 'EPSG:27700'
    } else if (args.point != null) {
      ;[x, , z] = args.point
      how = 'local'
    } else {
      // the centre of the view: march the view ray over the height grid (in data space on a mirrored Earth -1)
      const toData = (p) => world()?.mirror?.toDataMetres(p) ?? p
      const { eye: eyeOn, target: targetOn } = pose()
      const eye = toData(eyeOn),
        target = toData(targetOn)
      const d = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]
      const L = Math.hypot(...d)
      const grid = G.grid(eye, 6000)
      const step = grid.stats.cell / 2
      for (let s = step; s < 12000; s += step) {
        const px = eye[0] + (d[0] / L) * s,
          py = eye[1] + (d[1] / L) * s,
          pz = eye[2] + (d[2] / L) * s
        if (py < grid.at(px, pz) || py < G.groundAt(px, pz)) {
          x = px
          z = pz
          range = s
          break
        }
      }
      if (x == null) return { text: 'Only sky at the centre of the view.', sky: true }
      how = 'centre of the view'
    }
    // a point on a mirrored Earth -1 (moglob.js world.mirror) is looked up where its data is
    if (how !== 'centre of the view' && world()?.mirror?.on) [x, , z] = world().mirror.toDataMetres([x, 0, z])
    const dist = Math.hypot(x, z)
    if (dist > g.radius_m)
      refuse('That point is ' + Math.round(dist / 1000) + ' km from Canary Wharf; this world reaches ' + g.radius_m / 1000 + ' km.')
    const ground = G.groundAt(x, z)
    const out = {
      ...crsInfo(),
      point: geoPoint([x, ground, z]),
      point_from: how,
      ...(range != null ? { range_m: Math.round(range) } : {}),
      ground_m: round(ground),
      building: null,
      water: null,
      park: null,
      road: null,
      nearest: [],
    }
    const drawn = G.drawnAt(x, z)
    if (drawn) {
      const f = drawn.key && index ? index.drawn(drawn.key) : null
      if (f) {
        const { at, ...rest } = featureOut(f, [x, drawn.top_m, z])
        void at
        out.building = { ...rest, top_m: round(drawn.top_m), drawn_as: drawn.key }
      } else
        out.building = {
          name: null,
          drawn_as: drawn.key,
          top_m: round(drawn.top_m),
          note: drawn.unnamed ?? (drawn.key ? 'no graph record for this drawn building' : 'unnamed'),
        }
    }
    // The night windows' facts of the building: floors, floor height, use and their sources (read-only).
    if (out.building) {
      const night = drawnNight(world(), drawn, ground)
      if (night) out.building.night = night
    }
    const surface = G.surfaceAt(x, z)
    const nearestOf = (types, r) =>
      index
        ? index
            .near(x, z, r, (f) => !!f.name && types.includes(f.type))
            .map((f) => [f, index.distanceTo(f, x, z)])
            .sort((a, b) => a[1] - b[1])
        : []
    if (surface?.water && !out.building) {
      const w = nearestOf(['Water'], 1500)[0]
      out.water = { name: w ? w[0].name : null, kind: w ? w[0].kind : 'water' }
    }
    if (surface?.park && !out.building) {
      const pk = nearestOf(['Place'], 400).find(([f]) => f.kind === 'park')
      out.park = { name: pk ? pk[0].name : null }
    }
    const rd = nearestOf(['Road'], 30)[0]
    if (rd) out.road = { name: rd[0].name, kind: rd[0].kind, distance_m: Math.round(rd[1]) }
    const here = drawn?.key ? index?.drawn(drawn.key) : null
    const near = nearestOf(['Place', 'Building', 'Water'], 3000)
      .filter(([f]) => f !== here)
      .slice(0, 5)
    out.nearest = near.map(([f, d]) => {
        const dx = f.x - x,
          dz = f.z - z
        const b = docklandsFrame().heading(dx, dz)
        return { name: f.name, type: f.type, kind: f.kind, distance_m: Math.round(d), bearing_deg: round(b), direction: compass(b), ...(f.wikidata ? { wikidata: f.wikidata } : {}) }
      })
    const bits = []
    if (out.building)
      bits.push(
        (out.building.name ?? 'a building without a name in the graph') +
          (out.building.kind && out.building.kind !== 'building' ? ' (' + out.building.kind + ')' : '') +
          (out.building.height_m != null ? ', ' + Math.round(out.building.height_m) + ' m tall' : ''),
      )
    if (out.water) bits.push('water: ' + (out.water.name ?? 'unnamed'))
    if (out.park) bits.push('a park or green space' + (out.park.name ? ': ' + out.park.name : ''))
    if (out.road) bits.push('on or beside ' + out.road.name)
    if (!bits.length) bits.push(drawn === null && !G.footprints()?.at(x, z) && dist > 3000 ? 'no drawn building here now (cell tiles stream by distance)' : 'open ground or street')
    const pt = out.point
    out.text =
      'At ' +
      (pt.lat != null ? pt.lat.toFixed(5) + ', ' + pt.lon.toFixed(5) : pt.easting != null ? 'E ' + pt.easting + ' N ' + pt.northing : pt.x + ', ' + pt.z) +
      ': ' +
      bits.join('; ') +
      '. Nearest named place: ' +
      (out.nearest[0] ? out.nearest[0].name + ', ' + out.nearest[0].distance_m + ' m ' + out.nearest[0].direction : 'none') +
      '.'
    const used = [here, rd?.[0], ...near.map(([f]) => f)].filter(Boolean)
    out.knowledge = index
      ? { loaded: true, credits: index.credits(used).map((c) => c.credit) }
      : { loaded: false, errors: G.errors }
    return out
  }

  // ---------- smooth camera motion (moglob-guide: gentle, stoppable)
  // Each camera has its own motion state; the person's input stops only the person's glide.
  function stopMotion(reason = 'stopped', entry = camOf()) {
    // a flight a world drives itself (Drift City's trips) is the person's too
    const own = entry.id === 'person' ? player()?.flight : null
    if (own && own !== entry.motion.flight) own.stop(reason)
    const m = entry.motion
    if (m.status === 'moving') {
      m.token++
      m.status = reason
    }
    return { camera: { id: entry.id, name: entry.name, owner: entry.owner }, motion: m.status }
  }
  // Every camera move goes through the shared flight system (flight.js plans the path and the gaze, flight-run.js
  // drives the camera; docs/flight-20261215.md). seconds: 0 a jump, null the planner's own pace, else the asked
  // length (lengthened when it would break the comfort limits). spec: style, gaze, look, via, sights,
  // speed_m_s, clearance_m. Returns the run (or null for a jump).
  function afterPose(entry) {
    const p = player()
    const c = entry.controls
    const G = globeOf()
    // On a globe: up and tilt limits of the new target before OrbitControls clamps the pose to them.
    // A look camera takes the local up only (its planes stay its own).
    if (entry.id === 'person') world()?.moglob?.alignCamera?.(entry.object, c)
    else if (G) entry.object.up.fromArray(tangentUnder(G, entry.target.toArray()).up)
    if (c) c.update?.()
    else cams.aim(entry)
    p.stillFrame = null
    // an agent's move of the person's view counts as a move of theirs (cameras.js followRig lets go)
    if (c && entry.id === 'person') c.personMoves = (c.personMoves ?? 0) + 1
    if (!c) host.onCameras?.()
  }
  function flightFrame() {
    const w = world()
    const graph = geo() ? graphOf() : null
    const top = graph ? (x, z) => graph.footprints?.()?.at(x, z)?.top ?? null : null
    return flightFrameOf(w, { unitsPerMetre: geo()?.scale ?? 1, top })
  }
  let lastFlight = null
  function glide(eye, target, seconds, spec = {}) {
    const entry = camOf()
    const motion = entry.motion
    const c = entry.controls
    if (seconds === 0) {
      motion.flight?.stop?.('replaced')
      motion.token++
      const need = Math.hypot(...eye.map((v, i) => v - target[i]))
      if (c && c.maxDistance < need * 1.05) c.maxDistance = need * 1.05
      if (c && c.minDistance > need * 0.95) c.minDistance = need * 0.95
      entry.object.position.fromArray(eye)
      entry.target.fromArray(target)
      afterPose(entry)
      motion.status = 'arrived'
      return null
    }
    motion.flight?.stop?.('replaced')
    const startWorld = world()
    const p = player()
    const run = flyCamera(entry, { eye, target }, {
      frame: flightFrame(),
      now,
      raf: frame,
      duration_s: seconds,
      aspect: (p?.camera?.aspect ?? 0.46),
      after: afterPose,
      alive: () => world() === startWorld,
      subjects: () => flightSubjects(),
      ...spec,
      onEvent: (type, state) => {
        if (type === 'end' && p?.flight === run) p.flight = null
        const detail = { type, camera: entry.id, ...state }
        try {
          globalThis.dispatchEvent?.(new globalThis.CustomEvent('goose:flight', { detail }))
        } catch {
          /* no DOM events here (Node tests) */
        }
        spec.onEvent?.(type, state)
      },
    })
    lastFlight = { run, camera: entry.id, world: startWorld }
    if (entry.id === 'person' && p) p.flight = run
    // the person's last flight in this world (get_flight after the end; Drift City's trips set it too)
    if (entry.id === 'person' && startWorld) startWorld.lastFlight = run
    return run
  }
  // Notable things the scenic gaze may glance at: the world's pins (landmarks), the world's own list
  // (world.flightSubjects: the sun low, Saturn on Titan, tall buildings), never characters (they move).
  function flightSubjects() {
    const w = world()
    const out = pins().map((x) => ({ point: x.at, name: x.name, size_m: 60 }))
    for (const x of w?.flightSubjects?.() ?? []) out.push(x)
    const G = globeOf()
    if (G && w) {
      // the docks and the Thames round Canary Wharf (on the body shown: Earth -1 is mirrored)
      const m = mirrorOf(w.body)
      for (const x of WATER_SIGHTS) {
        const p = G.point(m ? m.lon(x.lon) : x.lon, x.lat, 0)
        out.push({ point: p.map((v) => v * G.scale), name: x.name, size_m: x.size_m })
      }
      // the sun near golden hour (from 2 degrees below the horizon to 12 above), at the view's place and instant
      if (w.sunInstant != null && w.clock?.instant) {
        try {
          const place = viewPlace()
          const sun = solarPosition(w.sunInstant, place.lon, place.lat)
          if (sun.elevation_deg > -2 && sun.elevation_deg < 12) {
            const t = G.tangentAt(place.lon, place.lat)
            const az = (sun.azimuth_deg * Math.PI) / 180,
              el = (Math.max(0, sun.elevation_deg) * Math.PI) / 180
            const dir = [0, 1, 2].map((i) => t.north[i] * Math.cos(az) * Math.cos(el) + t.east[i] * Math.sin(az) * Math.cos(el) + t.up[i] * Math.sin(el))
            out.push({ dir, name: 'the sun', size: 0.3 })
          }
        } catch {
          /* no place under the view yet */
        }
      }
    }
    return out
  }
  const interrupt = () => stopMotion('interrupted', cams.person())

  async function openWorld(id, view) {
    if (!host.worlds.some((w) => w.id === id) && !ALIASES[id])
      refuse('Unknown world ' + JSON.stringify(id) + '. Call list_worlds for the ids.')
    noRenderer()
    const route = '#' + id + (view ? '?view=' + encodeURIComponent(view.toLowerCase()) : '')
    const before = world()
    stopMotion('replaced', cams.person())
    host.navigate(route)
    const deadline = now() + (host.loadTimeoutMs ?? 60000)
    while (now() < deadline) {
      await sleep(100)
      if (world() && world() !== before && host.ready?.() !== false) return true
      noRenderer()
    }
    refuse('The world ' + id + ' did not finish loading in time; call get_view to check it later.')
  }

  // Height (metres above the frame zero) of the drawn ground under lon, lat in a globe world with terrain, or null.
  async function groundUnder(G, lon, lat) {
    const w = world()
    const terrain = w?.moglob?.terrain
    if (!terrain || !w.groundAt) return null
    // Mirrored Earth -1: the height data is Earth's, at the longitude negated (the scene's reflection draws it here).
    const viewLon = lon
    if (w.mirror?.on) lon = -lon
    // A refused fetch (several in flight) is tried again: without the tile the ground reads as the geoid.
    for (let k = 0; k < 3; k++)
      if (await terrain.ensure(lon, lat).then(() => true, () => false)) break
      else await sleep(300)
    const p = G.point(lon, lat, 0)
    // Far from the frame origin (Stromboli: 1,800 km) frame y leans from local up, so read the height data and the
    // geoid there; near it, groundAt (it knows the Docklands model's own ground).
    const h = Math.hypot(p[0], p[2]) > 50000 ? w.groundHeightAt?.(lon, lat) : null
    if (Number.isFinite(h)) return h
    // groundAt takes screen coordinates and mirrors them internally in
    // moglob.js. Its returned elevation is in the terrain's data frame.
    const viewPoint = viewLon === lon ? p : G.point(viewLon, lat, 0)
    const y = w.groundAt(viewPoint[0] * G.scale, viewPoint[2] * G.scale) / G.scale
    return Number.isFinite(y) ? y - p[1] : null
  }
  // A point named in a flight's hints (look_at, via, sights): a place name, or { place }, { lon, lat, height_m }
  // or { point } (the call's units), as go_to's destination. -> { at (world units), name } or a refusal.
  async function hintPoint(x, what) {
    const g = geo()
    const s = g ? g.scale : 1
    const G = globeOf()
    if (typeof x === 'string') x = { place: x }
    if (!x || typeof x !== 'object') refuse(what + ': give a place name, { place }, { lon, lat } or { point }.')
    if (x.place != null) {
      const q = String(x.place).trim().toLowerCase()
      const all = [...pins(), ...characters()]
      const hit = all.find((t) => t.name.toLowerCase() === q || t.id === q) ?? all.find((t) => t.name.toLowerCase().includes(q))
      if (hit?.at) return { at: hit.at.slice(), name: hit.name }
      if (g) {
        const KG = graphOf()
        const mine = cam
        const index = await KG.ready()
        cam = mine
        const f = index?.search(q, 1)[0]
        if (f) return { at: graphPoint(KG, f).map((v) => v * g.scale), name: f.name }
      }
      refuse(what + ': unknown place ' + JSON.stringify(x.place) + ' (find_places).')
    }
    if (x.lon != null && x.lat != null) {
      const mirror = G ? lonMirror(world()) : null
      const lon = mirror ? mirror.lon(x.lon) : x.lon
      if (G) return { at: G.point(lon, x.lat, x.height_m ?? (await groundUnder(G, lon, x.lat)) ?? 4).map((v) => v * G.scale), name: x.name ?? null }
      if (!g) refuse(what + ': this world is not geo-referenced; give { point }.')
      const xyz = docklandsFrame().toLocal(lon, x.lat, DOCKLANDS.origin.h)
      return { at: [xyz[0] * s, (x.height_m ?? 4) * s, xyz[2] * s], name: x.name ?? null }
    }
    if (Array.isArray(x.point) && x.point.length === 3) return { at: x.point.map((v) => v * s), name: x.name ?? null }
    refuse(what + ': give a place name, { place }, { lon, lat } or { point }.')
  }
  // The flight hints of go_to and fly_to (docs/flight-20261215.md): path, gaze, look_at, via, sights, speed_m_s,
  // clearance_m -> the spec of flyCamera.
  async function flightSpec(args) {
    const spec = {}
    if (args.path != null) spec.style = args.path
    if (args.speed_m_s != null) spec.speed_m_s = args.speed_m_s
    if (args.clearance_m != null) spec.clearance_m = args.clearance_m
    const lookAt = args.look_at != null ? args.look_at : args.look_at_point ? { point: args.look_at_point } : null
    spec.gaze = args.gaze ?? (lookAt ? 'look' : 'scenic')
    if (spec.gaze === 'look') {
      if (!lookAt) refuse('gaze "look" needs look_at (a place name) or look_at_point.')
      spec.look = (await hintPoint(lookAt, 'look_at')).at
    }
    if (args.via?.length) {
      spec.via = []
      for (const v of args.via) spec.via.push({ point: (await hintPoint(v, 'via')).at, alt_m: typeof v === 'object' ? v.alt_m : undefined })
    }
    if (args.sights?.length) {
      spec.sights = []
      for (const v of args.sights) {
        const p = await hintPoint(v, 'sights')
        spec.sights.push({ point: p.at, name: p.name ?? (typeof v === 'string' ? v : v.place ?? 'sight'), hold_s: typeof v === 'object' ? v.hold_s : undefined })
      }
    }
    return spec
  }
  // Drift City's go_to flies on the same system (titan-city.js glideTo): the hints that need no place lookup.
  const titanFlight = (a) => {
    const f = {}
    for (const k of ['duration_s', 'speed_m_s', 'path', 'gaze', 'clearance_m']) if (a[k] != null) f[k] = a[k]
    if (a.fly) f.fly = true
    return Object.keys(f).length ? { flight: f } : {}
  }
  // Earth -1 righted (earth-mirror.js earth1_righted) shows Earth's geography unmirrored: its lon and heading are
  // Earth's negated. Mirrored, the frame's lon is Earth -1's: no conversion.
  function lonMirror(w) {
    return w?.body && w.mirror && !w.mirror.on ? mirrorOf(w.body) : null
  }
  async function goTo(args, setCrs = () => {}) {
    // body: which Earth a globe world shows (Earth or Earth -1, the mirrored Earth); lon, lat and heading are in it.
    if (args.body != null) {
      const w = world()
      if (!w?.setBody) refuse('This world shows one body. Moglob (world moglob) shows Earth and Earth -1.')
      w.setBody(args.body)
      const rest = Object.keys(args).filter((k) => !['body', 'animate', 'camera', 'crs', 'duration_s', 'fly', ...Object.keys(FLIGHT_ARGS)].includes(k))
      if (!rest.length) return { body: args.body, ...getView() }
      args = { ...args }
      delete args.body
    }
    const asked = args
    const mirror = globeOf() ? lonMirror(world()) : null
    if (mirror && args.lon != null) args = { ...args, lon: mirror.lon(args.lon) }
    if (mirror && args.heading_deg != null) args = { ...args, heading_deg: mirror.heading(args.heading_deg) }
    const hasGrid = args.easting != null || args.northing != null
    const hasPoint = args.lon != null || args.lat != null || args.point != null || hasGrid
    if ((args.lon == null) !== (args.lat == null)) refuse('Give both lon and lat, or neither.')
    if ((args.easting == null) !== (args.northing == null)) refuse('Give both easting and northing, or neither.')
    if ([args.lon != null, hasGrid, args.point != null].filter(Boolean).length > 1)
      refuse('Give one point: lon and lat, easting and northing, or point.')
    if ([hasPoint, args.place != null, args.view != null].filter(Boolean).length > 1)
      refuse('Give one destination: a place, a view, or a point (lon and lat, or point).')
    let opened = false
    const mine = cam
    if (args.world) {
      // An open world keeps its state: a view or point applies in place.
      const here = world() && worldInfo().id === args.world && !ALIASES[args.world]
      const inPlace = here && !(args.view != null && following())
      if (!inPlace) {
        opened = await openWorld(args.world, hasPoint || args.place != null ? null : args.view)
        cam = mine
        cams.update()
        setCrs()
        if (!hasPoint && args.place == null) return { ...getView(), opened }
      } else if (!hasPoint && args.place == null && args.view == null)
        return { ...getView(), opened, note: 'already open' }
    }
    if (!world()) refuse('No world is open. Call go_to with a world id from list_worlds.')
    const p = player()
    // A cut, not a flight: animate false, the person's reduced-motion preference, or a headset (quest-webxr: no
    // continuous motion the head did not make; a cut behind a blink)
    const xr = !!p?.immersive
    const cut = args.animate === false || reducedMotion() || xr
    if (titan()) {
      if (xr && args.animate !== false) p?.xr?.blink?.()
      if (args.lon != null) {
        if (outCrs !== 'IAU_2015:60600') refuse('In Drift City lon and lat are IAU_2015:60600 (Titan, longitude east).')
        return tcall('go_to', {
          lat: args.lat,
          lon: args.lon,
          instant: cut,
          ...titanFlight(args),
          ...(args.alt_m != null ? { alt_m: args.alt_m } : {}),
        })
      }
      if (hasGrid || args.point != null)
        refuse('Drift City is on Titan: give a place, or lon and lat in IAU_2015:60600.')
      if (!args.place) refuse('In Drift City give a place (find_places in titan_find_places) or lon and lat.')
      return tcall('go_to', { place: args.place, instant: cut, ...titanFlight(args) })
    }
    // A look camera draws nothing, so it jumps unless a duration is given; a drawn camera flies (go_to: 3 s at
    // least; fly_to: the flight system's own pace unless duration_s or speed_m_s is given). In a headset the
    // camera never flies (quest-webxr: no continuous motion the head did not make): a cut behind a blink.
    const seconds = cut ? 0 : (args.duration_s ?? (camOf().purpose === 'look' && !args.fly ? 0 : args.fly ? null : 3))
    if (xr && args.animate !== false) player()?.xr?.blink?.()
    const spec = await flightSpec(args)
    const g = geo()
    if (args.view != null) {
      const vp = (p.view?.viewpoints ?? []).find(
        (v) => v.label.toLowerCase() === args.view.toLowerCase(),
      )
      if (!vp)
        refuse(
          'Unknown view ' +
            JSON.stringify(args.view) +
            '. Views here: ' +
            ((p.view?.viewpoints ?? []).map((v) => v.label).join(', ') || 'none') +
            '.',
        )
      const f = following()
      if (f)
        refuse(
          'The camera follows ' +
            name(f) +
            ' in this view. Open the world with a free camera first, for example go_to {"world":"' +
            (worldInfo().id === 'moglob' ? 'moglob", "view":"aerial' : 'london') +
            '"}.',
        )
      if (camOf().id !== 'person') {
        // Another camera takes the viewpoint's pose; the person's view and its settings stay as they are.
        const run = glide(vp.camera.slice(), vp.target.slice(), seconds, spec)
        return { ...getView(), viewpoint: vp.label, motion: camOf().motion.status, duration_s: run ? round(run.plan.T, 1) : 0, ...(run ? { flight: run.state() } : {}), opened }
      }
      const eye0 = p.camera.position.clone(),
        target0 = p.controls.target.clone()
      Object.assign(p.view, vp)
      p.home()
      const eye = p.camera.position.toArray(),
        target = p.controls.target.toArray()
      p.camera.position.copy(eye0)
      p.controls.target.copy(target0)
      const run = glide(eye, target, seconds, spec)
      host.onChange?.()
      return { ...getView(), viewpoint: vp.label, motion: motion.status, duration_s: run ? round(run.plan.T, 1) : 0, ...(run ? { flight: run.state() } : {}), opened }
    }
    // A point or a place: aim the target there and place the eye by heading,
    // pitch and range (Moglob's go_to arguments).
    let target
    let label = null
    let focusId = null
    if (args.place != null) {
      const q = args.place.trim().toLowerCase()
      const all = [...pins(), ...characters()]
      const hit =
        all.find((t) => t.name.toLowerCase() === q || t.id === q) ??
        all.find((t) => t.name.toLowerCase().includes(q))
      let at = hit?.at?.slice()
      label = hit?.name ?? null
      focusId = hit ? (hit.id ?? hit.name) : null
      // a character not in the near list (a hailed cab streets away): where it is now
      const far = hit ? null : cams.locate(q)
      if (far) (at = far.slice()), (label = args.place), (focusId = q)
      if (!at && g) {
        const G = graphOf()
        const index = await G.ready()
        cam = mine
        const f = index?.search(q, 1)[0]
        if (f) {
          label = f.name
          at = graphPoint(G, f).map((v) => v * g.scale)
        }
      }
      if (!at)
        refuse(
          'Unknown place ' +
            JSON.stringify(args.place) +
            ' in this world. Call find_places or describe_view for names here.',
        )
      target = at
    } else if (args.lon != null && globeOf()) {
      // A globe world: any point on the body, height_m above the frame zero (ODN at Canary Wharf).
      // With no height_m, the ground under the point (its height tile loaded first): a fixed 4 m put the
      // target and eye under the terrain away from the Thames (Hampstead Heath is 110 m above ODN).
      const G = globeOf()
      const h = args.height_m ?? (await groundUnder(G, args.lon, args.lat)) ?? 4
      target = G.point(args.lon, args.lat, h).map((v) => v * G.scale)
    } else if (args.lon != null || hasGrid) {
      if (!g) refuse('This world is not geo-referenced; use point [x, y, z] in the scene frame (crs local).')
      const xyz = hasGrid
        ? [args.easting - GRID_ORIGIN.easting, 0, -(args.northing - GRID_ORIGIN.northing)]
        : docklandsFrame().toLocal(args.lon, args.lat, DOCKLANDS.origin.h)
      const dist = Math.hypot(xyz[0], xyz[2])
      if (dist > g.radius_m)
        refuse(
          'That point is ' +
            Math.round(dist / 1000) +
            ' km from Canary Wharf; this world reaches ' +
            g.radius_m / 1000 +
            ' km. Moglob (the globe) can show it.',
        )
      target = [xyz[0] * g.scale, (args.height_m ?? 4) * g.scale, xyz[2] * g.scale]
    } else if (args.point != null) {
      const s = g ? g.scale : 1
      target = args.point.map((v) => v * s)
    } else refuse('Give a world, a view, a place, lon and lat, or point.')
    let f = following()
    // A placed scene's camera (the focused whale, worlds/placed.js lend) lets the person's view go when it is sent
    // elsewhere: the scene is a place in the world, not a scene to leave (docs/multiverse-20261215.md 0c).
    if (f && camOf().id === 'person' && !chosenFollow() && world()?.moglob?.placed?.focus()) {
      player().followHeld = true
      f = null
    }
    if (f && camOf().id !== 'person')
      refuse('Camera ' + camOf().id + ' follows ' + name(f) + '; set_camera {"camera": "' + camOf().id + '", "follows": "none"} frees it.')
    if (f && chosenFollow())
      refuse('The view follows ' + name(f) + ' (the person chose it); go_to {"follow": "none"} stops that.')
    if (f)
      refuse(
        'The camera follows ' +
          name(f) +
          ' in this view, so it cannot be moved. Open the world with a free camera first, for example go_to {"world":"' +
          (worldInfo().id === 'moglob' ? 'moglob", "view":"aerial' : 'london') +
          '"}.',
      )
    const s = g ? g.scale : 1
    const G = globeOf()
    if (!G && args.alt_m > FLAT_ALT_MAX_M)
      refuse('alt_m goes up to ' + FLAT_ALT_MAX_M + ' m in this world; Moglob (world moglob) flies to orbit (alt_m up to 20,000 km).')
    if (!G && args.range_m > FLAT_RANGE_MAX_M)
      refuse('range_m goes up to ' + FLAT_RANGE_MAX_M + ' m in this world; Moglob (world moglob) flies to orbit.')
    const cur = getView().camera
    const heading = args.heading_deg ?? cur.heading_deg ?? 0
    const pitch = (args.pitch_deg ?? Math.max(15, cur.pitch_deg ?? 30)) / R2D
    let range
    if (args.range_m != null) range = args.range_m * s
    else if (args.alt_m != null) range = (args.alt_m * s) / Math.sin(pitch)
    else range = camOf().object.position.distanceTo(camOf().target)
    let eye
    if (G) {
      // The eye in the tangent frame under the target (true north, the ellipsoid's up).
      const t = tangentUnder(G, target)
      const h = heading / R2D,
        ch = Math.cos(pitch) * range,
        sv = Math.sin(pitch) * range
      eye = [0, 1, 2].map(
        (i) => target[i] - (t.north[i] * Math.cos(h) + t.east[i] * Math.sin(h)) * ch + t.up[i] * sv,
      )
    } else {
      const [dx, dz] = g
        ? docklandsFrame().direction(heading)
        : [Math.sin(heading / R2D), -Math.cos(heading / R2D)]
      eye = [
        target[0] - dx * range * Math.cos(pitch),
        target[1] + range * Math.sin(pitch),
        target[2] - dz * range * Math.cos(pitch),
      ]
    }
    const run = glide(eye, target, seconds, spec)
    if (camOf().id === 'person') focused = focusId ? { id: focusId, target: target.map((v) => v / s), world: world() } : null
    host.onChange?.()
    const ce = camOf()
    return {
      camera: { id: ce.id, name: ce.name, owner: ce.owner, purpose: ce.purpose },
      destination:
        label ??
        (args.lon != null
          ? { crs: 'EPSG:4326', lon: asked.lon, lat: args.lat, ...(world()?.body === 'earth-1' ? { body: 'earth-1' } : {}) }
          : hasGrid
            ? { crs: 'EPSG:27700', easting: args.easting, northing: args.northing }
            : { crs: 'local', point: args.point }),
      motion: camOf().motion.status,
      duration_s: run ? round(run.plan.T, 1) : 0,
      opened,
      ...(run
        ? { flight: run.state(), note: 'Moving now; get_flight reads progress, gaze_flight turns the view, stop_flight stops it.' }
        : getView()),
    }
  }

  // ---- deep links (docs/multiverse-20261215.md): go_to link, follow, and the link of a route on load
  const optionsOf = (hash) => shareHash({ route: readShare(hash).route ?? '' }, String(hash ?? ''))
  const linkHash = (link) => {
    const t = String(link).trim()
    const i = t.indexOf('#')
    if (i >= 0) return t.slice(i)
    return '#' + t.replace(/^\/+/, '')
  }
  // Apply the share keys of a hash to the open world, once per world and hash (the page calls it
  // after each load, and go_to link after it opens a route: both get the same result).
  const appliedLinks = new WeakMap()
  function applyLinkOnce(hash) {
    const w = world()
    if (!w) return Promise.resolve(null)
    const memo = appliedLinks.get(w)
    if (memo?.hash === hash) return memo.done
    const done = applyShare(hash)
    appliedLinks.set(w, { hash, done })
    return done
  }
  async function applyShare(hash) {
    const s = readShare(hash)
    const wid = worldInfo().id
    const applied = [],
      refused = []
    const step = async (what, fn) => {
      try {
        await fn()
        applied.push(what)
      } catch (e) {
        refused.push(what + ': ' + String(e?.message || e))
      }
    }
    // Story variables first: a gate the link opens holds before the camera arrives.
    if (s.vars && Object.keys(s.vars).length)
      await step('vars', () => {
        for (const [k, v] of Object.entries(s.vars)) storyVars.set(k, v)
      })
    if (s.params && Object.keys(s.params).length)
      await step('params', () => {
        const bad = setParams(s.params)
        if (bad.length) throw new Error(bad.join('; '))
      })
    const thing = s.place ?? s.follow
    // fly (fly=1): arrive by a flight from where the world opened (its default start), not by a cut; goTo cuts
    // anyway with reduced motion and in a headset (docs/flight-20261215.md, section 10)
    const arrive = s.fly ? { fly: true } : { animate: false }
    if (titan()) {
      // Drift City reads its own time and place from the route (titan-city.js titanCityOptions); with fly it opens
      // on its default start and the place is flown to here.
      if (s.go) await step('camera', () => goTo({ ...s.go, ...arrive }))
      else if (s.fly && s.place) await step('place', () => goTo({ place: s.place, ...arrive }))
    } else {
      // A link's position is on the body it names, and a link that names none is on Earth (share links omit
      // body=earth): so a place link opened while Earth -1 shows goes back to Earth, not to the mirrored spot.
      const w = world()
      if (s.go && !s.go.body && w?.setBody && w.body && w.body !== 'earth') s.go = { ...s.go, body: 'earth' }
      if (s.go) await step('camera', () => goTo({ ...s.go, ...arrive }))
      else if (thing) await step(s.place ? 'place' : 'follow', () => goTo({ place: thing, ...(s.frame ?? {}), ...(s.follow ? { animate: false } : arrive) }))
      if (s.follow) await step('follow', () => startFollow(s.follow))
      if (s.time && wid !== 'titancity') await step('time', () => setTime({ time: s.time }))
      // Events of placed scenes (a whale chapter, a fox matchup): they fire when the scene shows.
      if (s.events?.length)
        await step('event', () => {
          const placed = world()?.moglob?.placed
          if (!placed) throw new Error('This world has no placed scenes (#moglob has them).')
          const bad = s.events.filter((e) => !placed.request(e.id, e.event))
          if (bad.length) throw new Error('Unknown ' + bad.map((e) => e.id + '.' + e.event).join(', '))
        })
    }
    return { applied, refused }
  }
  async function openRoute(hash) {
    noRenderer()
    const before = world()
    stopMotion('replaced', cams.person())
    stopFollow()
    host.navigate(hash)
    const deadline = now() + (host.loadTimeoutMs ?? 60000)
    while (now() < deadline) {
      await sleep(100)
      if (world() && world() !== before && host.ready?.() !== false) return true
      noRenderer()
    }
    refuse('The scene ' + hash + ' did not finish loading in time; call get_view to check it later.')
  }
  async function goToTool(args, setCrs) {
    if (args.link != null) {
      const others = Object.keys(args).filter((k) => !['link', 'camera', 'crs'].includes(k))
      if (others.length) refuse('link goes alone (with camera or crs): it carries the place, the camera and the time.')
      const hash = linkHash(args.link)
      const s = readShare(hash)
      if (!s.route) refuse('The link names no scene: give #<route>?... (get_view share_url, or list_places).')
      if (s.route === MAP_ROUTE) {
        stopMotion('replaced', cams.person())
        host.navigate(hash)
        return { map: true, route: hash, note: 'The multiverse map is open; list_places gives every place and its link.' }
      }
      const here = world() && optionsOf(routeNow() ?? '') === optionsOf(hash)
      let opened = false
      if (!here) {
        const mine = cam
        opened = await openRoute(hash)
        cam = mine
        cams.update()
        setCrs()
      }
      const result = await applyLinkOnce(hash)
      return { ...getView(), opened, link: { applied: result?.applied ?? [], refused: result?.refused ?? [] } }
    }
    const thing = args.place ?? (args.follow !== 'none' ? args.follow : null)
    const entity = args.world == null && thing != null ? entities().find(thing) : null
    if (args.part != null && !entity) refuse('part goes with place or follow and a character of this world (list_characters).')
    if (entity && (entity.own?.frame || args.part != null)) return goToEntity(entity, args)
    if (args.follow == null) return goTo(args, setCrs)
    const { follow, ...rest } = args
    if (camOf().id !== 'person')
      refuse('follow is for the person\'s view; create_camera or set_camera with follows makes your own camera follow.')
    stopFollow()
    const dest = ['world', 'view', 'place', 'lon', 'lat', 'easting', 'northing', 'point'].some((k) => rest[k] != null)
    if (follow === 'none') return dest ? goTo(rest, setCrs) : { ...getView(), follows: following() }
    if (personFollows(player())) refuse('The camera already follows ' + name(personFollows(player())) + ' in this view.')
    const r = await goTo(dest ? rest : { ...rest, place: follow }, setCrs)
    const id = startFollow(follow)
    return { ...r, follows: id, follow_set: true }
  }

  // A camera to a character, or to one part of it. Ana has views of her own that go with her: the person's camera takes them.
  function goToEntity(e, args) {
    const c = camOf(), mine = c.id !== 'person'
    if (args.follow != null && mine) refuse('follow is for the person\'s view; create_camera or set_camera with follows makes your own camera follow.')
    let pose
    try {
      if (!mine && e.own?.show) {
        e.own.show(args.part ?? 'whole')
        return { ...getView(), destination: e.name, part: args.part ?? 'whole', follows: e.id }
      }
      if (!mine && following()) refuse('The camera follows ' + name(following()) + ' in this view. Use your own camera, or capture_view with character and part.')
      const p = c.object.position
      pose = entities().frame(e, { part: args.part ?? null, shape: c.object.aspect || 4 / 3, fov: c.object.fov, from: [p.x - c.target.x, p.y - c.target.y, p.z - c.target.z] })
    } catch (err) {
      if (err instanceof Refusal) throw err
      refuse(String(err?.message || err))
    }
    const run = glide(pose.eye, pose.target, args.animate === false || reducedMotion() ? 0 : (args.duration_s ?? (mine ? 0 : 3)))
    host.onChange?.()
    return { ...getView(), destination: e.name, ...(args.part != null ? { part: args.part } : {}), motion: camOf().motion.status, duration_s: run ? round(run.plan.T, 1) : 0 }
  }

  // ---- the multiverse (docs/multiverse-20261215.md): every scene is a place
  function listPlaces({ body } = {}) {
    const all = host.places?.() ?? multiversePlaces(host.worlds)
    const cur = (routeNow() ?? '').replace(/^#/, '').split('?')[0]
    const places = all.places
      .filter((p) => !body || p.body === body)
      .map((p) => ({ ...p, current: p.route === cur }))
    return {
      bodies: all.bodies,
      places,
      map: '#' + MAP_ROUTE,
      note:
        'Every scene is a place: on Earth (EPSG:4326), on Titan (IAU_2015:60600, longitude east), or a pocket place ' +
        '(no real position; reached from the map or a portal in its host world). go_to with link travels to one; ' +
        'get_view share_url is the link of the view now.',
    }
  }

  // set_time: a value in a named time system (time-systems.js). In london and
  // moglob an instant gives the sun at the view's place and the look from the
  // sun's elevation; a lighting name stays a look (instant null).
  function viewPlace() {
    const { target } = pose()
    const g = docklandsFrame().toGeodetic(target)
    return { lon: round(g.lon, 5), lat: round(g.lat, 5) }
  }
  function setTime(args) {
    const w = world()
    if (!w) refuse('No world is open.')
    const sys = args.time_system
    const lower = String(args.time).trim().toLowerCase()
    if (titan()) {
      if (sys === 'iso8601')
        refuse(
          'Drift City is on Titan: iso8601 gives the sun of a place on Earth. Use time_system titan-utc (the same ISO 8601 ' +
            'instant, on Titan), or a lighting name: day, dusk, night or snow.',
        )
      if (sys && sys !== 'lighting' && sys !== 'titan-utc') {
        if (TIME_SYSTEMS[sys]?.missing) refuse('time_system ' + sys + ' is known, but ' + TIME_SYSTEMS[sys].missing + '.')
        refuse('Drift City takes titan-utc or lighting, not ' + sys + '.')
      }
      if (sys === 'lighting' || (!sys && TIMES.includes(lower))) {
        if (!TIMES.includes(lower)) refuse('Drift City takes a lighting name: day, dusk, night or snow.')
        return titan().call('set_time', { time: lower })
      }
      let t
      try {
        t = readTime(args, { earth: false, titan: true })
      } catch (e) {
        if (e instanceof TimeRefusal) refuse(e.message)
        throw e
      }
      // The Sun of the place under the camera (titanWhere), from Titan's real orbit (titan-time.js).
      const at = tcall('get_view')?.at
      if (!at) refuse('Drift City has not reported where the camera is yet; try again in a moment.')
      const sky = titanSkyAt(t.instant, at.lon, at.lat)
      const { look, why } = lookFromSun(sky.sun_elevation_deg, ['day', 'dusk', 'night'])
      const instant = isoUtc(t.instant)
      titan().call('set_time', { sun_iau: sky.sun, look, instant })
      return {
        time_system: 'titan-utc',
        value: t.value,
        instant,
        place: { crs: 'IAU_2015:60600', lon: round(at.lon, 4), lat: round(at.lat, 4), of: 'the point under the camera' },
        sun_elevation_deg: round(sky.sun_elevation_deg, 2),
        sun_azimuth_deg: round(sky.sun_azimuth_deg, 2),
        saturn_elevation_deg: round(sky.saturn_elevation_deg, 2),
        saturn_azimuth_deg: round(sky.saturn_azimuth_deg, 2),
        local_solar_hour: round(sky.local_solar_hour, 2),
        subsolar: { lat: round(sky.subsolar_lat_deg, 3), lon: round(sky.subsolar_lon_deg, 3) },
        saturn_season_deg: round(sky.saturn_season_deg, 2),
        sun_note:
          'geometric, from Titan\'s IAU 2015 rotation and Saturn\'s mean orbit (titan-time.js); about 0.2 degree for ' +
          '1990-2050; Saturn fixed at the sub-Saturn point (its real libration, up to about 3 degrees, is not modelled)',
        look,
        look_reason: why,
      }
    }
    const g = geo()
    if (!w.setNight) {
      if (sys && TIME_SYSTEMS[sys] && !TIME_SYSTEMS[sys].implemented)
        refuse('time_system ' + sys + ' is known, but ' + TIME_SYSTEMS[sys].missing + '.')
      refuse(
        'This world has no clock and no time of day (it is not a place on Earth with a sun, and has no looks). ' +
          'Docklands (london) and Moglob take ISO 8601 times and the looks day and night.',
      )
    }
    let t
    try {
      t = readTime(args, { earth: !!g, time_zone: g?.time_zone, looks: g?.looks })
    } catch (e) {
      if (e instanceof TimeRefusal) refuse(e.message)
      throw e
    }
    const looks = g?.looks ?? ['day', 'night']
    let clock
    if (t.time_system === 'lighting') {
      if (!looks.includes(t.value))
        refuse('This world shows ' + looks.join(' or ') + ' (not ' + JSON.stringify(t.value) + ').')
      clock = { time_system: 'lighting', value: t.value, instant: null, reason: NO_INSTANT, look: t.value }
    } else {
      const place = viewPlace()
      const sun = solarPosition(t.instant, place.lon, place.lat)
      const { look, why } = lookFromSun(sun.elevation_deg, looks)
      clock = {
        time_system: 'iso8601',
        value: t.value,
        instant: isoUtc(t.instant),
        wall_clock: t.wall_clock,
        time_zone: t.time_zone,
        ...(t.read_as ? { read_as: t.read_as } : {}),
        place: { crs: 'EPSG:4326', ...place, of: 'the looked-at point of the view' },
        sun_elevation_deg: round(sun.elevation_deg, 2),
        sun_azimuth_deg: round(sun.azimuth_deg, 2),
        sun_note: 'geometric elevation (no refraction), NOAA/Meeus solar position, about 0.01 degree',
        look,
        look_reason: why,
      }
      clock.instant_ms = t.instant
    }
    // Globe worlds draw the sun of the instant (sun-sky.js); a lighting name ends it.
    w.sunInstant = clock.instant_ms ?? null
    w.setNight(clock.look === 'night')
    const { instant_ms, ...stored } = clock
    w.clock = stored
    w.placeLayers?.setClock({ time_system: clock.time_system, instant: instant_ms ?? null })
    player().stillFrame = null
    host.onChange?.()
    const out = { ...timeReport() }
    if (w.placeLayers)
      out.place_layers = w.placeLayers.list().map((l) => ({ id: l.id, on: l.on, items: l.items, shown_now: l.shown_now }))
    return out
  }

  // list_sources: the sources of the open world at its view, from the registry
  // (engine/sources.js), so that an agent can give credits in text.
  function listSources() {
    const w = world()
    if (!w) refuse('No world is open.')
    const list = sourcesOf(w)
    return {
      world: w.worldId ?? w.preset?.id ?? null,
      sources: list.map((s) => ({
        id: s.id,
        name: s.name,
        provides: s.provides,
        licence: s.licence?.name ?? 'Licence to be confirmed by the owner',
        licence_url: s.licence?.url ?? null,
        attribution: s.attribution ?? null,
        homepage: s.homepage ?? null,
        ...(s.status?.length ? { status: s.status, note: s.note } : {}),
      })),
      visible_on_screen: visibleCredits(list).map((v) => v.text),
      credit_line: creditStrip(list),
      note: 'When you describe or show this view, give the attribution of each source. The page shows these in its Sources panel (the "i").',
    }
  }

  // list_layers / set_layer: the world's layers (the scene layer panel's ids)
  // and its place layers with status and credits.
  function listLayers() {
    const w = world()
    if (!w) refuse('No world is open.')
    const P = w.placeLayers
    const placeIds = new Set((P?.list() ?? []).map((l) => 'place:' + l.id))
    const scene = [...(w.layers?.keys() ?? [])]
      .filter((id) => !placeIds.has(id))
      .map((id) => ({ id, kind: 'scene', on: [...w.layers.get(id)].some((o) => o.visible !== false) }))
    return {
      layers: [...(P?.list() ?? []), ...scene],
      note: 'set_layer turns one on or off. Place layers carry a status (proposal, historical and others; data only, not drawn as a label in the view) and a credit line; list_sources gives the credits of the view.',
    }
  }
  function setLayer({ id, on }) {
    const w = world()
    if (!w) refuse('No world is open.')
    const P = w.placeLayers
    const pid = id.startsWith('place:') ? id.slice(6) : id
    if (P?.has(pid)) {
      P.set(pid, on)
      player().stillFrame = null
      host.onChange?.()
      return { id: pid, kind: 'place', on, layer: P.list().find((l) => l.id === pid) }
    }
    if (!w.layers?.has(id))
      refuse(
        'Unknown layer ' +
          JSON.stringify(id) +
          '. Layers here: ' +
          (listLayers().layers.map((l) => l.id).join(', ') || 'none') +
          '.',
      )
    w.show(id, on)
    player().stillFrame = null
    host.onChange?.()
    return { id, kind: 'scene', on }
  }

  // What each character has for the select, anatomy, layer and tree tools; id: one character with all that it does now.
  function listCharacters({ id, search, offset = 0, limit = 200 } = {}) {
    const all = everyone()
    if (!host.entities) return all
    const about = (c, full) => {
      const e = entities().find(c.id)
      if (!e) return c
      const { id: _, name: __, ...more } = entities().describe(e, { full })
      return { ...c, ...more }
    }
    if (id != null) {
      const q = id.trim().toLowerCase(), c = all.characters.find((x) => x.id.toLowerCase() === q) ?? all.characters.find((x) => x.name.toLowerCase() === q)
      if (!c) refuse('Unknown character ' + JSON.stringify(id) + '. Characters here: ' + (all.characters.map((x) => x.id).slice(0, 40).join(', ') || 'none') + '.')
      return about(c, true)
    }
    const q = search?.trim().toLowerCase()
    const found = q ? all.characters.filter((c) => c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) : all.characters
    const { note, ...rest } = all
    return {
      ...rest,
      ...(note && !found.length ? { note } : note && all.crowd ? { note } : {}),
      characters: found.slice(offset, offset + limit).map((c) => about(c, false)),
      page: { total: found.length, offset, limit, next: offset + limit < found.length ? offset + limit : null },
      selected: entities().selected()?.id ?? null,
    }
  }
  async function selectCharacter({ id, open = 'none', follow = false }, caller) {
    const c = characters().find((x) => x.id.toLowerCase() === id.trim().toLowerCase() || x.name.toLowerCase() === id.trim().toLowerCase())
    const e = entities().find(id)
    if (!e) refuse((c ? c.name + ' can be steered, but has no anatomy, layers or tree.' : 'Unknown character ' + JSON.stringify(id) + '.') + ' To select here: ' + (entities().list().map((x) => x.id).join(', ') || 'none') + '.')
    if (caller.kind !== 'person' && !cams.holds(caller, 'move_view')) refuse('not-granted: a selection changes what the person sees and needs their grant (move_view). Reading tools and capture_view take a character without it.')
    try {
      return await entities().select(e.id, { open, follow })
    } catch (err) {
      refuse(String(err?.message || err))
    }
  }
  function everyone() {
    const people = world()?.characterSystem
    if (people)
      return {
        characters: inView(characters()).map((c) => (c.at ? locate(c) : c)),
        note: 'Fictional people of the shared character system: role, age, needs, goal, recent memory, home and work place ids. steer_character takes move, look, say, emotion or mood, gesture, goal and action for them.',
        moods: Object.keys(MOODS),
        emotions: EMOTIONS,
        gestures: GESTURES,
        actions: ACTIONS,
        goals: CHARACTER_GOALS,
        // the crowd as a whole: people, levels of detail (near, mid, far, dot, hidden, indoors), CPU ms a frame
        ...(people.stats ? { crowd: people.stats() } : {}),
        ...trafficSummary(),
      }
    if (!world()?.controls && !world()?.traffic && !characters().length) return { characters: [], note: 'No character in this world takes steering.' }
    const chars = inView(characters()).map((c) => (c.at ? locate(c) : c))
    return {
      characters: chars,
      moods: Object.keys(MOODS),
      emotions: EMOTIONS,
      gestures: GESTURES,
      actions: ACTIONS,
      ...trafficSummary(),
    }
  }
  /** An entity with abilities of its own (Ana): engine/ana/entity.js checks and does it. */
  async function steerOwn(own, a, caller) {
    const other = Object.keys(a).filter((k) => !['id', 'emotion', 'mood', 'cue', ...OWN].includes(k) && a[k] != null)
    if (other.length) refuse(own.name + ' does not take ' + other.join(', ') + '.')
    if (own.moves?.(a) && caller.kind !== 'person' && !cams.holds(caller, 'move_view')) refuse('not-granted: another place opens the world again on the person\'s screen and needs their grant (move_view).')
    try {
      const { mood, ...rest } = a
      const done = await own.steer({ ...rest, ...(mood != null ? { emotion: MOODS[mood] } : {}) })
      return { id: own.id, name: own.name, ...done, state: own.state() }
    } catch (e) {
      refuse(String(e?.message || e))
    }
  }
  function trafficSummary() {
    const t = world()?.traffic
    if (!t) return {}
    const s = t.stats()
    return {
      vehicle_goals: VEHICLE_GOALS,
      vehicle_note: 'The eight vehicles nearest the eye are listed (kind vehicle). steer_character sends one: goal place:<id>, rank or wander, lon and lat, east_m and north_m, or action stop (it parks and waits) or wander. A person takes goal hail or hail:<place id> (a cab comes). go_to follow follows a vehicle.',
      traffic: { cars: s.cars, near: s.near, mid: s.mid, far: s.far, not_loaded: s.ghosts, parked: s.parked, at_rank: s.ranked, trips: s.trips, hails: s.hails, fares: s.fares, ms: Math.round(s.ms * 100) / 100 },
    }
  }

  const OWN = ['task', 'place', 'wear', 'expressions', 'expression', 'size', 'settings']
  function steerCharacter(a, caller) {
    const own = entities().find(a.id)?.own
    if (own?.steer) return steerOwn(own, a, caller)
    const wrong = OWN.filter((k) => a[k] != null)
    if (wrong.length) refuse(wrong.join(', ') + ' is not for ' + a.id + ' (list_characters gives what it takes).')
    const traffic = world()?.traffic
    if (traffic?.find(a.id)) {
      const allowed = ['id', 'goal', 'lon', 'lat', 'east_m', 'north_m', 'action', 'duration_s']
      const other = Object.keys(a).filter((k) => !allowed.includes(k) && a[k] != null)
      if (other.length) refuse('A vehicle takes goal, lon and lat, east_m and north_m, or action, not ' + other.join(', ') + '.')
      try {
        return traffic.steer(a.id, a, { places: traffic.places?.() ?? [] })
      } catch (e) {
        refuse(e.message)
      }
    }
    const people = world()?.characterSystem
    // a person hails a cab (the traffic's cabs): hail or hail:<place id>
    if (people?.find(a.id) && typeof a.goal === 'string' && /^hail(:|$)/.test(a.goal)) {
      if (!traffic) refuse('No cabs in this world.')
      try {
        return traffic.hail(a.id, a.goal.slice(5) || null)
      } catch (e) {
        refuse(e.message)
      }
    }
    if (people?.find(a.id)) {
      if (a.cue != null) refuse(a.id + ' takes no cue.')
      if (a.lon != null || a.lat != null || a.east_m != null || a.north_m != null)
        refuse('Goal positions are not supported in Lucid Goose yet; use goal place:<id> or move [x, z].')
      if (a.action && Object.keys(a).some((k) => !['id', 'action'].includes(k))) refuse('action ' + a.action + ' hands control back; send it alone.')
      const packet = { ...a }
      if (a.mood != null) packet.emotion = MOODS[a.mood]
      delete packet.mood
      if (!['move', 'look', 'say', 'emotion', 'gesture', 'goal', 'action'].some((k) => packet[k] != null))
        refuse('Give at least one of mood, emotion, say, gesture, look, move, goal or action.')
      try {
        return people.steer(packet)
      } catch (e) {
        refuse(e.message)
      }
    }
    if (a.goal != null && !world()?.characterSystem) refuse('goal is for the shared characters (list_characters shows who takes it).')
    const controls = world()?.controls
    if (!controls) refuse('No character in this world takes steering. Call list_characters.')
    const ids = controls.list()
    const q = a.id.trim().toLowerCase()
    const id = ids.find((x) => x.toLowerCase() === q) ?? ids.find((x) => name(x).toLowerCase() === q)
    if (!id)
      refuse('Unknown character ' + JSON.stringify(a.id) + '. Characters here: ' + ids.join(', ') + '.')
    if (a.lon != null || a.lat != null || a.east_m != null || a.north_m != null)
      refuse('Goal positions are not supported in Lucid Goose yet; use move [x, z] for a short push.')
    const s = controls.sense(id)
    const can = new Set(s.intents)
    const packet = {}
    const want = (key, value, label = key) => {
      if (!can.has(key))
        refuse(
          name(id) +
            ' does not take ' +
            label +
            '. It takes: ' +
            (s.intents.join(', ') || 'nothing') +
            '.',
        )
      packet[key] = value
    }
    if (a.action === 'stop' || a.action === 'wander') {
      const others = Object.keys(a).filter((k) => !['id', 'action'].includes(k))
      if (others.length) refuse('action ' + a.action + ' hands control back; send it alone.')
      controls.release(id)
      return { id, released: true, status: controls.status(id) }
    }
    if (a.mood != null) want('emotion', MOODS[a.mood], 'a mood')
    if (a.emotion != null) want('emotion', a.emotion)
    if (a.say != null) want('say', a.say)
    if (a.gesture != null) want('gesture', a.gesture)
    if (a.look != null) want('look', a.look)
    if (a.move != null) want('move', a.move)
    if (a.cue != null) {
      const cues = s.cues ?? (s.cue ? [s.cue] : [])
      if (!cues.includes(a.cue))
        refuse(
          name(id) +
            ' takes the cue ' +
            (cues.join(' or ') || 'none') +
            ', not ' +
            JSON.stringify(a.cue) +
            '.',
        )
      want('cue', a.cue)
    }
    if (!Object.keys(packet).length)
      refuse('Give at least one of mood, emotion, say, gesture, look, move, cue or action.')
    const seq = Math.max(seqs.get(id) ?? -1, controls.status(id).seq) + 1
    seqs.set(id, seq)
    const ttlMs = Math.round((a.duration_s ?? 1.5) * 1000)
    const sentAt = Math.floor(controls.now())
    const ok = controls.receive({ agent: id, seq, sentAt, ttlMs, ...packet })
    if (!ok) refuse('The character refused the request (agent-control.js rejected the packet).')
    return { id, name: name(id), sent: packet, duration_s: ttlMs / 1000, status: controls.status(id) }
  }


  // ---------- cameras (cameras.js; docs/cameras-20261214.md): list, create, remove, set, markers
  // A camera as the tools report it: pose in the call's CRS (cam and outCrs set by the caller).
  function cameraOut(e, caller) {
    const why = cams.mayMove(caller, e)
    const out = {
      id: e.id,
      name: e.name,
      owner: e.owner,
      purpose: e.purpose,
      builtin: !!e.builtin,
      active: e.active !== false,
      drawn: e.purpose !== 'look' && e.active !== false,
      follows: e.follows ? { id: e.follows.id, ...(e.follows.offset ? { offset_m: e.follows.offset } : {}) } : null,
      ...(e.stereo ? { stereo: true, views: e.views } : {}),
      ...(e.note ? { note: e.note } : {}),
      yours: e.id === 'person' ? caller.kind === 'person' : e.owner.id === caller.id,
      may_move: !why,
      ...(why ? { why_not: why } : {}),
      marker: cams.markers.on && cams.markerList().includes(e),
    }
    if (!e.object || !e.target || !world() || expedition()) return { ...out, pose: null }
    const before = cam
    cam = e
    try {
      const v = getView()
      out.lens = {
        fov_deg: round(e.object.fov),
        aspect: round(e.object.aspect, 3),
        near: round(e.object.near * (geo() ? 1 / geo().scale : 1), 2),
        far: round(e.object.far * (geo() ? 1 / geo().scale : 1), 1),
      }
      out.pose = { eye: v.eye, target: v.target, heading_deg: v.camera.heading_deg, pitch_deg: v.camera.pitch_deg, range: v.camera.range }
      out.motion = e.motion.status
    } finally {
      cam = before
    }
    return out
  }
  function listCameras(args, caller) {
    cams.update()
    const all = cams.list()
    return {
      ...crsInfo(),
      cameras: all.map((e) => cameraOut(e, caller)),
      your_camera: caller.kind === 'person' ? 'person' : 'look:' + caller.id,
      markers: { ...cams.markers },
      inset: cams.inset()?.id ?? null,
      grants: cams.grants().filter((g) => caller.kind === 'person' || g.caller === caller.id),
      ...(expedition() ? { note: TITAN_CAMERA } : {}),
    }
  }
  function createCamera(args, caller) {
    if (!world()) refuse('No world is open yet.')
    if (expedition()) refuse(TITAN_CAMERA)
    const purpose = args.purpose ?? 'look'
    if (purpose === 'inset' && cams.inset())
      refuse('One inset at a time: camera ' + cams.inset().id + ' is the inset now. remove_camera it or set_camera its purpose to look.')
    let from = camOf()
    if (args.from != null) {
      from = cams.get(args.from)
      if (!from?.object) refuse('Unknown camera ' + JSON.stringify(args.from) + ', or it has no pose now (list_cameras).')
    }
    let e
    try {
      e = cams.create({
        owner: caller,
        name: args.name,
        purpose,
        fov_deg: args.fov_deg,
        from,
        follows: args.follows && args.follows !== 'none' ? args.follows : null,
        offset: args.offset_m ?? null,
      })
    } catch (err) {
      refuse(err.message)
    }
    player().stillFrame = null
    return { ...withCam(e, () => cameraOut(e, caller)), note: 'go_to with camera "' + e.id + '" moves it; describe_view with it reads it.' }
  }
  function removeCamera({ camera }, caller) {
    const e = cams.get(camera)
    if (!e) refuse('Unknown camera ' + JSON.stringify(camera) + ' (list_cameras).')
    if (e.builtin) refuse('Camera ' + e.id + ' is part of the page (' + e.name + '); it cannot be removed.')
    const why = cams.mayMove(caller, e)
    if (why) refuse(why)
    cams.remove(e.id)
    player().stillFrame = null
    return { removed: e.id, note: e.id === 'look:' + caller.id ? 'Your next call makes a new look camera at the person\'s view.' : undefined }
  }
  function setCamera(args, caller) {
    const e = args.camera != null ? cams.get(args.camera) : camOf()
    if (!e) refuse('Unknown camera ' + JSON.stringify(args.camera) + ' (list_cameras).')
    if (e.builtin)
      refuse('Camera ' + e.id + ' (' + e.name + ') is set by the page and the person' + (e.id === 'person' ? '; go_to moves it (with the person\'s grant).' : '.'))
    const why = cams.mayMove(caller, e)
    if (why) refuse(why)
    if (args.purpose === 'inset' && e.purpose !== 'inset' && cams.inset())
      refuse('One inset at a time: camera ' + cams.inset().id + ' is the inset now.')
    if (args.name != null) e.name = args.name.slice(0, 64)
    if (args.purpose != null) e.purpose = args.purpose
    if (args.fov_deg != null) cams.setLens(e, { fov_deg: args.fov_deg })
    if (args.follows != null || args.offset_m != null) {
      if (args.follows === 'none') cams.setFollows(e, null)
      else {
        const id = args.follows ?? e.follows?.id
        if (!id) refuse('offset_m needs follows (a character id from list_characters).')
        try {
          cams.setFollows(e, id, args.offset_m ?? e.follows?.offset ?? null)
        } catch (err) {
          refuse(err.message)
        }
      }
    }
    player().stillFrame = null
    host.onCameras?.()
    return withCam(e, () => cameraOut(e, caller))
  }
  function setCameraMarkers({ on, in_xr }, caller) {
    if (caller.kind !== 'person' && (on === false || in_xr === false))
      refuse('Only the person turns camera markers off: they show where agents look.')
    cams.markers.on = on
    if (in_xr != null) cams.markers.xr = in_xr
    player().stillFrame = null
    host.onCameras?.()
    return { markers: { ...cams.markers }, shown: cams.markerList().map((e) => ({ id: e.id, owner: e.owner.label })) }
  }
  function withCam(entry, fn) {
    const before = cam
    cam = entry
    let r
    try {
      r = fn()
    } catch (e) {
      cam = before
      throw e
    }
    if (r && typeof r.then === 'function')
      return r.finally(() => {
        cam = before
      })
    cam = before
    return r
  }
  // The camera a call uses: `camera` if given, else the caller's own (the
  // person's view for the person; an agent's look camera, made at its first
  // call). Moving the person's view needs the person's grant (move_view).
  const MOVES = new Set(['go_to', 'fly_to', 'gaze_flight', 'stop_flight'])
  function resolveCamera(tool, input, caller) {
    if (!world() || !player()) return cams.person()
    if (expedition()) {
      if (input.camera != null && input.camera !== 'person') refuse(TITAN_CAMERA)
      if (['go_to', 'fly_to', 'gaze_flight'].includes(tool.name) && caller.kind !== 'person' && !cams.holds(caller, 'move_view'))
        refuse(cams.mayMove(caller, cams.person()) + ' ' + TITAN_CAMERA)
      return cams.person()
    }
    let e
    if (input.camera != null) {
      e = cams.get(input.camera)
      if (!e) refuse('Unknown camera ' + JSON.stringify(input.camera) + ' (list_cameras).')
      if (!e.object) refuse('Camera ' + e.id + ' has no pose now: ' + (e.note ?? 'it is not drawn.'))
    } else e = caller.kind === 'person' ? cams.person() : (cams.lookFor(caller) ?? cams.person())
    if (MOVES.has(tool.name) && !(tool.name === 'stop_flight' && e.id === 'person')) {
      const why = cams.mayMove(caller, e)
      if (why) refuse(why)
    }
    if (tool.name === 'go_to' && input.link != null && caller.kind !== 'person' && !cams.holds(caller, 'move_view')) {
      const hash = linkHash(input.link)
      if (!world() || optionsOf(routeNow() ?? '') !== optionsOf(hash))
        refuse('not-granted: a link to another scene changes the person\'s screen and needs their grant (move_view).')
    }
    if (tool.name === 'go_to' && input.world != null && caller.kind !== 'person' && !cams.holds(caller, 'move_view')) {
      const here = worldInfo().id === input.world && !ALIASES[input.world]
      if (!here)
        refuse(
          'not-granted: opening a world changes the person\'s screen and needs their grant (move_view). Your own camera ' +
            'moves in the open world with go_to and camera "look:' + caller.id + '".',
        )
    }
    return e
  }

  const CAMERA = P('string', 'Camera id from list_cameras. Default: your own camera (for an agent its look camera, made at its first call; for the person their view). "person" is the person\'s view.', { minLength: 1, maxLength: 80 })
  // The flight hints of go_to and fly_to (flight.js, docs/flight-20261215.md).
  const HINT = obj({
    place: P('string', 'A place, landmark or character name (find_places)', { minLength: 1, maxLength: 80 }),
    lon: P('number', 'Longitude, WGS 84 degrees (in Moglob on the body shown)', { minimum: -180, maximum: 180 }),
    lat: P('number', 'Latitude, WGS 84 degrees', { minimum: -90, maximum: 90 }),
    height_m: P('number', 'Height of the point, metres (default: the ground there)', { minimum: -500, maximum: 2e9 }),
    point: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'number', minimum: -2e9, maximum: 2e9 }, description: 'A point [x, y, z] in the scene frame' },
    name: P('string', 'A name for it in get_flight (looking_at)', { minLength: 1, maxLength: 80 }),
    alt_m: P('number', 'via only: the eye passes this many metres over the ground there', { minimum: 1, maximum: 2e7 }),
    hold_s: P('number', 'sights only: how long the gaze stays on it, seconds (default 3.4)', { minimum: 0.5, maximum: 30 }),
  })
  const FLIGHT_ARGS = {
    path: P('string', 'The path: scenic (default: rises for a long hop, comes down gently), arc (higher), low (stays low, keeps 15 m clearance), direct (nearly straight)', { enum: ['scenic', 'arc', 'low', 'direct'] }),
    gaze: P('string', 'Where the camera looks on the way: scenic (default: toward the goal, with short glances at notable things near the route), goal (the goal track only), fixed (the destination itself all the way), look (look_at all the way), free (the person\'s drag stays until the end)', { enum: ['scenic', 'goal', 'fixed', 'look', 'free'] }),
    look_at: P('string', 'With gaze look (or alone): a place, landmark or character to look at on the way (find_places)', { minLength: 1, maxLength: 80 }),
    look_at_point: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'number', minimum: -2e9, maximum: 2e9 }, description: 'With gaze look (or alone): a point [x, y, z] in the scene frame to look at on the way' },
    via: { type: 'array', maxItems: 16, items: HINT, description: 'Waypoints the path goes through (corners rounded), each a place or point, with alt_m' },
    sights: { type: 'array', maxItems: 16, items: HINT, description: 'Things to look at on the way: the gaze turns to each (at most 20 degrees off the way) when the eye passes nearest it, for hold_s' },
    speed_m_s: P('number', 'Cruise speed over the ground, metres a second, in place of duration_s (lengthened when it breaks the comfort limits)', { minimum: 1, maximum: 1e8 }),
    clearance_m: P('number', 'Clearance over the ground in the middle of the route, metres (default 30; 15 for low and direct)', { minimum: 2, maximum: 5000 }),
  }
  const tools = [
    {
      name: 'list_worlds',
      readOnly: true,
      description:
        'The worlds of Lucid Goose (Docklands, Moglob, Squibb, Drift City ...) with their ids, routes and which one is open, and the renderer of the page (webgpu, webgl2 or none, and why). go_to with world opens one.',
      inputSchema: obj({}),
      run: listWorlds,
    },
    {
      name: 'list_places',
      readOnly: true,
      description:
        'Every scene of Lucid Goose as a place of the multiverse: Earth places (WGS 84 lon and lat), Titan places (IAU_2015:60600, longitude east), and pocket places (no real position; each with its host world where it has one), Lucid artworks included. Each has its route and a deep link; go_to with link travels there. The map of all places is #multiverse.',
      inputSchema: obj({ body: P('string', 'Only the places of one body (earth-1: the mirrored Earth)', { enum: ['earth', 'earth-1', 'titan', 'pocket'] }) }),
      run: (args) => listPlaces(args),
    },
    {
      name: 'get_view',
      readOnly: true,
      description:
        'The view of a camera (your own by default; camera "person" is the person\'s view; list_cameras): world, viewpoint, camera id, owner and purpose, eye and target, true heading, pitch, field of view, range, the character the camera follows, the time (time system, value, instant in UTC or null with the reason, sun elevation and azimuth, look), camera motion and the renderer (webgpu, webgl2 or none, with the reason and what a fallback leaves out). Positions are WGS 84 lon and lat by default in geo-referenced worlds; crs selects British National Grid (EPSG:27700) or the scene frame (local). Worlds with no geo reference report world units (local). share_url (and share_hash) is the deep link of the view: go_to with link opens it again.',
      inputSchema: obj({ crs: P('string', 'Coordinate system of the positions in the result: EPSG:4326 (WGS 84 lon and lat, the default), EPSG:27700 (British National Grid easting and northing) or local (the scene frame). Aliases: wgs84, bng, osgb36.', { minLength: 1, maxLength: 40 }), camera: CAMERA }),
      run: (args) => withCrs(args, () => getView(args)),
    },
    {
      name: 'describe_view',
      readOnly: true,
      description:
        'Describe what a camera sees (your own by default, with no drawing: the view frustum, the knowledge graph and the height grid; camera "person" is the person\'s view): a short paragraph (text), the named landmarks and characters inside the camera view with distance and direction, characters out of view, place layer items with their status (proposal, historical, fictional ...) and whether the clock shows them, layers and the time (time system, instant, sun, look). In Docklands and Moglob also the named buildings (tallest first, with height, OpenStreetMap and Wikidata ids), places, water and roads in view from the knowledge graph, with occlusion by the drawn buildings and the ground (knowledge.occlusion), the hidden ones counted, and the credits of the data. Pins and characters: a view test with no occlusion.',
      inputSchema: obj({
        maxItems: P('integer', 'Things named in the paragraph (default 8)', { minimum: 1, maximum: 50 }),
        crs: P('string', 'Coordinate system of the positions in the result: EPSG:4326 (WGS 84 lon and lat, the default), EPSG:27700 (British National Grid easting and northing) or local (the scene frame). Aliases: wgs84, bng, osgb36.', { minLength: 1, maxLength: 40 }),
        camera: CAMERA,
      }),
      run: (args) => withCrs(args, () => describeView(args)),
    },
    {
      name: 'find_places',
      readOnly: true,
      description:
        'Search worlds, the viewpoints of the open world, its landmarks and its characters by name, and in Docklands and Moglob the knowledge graph (buildings, places, water, roads with OpenStreetMap and Wikidata ids); returns names, kinds and positions for go_to.',
      inputSchema: obj(
        {
          query: P('string', 'Two or more letters', { minLength: 2, maxLength: 80 }),
          limit: P('integer', 'At most this many (default 10)', { minimum: 1, maximum: 50 }),
          crs: P('string', 'Coordinate system of the positions in the result: EPSG:4326 (WGS 84 lon and lat, the default), EPSG:27700 (British National Grid easting and northing) or local (the scene frame). Aliases: wgs84, bng, osgb36.', { minLength: 1, maxLength: 40 }),
        },
        ['query'],
      ),
      run: (args) => withCrs(args, () => findPlaces(args)),
    },
    {
      name: 'features_at',
      readOnly: true,
      description:
        'What is at a point (Moglob\'s tool): the drawn building there (name, kind, OpenStreetMap id, Wikidata id, height, levels, the drawn footprint or cell tile row; building.night: the floors, floor height and use its night windows are drawn with, and the source of each, data or typed default), water or park, the road beside it, the ground height and the nearest named places, with the credits of the data. The point: lon and lat (WGS 84), easting and northing (British National Grid), point [x, y, z] (scene frame, crs local), or nothing for the centre of the view. Docklands and Moglob only.',
      inputSchema: obj({
        lon: P('number', 'Longitude, WGS 84 degrees (give with lat)', { minimum: -180, maximum: 180 }),
        lat: P('number', 'Latitude, WGS 84 degrees (give with lon)', { minimum: -90, maximum: 90 }),
        easting: P('number', 'British National Grid easting, metres (EPSG:27700; give with northing)', { minimum: 0, maximum: 700000 }),
        northing: P('number', 'British National Grid northing, metres (EPSG:27700; give with easting)', { minimum: 0, maximum: 1300000 }),
        point: {
          type: 'array',
          minItems: 3,
          maxItems: 3,
          items: { type: 'number', minimum: -1e6, maximum: 1e6 },
          description: 'A point [x, y, z] in the scene frame (crs local: metres east, up, south from One Canada Square)',
        },
        crs: P('string', 'Coordinate system of the positions in the result: EPSG:4326 (WGS 84 lon and lat, the default), EPSG:27700 (British National Grid easting and northing) or local (the scene frame). Aliases: wgs84, bng, osgb36.', { minLength: 1, maxLength: 40 }),
        camera: CAMERA,
      }),
      run: (args) => withCrs(args, () => featuresAt(args)),
    },
    {
      name: 'go_to',
      readOnly: false,
      description:
        'Move a camera (your own by default; an agent moves the person\'s view, camera "person", or opens a world only with the person\'s grant move_view). Open a world (ids from list_worlds), and/or move the camera to a named view, a place (landmark or character), a WGS 84 point (lon and lat) or a British National Grid point (easting and northing) in geo-referenced worlds, or a scene-frame point. The camera flies on the shared flight path (at least duration_s seconds, default 3; lengthened when a shorter flight would break the comfort limits: the result gives the real duration_s) with the flight hints of fly_to (path, gaze, look_at, via, sights, speed_m_s). The person may drag to look round on the way; a tap, a wheel, a key or stop_flight stops it. animate false, a reduced-motion preference or a headset makes it a jump. Refused while the camera follows a character.',
      inputSchema: obj({
        world: P('string', 'World id from list_worlds (or crumble, patrol, fox, gull)', {
          minLength: 1,
          maxLength: 40,
        }),
        view: P(
          'string',
          'A viewpoint label from get_view (for example Aerial, Skyline, River, Street)',
          { minLength: 1, maxLength: 40 },
        ),
        place: P('string', 'A landmark, character, building, place or road name (find_places)', {
          minLength: 1,
          maxLength: 80,
        }),
        lon: P('number', 'Longitude, WGS84 degrees (geo-referenced worlds)', {
          minimum: -180,
          maximum: 180,
        }),
        body: P('string', 'In Moglob: the Earth to show, earth or earth-1 (Earth -1: east and west flipped, the same data seen in a mirror). lon, lat and heading_deg are in that body. Goes alone or with a position.', { enum: ['earth', 'earth-1'] }),
        lat: P('number', 'Latitude, WGS84 degrees (geo-referenced worlds)', {
          minimum: -90,
          maximum: 90,
        }),
        easting: P('number', 'British National Grid easting, metres (EPSG:27700; give with northing)', {
          minimum: 0,
          maximum: 700000,
        }),
        northing: P('number', 'British National Grid northing, metres (EPSG:27700; give with easting)', {
          minimum: 0,
          maximum: 1300000,
        }),
        crs: P('string', 'Coordinate system of the positions in the result: EPSG:4326 (WGS 84 lon and lat, the default), EPSG:27700 (British National Grid easting and northing) or local (the scene frame). Aliases: wgs84, bng, osgb36.', { minLength: 1, maxLength: 40 }),
        height_m: P('number', 'Height of the looked-at point above ODN, metres (default 4)', {
          minimum: -50,
          maximum: 2000,
        }),
        point: {
          type: 'array',
          minItems: 3,
          maxItems: 3,
          items: { type: 'number', minimum: -2.5e7, maximum: 2.5e7 },
          description: 'Looked-at point [x, y, z] in the scene frame (crs local: metres east, up, south from the scene origin; world units where not geo-referenced)',
        },
        range_m: P(
          'number',
          'Distance from the eye to the point (metres where geo-referenced, else world units; up to 50,000, or 25,000,000 m in Moglob)',
          { minimum: 0.5, maximum: 2.5e7 },
        ),
        alt_m: P('number', 'Eye height above the point, metres, used when range_m is absent (up to 30,000; in Moglob up to 20,000,000: orbit, the whole Earth in view)', {
          minimum: 0.5,
          maximum: 2e7,
        }),
        heading_deg: P(
          'number',
          'View direction, degrees clockwise from true north (world -z where not geo-referenced)',
          { minimum: -360, maximum: 360 },
        ),
        pitch_deg: P('number', 'Look-down angle, degrees (5 to 89)', { minimum: 5, maximum: 89 }),
        duration_s: P('number', 'Length of the flight, seconds (0 to 60, default 3; 0 is a jump). A minimum: lengthened when shorter would break the comfort limits; the result gives the real duration_s', {
          minimum: 0,
          maximum: 60,
        }),
        animate: P('boolean', 'false for a jump'),
        ...FLIGHT_ARGS,
        follow: P('string', 'A character id or name (list_characters) for the person\'s view to follow (it frames it first unless a destination is given), or none to stop', { minLength: 1, maxLength: 64 }),
        part: P('string', 'With place or follow and a character: one part of it. Ana: whole, above, trunk, face, voice (mouth and throat from her left side), hands, feet. Others: a part id or name from get_anatomy', { minLength: 1, maxLength: 64 }),
        link: P('string', 'A deep link (get_view share_url or share_hash, list_places link): #<route>?view=&place=&lon=&lat=&point=&range=&heading=&pitch=&time=&follow=&params=. Opens the scene if needed, then places the camera (or frames the place), the time, the follow and the Lucid parameters. Goes alone.', { minLength: 1, maxLength: 2000 }),
        camera: CAMERA,
      }),
      run: (args) => withCrs(args, (set) => goToTool(args, set)),
    },
    {
      name: 'fly_to',
      readOnly: false,
      description:
        'Fly a camera to a place, a point or a view with the shared flight system: the path is planned once with bounded acceleration and jerk, keeps clear of the ground and the buildings, rises for a long hop (globe-scale on Earth and Titan) and comes down gently; the gaze is a separate layer (default "subtly scenic": toward the goal, with short glances at notable things near the route, back on the goal before arrival). Arguments as go_to (place, lon and lat, easting and northing, point, view; range_m or alt_m, heading_deg, pitch_deg for the arrival) plus duration_s (default: the flight\'s own comfortable pace) or speed_m_s, path, gaze, look_at, via and sights. The person may drag to look round on the way and the flight goes on; a tap stops it. get_flight reads progress, gaze_flight turns the view mid-flight, stop_flight stops. Needs the grant move_view for the person\'s view.',
      inputSchema: obj({
        place: P('string', 'A landmark, character, building, place or road name (find_places)', { minLength: 1, maxLength: 80 }),
        view: P('string', 'A viewpoint label from get_view', { minLength: 1, maxLength: 40 }),
        lon: P('number', 'Longitude, WGS84 degrees', { minimum: -180, maximum: 180 }),
        lat: P('number', 'Latitude, WGS84 degrees', { minimum: -90, maximum: 90 }),
        easting: P('number', 'British National Grid easting, metres (EPSG:27700)', { minimum: 0, maximum: 700000 }),
        northing: P('number', 'British National Grid northing, metres (EPSG:27700)', { minimum: 0, maximum: 1300000 }),
        point: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'number', minimum: -2.5e7, maximum: 2.5e7 }, description: 'Looked-at point [x, y, z] in the scene frame' },
        height_m: P('number', 'Height of the looked-at point, metres (default: the ground there)', { minimum: -50, maximum: 2000 }),
        body: P('string', 'In Moglob: earth or earth-1', { enum: ['earth', 'earth-1'] }),
        crs: P('string', 'Coordinate system of the positions in the result (EPSG:4326, EPSG:27700, local)', { minLength: 1, maxLength: 40 }),
        range_m: P('number', 'Arrival: eye to point, metres', { minimum: 0.5, maximum: 2.5e7 }),
        alt_m: P('number', 'Arrival: eye height above the point, metres, when range_m is absent', { minimum: 0.5, maximum: 2e7 }),
        heading_deg: P('number', 'Arrival: view direction, degrees clockwise from true north', { minimum: -360, maximum: 360 }),
        pitch_deg: P('number', 'Arrival: look-down angle, degrees (5 to 89)', { minimum: 5, maximum: 89 }),
        duration_s: P('number', 'Length of the flight, seconds (default: the flight\'s own pace; lengthened when shorter would break the comfort limits)', { minimum: 0, maximum: 600 }),
        ...FLIGHT_ARGS,
        camera: CAMERA,
      }),
      run: (args) => withCrs(args, (set) => goTo({ ...args, fly: true }, set)),
    },
    {
      name: 'get_flight',
      readOnly: true,
      description: 'The flight of a camera now (your own, or the one given): status (moving, arrived, stopped, interrupted, replaced, idle), t_s and duration_s, progress 0 to 1, path style, gaze mode, what the gaze looks at (looking_at), whether the person is looking round, the eye\'s height, the highest point of the path, the distance over the ground.',
      inputSchema: obj({ camera: CAMERA }),
      run: () => {
        const e = camOf()
        // the person's flight may be one a world drives itself (Drift City's trips: player.flight)
        // (the last flight of the world open now: a flight of a world left behind is not this world's, and Drift
        // City's trips are not glides of these tools; get_flight once reported the Stromboli flight's height at
        // the end of a Titan to Saturn flight)
        const here = world()
        const f =
          e.motion.flight ??
          (e.id === 'person' ? (player()?.flight ?? here?.lastFlight) : null) ??
          (lastFlight?.camera === e.id && lastFlight.world === here ? lastFlight.run : null)
        return f ? { camera: e.id, ...f.state() } : { camera: e.id, status: e.motion.status === 'moving' ? 'moving' : 'idle' }
      },
    },
    {
      name: 'gaze_flight',
      readOnly: false,
      description: 'Turn the view of a camera in flight without changing its path: look at a place or point for hold_s seconds (then the gaze goes back on its own limits), set the gaze mode, or release (back to the flight\'s gaze). Refused when the camera is not flying.',
      inputSchema: obj({
        place: P('string', 'A place, landmark or character to look at', { minLength: 1, maxLength: 80 }),
        lon: P('number', 'Longitude of a point to look at, WGS84 degrees', { minimum: -180, maximum: 180 }),
        lat: P('number', 'Latitude, WGS84 degrees', { minimum: -90, maximum: 90 }),
        height_m: P('number', 'Height of that point, metres', { minimum: -500, maximum: 2e9 }),
        point: { type: 'array', minItems: 3, maxItems: 3, items: { type: 'number', minimum: -2e9, maximum: 2e9 }, description: 'A point [x, y, z] in the scene frame' },
        hold_s: P('number', 'How long to look, seconds (default 5)', { minimum: 0.5, maximum: 60 }),
        mode: P('string', 'Set the gaze mode instead (scenic, goal, fixed, free)', { enum: ['scenic', 'goal', 'fixed', 'free'] }),
        release: P('boolean', 'true: back to the flight\'s own gaze now'),
        camera: CAMERA,
      }),
      run: async (args) => {
        const e = camOf()
        const f = e.motion.flight ?? (e.id === 'person' ? player()?.flight : null)
        if (!f) refuse('Camera ' + e.id + ' is not flying (fly_to or go_to first; get_flight reads its state).')
        if (args.release) f.setGaze(null)
        else if (args.mode) f.setMode(args.mode)
        else {
          const p = await hintPoint(args, 'gaze_flight')
          f.setGaze({ point: p.at }, args.hold_s ?? 5, p.name ?? args.place ?? 'agent')
        }
        return { camera: e.id, ...f.state() }
      },
    },
    {
      name: 'stop_flight',
      readOnly: false,
      description: 'Stop a flight (go_to, fly_to) where the camera is now (your own camera, or the one given; anyone may stop the person\'s).',
      inputSchema: obj({ camera: CAMERA }),
      run: () => stopMotion('stopped'),
    },
    {
      name: 'set_time',
      readOnly: false,
      description:
        'Set the world clock with a value in a named time system. In Docklands and Moglob (time_system iso8601, the default there): an ISO 8601 time with Z or an offset, a wall-clock time of the place without an offset (Europe/London), or "now"; the result gives the instant (UTC), the sun elevation and azimuth at the looked-at point and the look it chose (night when the sun is more than 6 degrees below the horizon). A lighting name (day, night; dusk and snow in Drift City) is a look, not an instant (instant null). Place layers are shown or hidden by their time interval. geologic, titan-utc, titan-settler and narrative are known names but refused with the data or story clock they lack. Drift City takes lighting names only.',
      inputSchema: obj(
        {
          time: P(
            'string',
            'An ISO 8601 time (2026-12-14T15:30Z, 2026-12-14T15:30+01:00), a wall-clock time of the place (2026-12-14T15:30), now, or a lighting name (day, dusk, night, snow)',
            { minLength: 1, maxLength: 64 },
          ),
          time_system: P('string', 'The time system of time: iso8601 (default in Earth worlds), lighting (default for a lighting name), geologic, titan-utc, titan-settler or narrative', {
            enum: Object.keys(TIME_SYSTEMS),
          }),
          time_zone: P('string', 'Read a time without an offset in this zone (IANA name such as Europe/London, UTC, or UTC+2); default: the zone of the place', {
            minLength: 1,
            maxLength: 64,
          }),
        },
        ['time'],
      ),
      run: setTime,
    },
    {
      name: 'control_scene',
      readOnly: false,
      description:
        'Control a placed scene that has controls of its own (the rooftop stand on One Canada Square: scene rooftop-stand). With only scene, it lists the controls and the scene\'s state (read it first). start true: Squibb attacks now (false pauses); paused; aggression 0..1 (how close Squibb presses, how soon he comes back); camera (wide, chase, low, crumble, free: the person keeps the camera after they move it); time (as set_time). The scene must be loaded: go_to its link (list_places) or come within 1.2 km.',
      inputSchema: obj(
        {
          scene: P('string', 'The placed scene id (rooftop-stand)', { minLength: 1, maxLength: 64 }),
          start: P('boolean', 'true: the attacks start now; false: pause'),
          paused: P('boolean', 'Pause or resume the scene'),
          aggression: P('number', 'How hard Squibb presses, 0..1', { minimum: 0, maximum: 1 }),
          gulls: P('number', 'The flock size (applies when the scene is built again)', { minimum: 4, maximum: 60 }),
          camera: P('string', 'The scene camera view', { enum: ['wide', 'chase', 'low', 'crumble', 'free'] }),
          time: P('string', 'An ISO 8601 time or now (the world clock, as set_time)', { minLength: 1, maxLength: 64 }),
        },
        ['scene'],
      ),
      run(args) {
        const placed = world()?.moglob?.placed
        if (!placed) refuse('This world has no placed scenes (#moglob has them).')
        const listed = placed.controls(args.scene)
        if (!listed) refuse('Scene ' + args.scene + ' is not loaded or has no controls. go_to its link (list_places) first.')
        const { scene, time, ...rest } = args
        const out = {}
        if (time != null) out.time = setTime({ time })
        if (Object.keys(rest).length) Object.assign(out, placed.control(scene, rest))
        else Object.assign(out, listed)
        return out
      },
    },
    {
      name: 'get_story_vars',
      readOnly: true,
      description:
        'The story variables of the page (the state a FINK story shares with the world): name and value (a boolean, number or text). Gated places read them: the wizard battle at Canary Wharf shows only while ready_for_wizards is true. Kept across scene changes; the achievements and gates (story-world.js GOOSE_KEEPS) are also kept between visits: in this browser when the page is opened on its own, by the foafos shell (pod or its store) in a world frame (docs/pod-achievements-20261216.md).',
      inputSchema: obj({}),
      run: () => ({ vars: storyVars.all() }),
    },
    {
      name: 'set_story_var',
      readOnly: false,
      description:
        'Set one story variable of the page (what a FINK story does when its variable changes). Gates and event triggers of placed scenes read it at once: ready_for_wizards true shows the wizard battle at Canary Wharf to the person near it. value is text: true and false are booleans, a number is a number, anything else is text. remove true deletes the variable. A deep link carries booleans and numbers as vars=<name>:<value>.',
      inputSchema: obj(
        {
          name: P('string', 'The variable name (an ink variable name: a letter or _, then letters, digits or _)', { minLength: 1, maxLength: 64 }),
          value: P('string', 'The value: true, false, a number, or text (200 characters or fewer)', { maxLength: 200 }),
          remove: P('boolean', 'true: delete the variable (value is not given)'),
        },
        ['name'],
      ),
      run({ name, value, remove }) {
        if (remove) {
          if (value != null) refuse('remove goes without value.')
          return { removed: storyVars.remove(name), vars: storyVars.all() }
        }
        if (value == null) refuse('Give value (true, false, a number or text), or remove true.')
        try {
          storyVars.set(name, parseStoryValue(value))
        } catch (e) {
          refuse(String(e.message))
        }
        return { vars: storyVars.all() }
      },
    },
    {
      name: 'cross_gateway',
      readOnly: false,
      description:
        "Cross between Earth and Earth -1 (the mirrored Earth: east and west swapped) through the gateway, Parkie 17 at the cab rank by One Canada Square: the person's view fades to dark, the other Earth is there when it fades back (no camera motion; the same spot, mirrored), and Parkie says a line. Moglob only. The gate is open when no story runs; while a FINK story runs it is shut until the story sets parkie_gate. The glitch of Earth -1 shows for about a minute after each crossing. Tapping Parkie and its card's Cross button do the same; the One Earth story's # goose.body: tag does too.",
      inputSchema: obj({
        to: P('string', 'earth or earth-1 (default: the other one)', { enum: ['earth', 'earth-1'] }),
      }),
      async run({ to } = {}) {
        const w = world()
        if (!w?.cross) refuse('The gateway is in Moglob (world moglob): open it first (go_to with world moglob).')
        try {
          const body = await w.cross(to ?? (w.body === 'earth-1' ? 'earth' : 'earth-1'), { by: 'tool' })
          return { body, ...getView() }
        } catch (e) {
          refuse(String(e?.message || e))
        }
      },
    },
    {
      name: 'list_layers',
      readOnly: true,
      description:
        'The layers of the open world with their ids and on/off state: place layers (proposals, historical or fictional places and others, as KML or a JSON-LD or Moglob model manifest) with their status, note, credit line, licence and how many items the clock shows now; then the scene layers.',
      inputSchema: obj({}),
      run: listLayers,
    },
    {
      name: 'list_sources',
      readOnly: true,
      description:
        'The sources of the open world at its current view (data, models, terrain, sounds): name, what each provides here, licence and its URL, the attribution text to give, the source page, and the status of place layers (proposal and others). Use it to credit the sources when you describe or share the view.',
      inputSchema: obj({}),
      run: listSources,
    },
    {
      name: 'set_layer',
      readOnly: false,
      description: 'Turn one layer on or off (ids from list_layers).',
      inputSchema: obj(
        {
          id: P('string', 'Layer id from list_layers', { minLength: 1, maxLength: 80 }),
          on: P('boolean', 'true for on'),
        },
        ['id', 'on'],
      ),
      run: setLayer,
    },
    {
      name: 'list_characters',
      readOnly: true,
      description:
        'The characters of the open world (Ana, Crumble, Bramble, Squibb, foxes, gulls, swifts, and the fictional people of the shared character system, as in #london?chars=150): id, name, state, accepted intents and cues, position, distance and direction, whether in view, and whether a tool steers it now; for people also role, age, needs, goal, recent memory and home and work place ids. Also selected, and what each has for the other tools: anatomy (get_anatomy), layers (get_person_layers, set_person_layer), tree (now, select: after select_character, load: at the first lucid_ tool, or null), camera_parts (go_to and capture_view with part).',
      inputSchema: obj({
        id: P('string', 'One character by id or name: then also its state (Ana: task, place, clothes, expressions, cues, settings with their values)', { minLength: 1, maxLength: 64 }),
        search: P('string', 'Only characters with this text in the id or name', { maxLength: 64 }),
        offset: P('integer', 'First character to give (default 0)', { minimum: 0 }),
        limit: P('integer', 'The most characters to give (default 200)', { minimum: 1, maximum: 500 }),
      }),
      run: (args) => withCrs(args, () => listCharacters(args)),
    },
    {
      name: 'select_character',
      readOnly: false,
      description:
        'Select a character of the open world, as a person does with a long press on it. The tree tools (lucid_get_model, lucid_list_slots, lucid_set_slot ...) then work on it, if it has a tree here. open: anatomy (the Anatomy sheet; the same sheet for every character), layers (the layer list of a person, else the Anatomy sheet), nodes (the node editor; the tree tools wait while it is open), values (the live values), close (closes these), none (default). follow: true moves the view to it and follows it. Changes what the person sees, so an agent needs the move_view grant. Returns the character with what it has and its state.',
      inputSchema: obj(
        {
          id: P('string', 'Character id or name (list_characters)', { minLength: 1, maxLength: 64 }),
          open: P('string', 'What to open', { enum: ['none', 'anatomy', 'layers', 'nodes', 'values', 'close'] }),
          follow: P('boolean', 'The view goes to it and follows it'),
        },
        ['id'],
      ),
      run: selectCharacter,
    },
    {
      name: 'steer_character',
      readOnly: false,
      description:
        'Steer one character for a short while (duration_s, default 1.5 s, at most 5 s); then it goes back to its own behaviour. Any of: a mood or emotion, a line to say (at most 256 characters), a gesture, look [x, y] or move [x, z] in -1..1, its cue (stomp, rustle, swoop, spar, grapple; a Parkie: whack, wave, block, grumble), a goal (the shared characters only: home, work, eat, browse, sit, wander, wait, talk:<id>, follow:<id>, place:<place id>, hail or hail:<place id> for a cab; it lasts until done, at most a few minutes), or action stop/wander to hand it back at once. A vehicle (a self-driving car or cab, kind vehicle) takes goal place:<id>, rank or wander, lon and lat, east_m and north_m, or action stop or wander; it keeps that goal until it gets there. Ana takes other things, and they stay: task, place, wear, expressions (held, each 0 to 1), expression with size (a short one), emotion (a short expression), settings, cue (list_characters with id ana gives the values). Each character takes only some of these (list_characters).',
      inputSchema: obj(
        {
          id: P('string', 'Character id or name (list_characters)', { minLength: 1, maxLength: 64 }),
          mood: P('string', 'Mood (Moglob names)', { enum: Object.keys(MOODS) }),
          emotion: P('string', 'Emotion', { enum: EMOTIONS }),
          say: P('string', 'A line to say, at most 256 characters', { minLength: 1, maxLength: 256 }),
          gesture: P('string', 'Gesture', { enum: GESTURES }),
          look: axes('Gaze [x, y], right and up positive, each -1..1'),
          move: axes('Steering push [x, z], each -1..1'),
          cue: P('string', 'The character’s own cue: stomp, rustle, swoop, spar, grapple, whack, wave, block, grumble, or one that list_characters gives', { minLength: 1, maxLength: 32 }),
          task: P('string', 'Ana: a task', { minLength: 1, maxLength: 32 }),
          place: P('string', 'Ana: a place; the world opens again there, which needs the move_view grant', { minLength: 1, maxLength: 32 }),
          wear: { type: 'object', description: 'Ana: garments, for example { shirt: "linen", trousers: "jeans" }' },
          expressions: { type: 'object', description: 'Ana: held expressions with amounts, for example { Smile: 0.6, "Worried brows": 0.3 }; 0 takes one away, the others stay' },
          expression: P('string', 'Ana: one short expression, half a second', { minLength: 1, maxLength: 32 }),
          size: P('number', 'Ana: the strength of the short expression (default 1)', { minimum: 0, maximum: 1 }),
          settings: { type: 'object', description: 'Ana: settings of the task by id' },
          action: P('string', 'stop or wander: hand control back now', { enum: ACTIONS }),
          goal: P('string', 'A goal for a person of the shared characters: ' + CHARACTER_GOALS.join(', '), { minLength: 1, maxLength: 80 }),
          lon: P('number', 'A vehicle: drive to this longitude (with lat)'),
          lat: P('number', 'A vehicle: drive to this latitude (with lon)'),
          east_m: P('number', 'A vehicle: drive to this many metres east of where it is'),
          north_m: P('number', 'A vehicle: drive to this many metres north of where it is'),
          duration_s: P('number', 'How long the steering lasts, 0.05 to 5 seconds (default 1.5)', {
            minimum: 0.05,
            maximum: 5,
          }),
        },
        ['id'],
      ),
      run: steerCharacter,
    },
    {
      name: 'list_cameras',
      readOnly: true,
      description:
        'The cameras in the world: the person\'s view, the headset (two eyes as one stereo camera, during XR), the characters\' follow cameras (Crumble, Squibb, wildlife; each drives the screen only when the person picks it), and the cameras of agents, stories and installations. Each with id, name, owner, purpose (view, look, inset), lens, pose (eye and target in the selected crs, heading, pitch, range), what it follows, its motion, and whether you may move it. Also your own camera id, the markers setting and the grants you hold.',
      inputSchema: obj({ crs: P('string', 'Coordinate system of the poses: EPSG:4326 (default), EPSG:27700 or local', { minLength: 1, maxLength: 40 }) }),
      run: (args, caller) => withCrs(args, () => listCameras(args, caller)),
    },
    {
      name: 'create_camera',
      readOnly: false,
      description:
        'Make a camera of your own, at the pose of your camera (or of camera `from`). purpose look (default): nothing is drawn; describe_view, get_view and features_at read it. purpose inset: a small picture-in-picture of it on the person\'s screen, at a low size and rate under the memory governor, one at a time, off in XR. follows: a character id (list_characters) that the camera keeps in view, from offset_m. At most 4 cameras for each owner. go_to with camera moves it; it never moves the person\'s view.',
      inputSchema: obj({
        name: P('string', 'A name for the camera (shown with its marker)', { minLength: 1, maxLength: 64 }),
        purpose: P('string', 'look (no drawing) or inset (picture-in-picture)', { enum: CREATABLE }),
        fov_deg: P('number', 'Vertical field of view, degrees (10 to 120)', { minimum: 10, maximum: 120 }),
        follows: P('string', 'A character id or name to follow (list_characters), or none', { minLength: 1, maxLength: 64 }),
        offset_m: {
          type: 'array',
          minItems: 3,
          maxItems: 3,
          items: { type: 'number', minimum: -5000, maximum: 5000 },
          description: 'Eye offset from the followed character [x, y, z]: metres east, up, south (world units where not geo-referenced); default [0, 40, 80] m',
        },
        from: P('string', 'Copy the pose of this camera id (default: your own camera)', { minLength: 1, maxLength: 80 }),
        crs: P('string', 'Coordinate system of the pose in the result', { minLength: 1, maxLength: 40 }),
      }),
      run: (args, caller) => withCrs(args, () => createCamera(args, caller)),
    },
    {
      name: 'remove_camera',
      readOnly: false,
      description: 'Remove a camera you made (or, for the person, any camera made by a tool). The page\'s cameras (the person\'s view, the headset, the characters\' cameras) stay.',
      inputSchema: obj({ camera: P('string', 'Camera id from list_cameras', { minLength: 1, maxLength: 80 }) }, ['camera']),
      run: (args, caller) => removeCamera(args, caller),
    },
    {
      name: 'set_camera',
      readOnly: false,
      description:
        'Change a camera you made: name, purpose (look or inset), field of view, the character it follows (follows none to stop) and the offset. The pose changes with go_to and camera. The person\'s view and the page\'s cameras are not set here.',
      inputSchema: obj({
        camera: P('string', 'Camera id (default: your own camera)', { minLength: 1, maxLength: 80 }),
        name: P('string', 'A new name', { minLength: 1, maxLength: 64 }),
        purpose: P('string', 'look or inset', { enum: CREATABLE }),
        fov_deg: P('number', 'Vertical field of view, degrees (10 to 120)', { minimum: 10, maximum: 120 }),
        follows: P('string', 'A character id or name (list_characters), or none to stop following', { minLength: 1, maxLength: 64 }),
        offset_m: {
          type: 'array',
          minItems: 3,
          maxItems: 3,
          items: { type: 'number', minimum: -5000, maximum: 5000 },
          description: 'Eye offset from the followed character [x, y, z]: metres east, up, south',
        },
        crs: P('string', 'Coordinate system of the pose in the result', { minLength: 1, maxLength: 40 }),
      }),
      run: (args, caller) => withCrs(args, () => setCamera(args, caller)),
    },
    {
      name: 'set_camera_markers',
      readOnly: false,
      description:
        'Show or hide the markers of the cameras made by agents, stories and installations: a small frustum glyph in the world where each camera is, pointing where it looks, with its owner\'s name. Off in XR unless in_xr is true. An agent may turn markers on; only the person turns them off. Same as ?cammarkers=1 in the address.',
      inputSchema: obj({ on: P('boolean', 'true to show'), in_xr: P('boolean', 'also show them in a headset (default false)') }, ['on']),
      run: (args, caller) => setCameraMarkers(args, caller),
    },
  ]

  async function call(toolName, args = {}, caller = PERSON) {
    if (!caller || !['person', 'agent', 'story', 'installation'].includes(caller.kind)) throw new Error('Unknown caller.')
    // Drift City's own tools, by their WebMCP names (titan_get_view ...): the same surface, delegated.
    if (String(toolName).startsWith('titan_')) {
      const api = titan()
      if (!api) throw new Refusal(toolName + ' works in Drift City only (go_to with world expedition).')
      const name = toolName.slice(6)
      const spec = api.tools?.find((t) => t.name === name)
      if (api.tools && !spec) throw new Error('Unknown tool ' + toolName + '.')
      const problem = spec?.inputSchema ? checkArgs(spec.inputSchema, args ?? {}) : null
      if (problem) throw new Refusal(problem)
      if (['go_to', 'fly_to', 'start_tour'].includes(name) && caller.kind !== 'person' && !cams.holds(caller, 'move_view'))
        throw new Refusal(cams.mayMove(caller, cams.person()) + ' ' + TITAN_CAMERA)
      return api.call(name, args ?? {})
    }
    const tool = tools.find((t) => t.name === toolName)
    if (!tool)
      throw new Error('Unknown tool ' + toolName + '. Tools: ' + tools.map((t) => t.name).join(', '))
    const input = args ?? {}
    const problem = checkArgs(tool.inputSchema, input)
    if (problem) throw new Refusal(problem)
    if (!tool.readOnly && !world() && tool.name !== 'go_to') throw new Refusal('No world is open yet.')
    cams.update()
    let entry
    try {
      entry = resolveCamera(tool, input, caller)
    } catch (e) {
      if (e instanceof Refusal) throw e
      throw new Refusal(String(e?.message || e))
    }
    return withCam(entry, () => tool.run(input, caller))
  }
  let sessions = 0
  /** A tool session for one agent: its own caller id and its own look camera. */
  function session(label = 'Agent') {
    const caller = agentCaller('agent-' + ++sessions, label)
    return { caller, call: (name, args) => call(name, args, caller) }
  }

  // Manual input wins over a glide.
  // A pointer does not: during a flight a drag looks round and a tap stops it (navigation.js).
  const canvas = host.player?.canvas
  canvas?.addEventListener?.('wheel', interrupt, { passive: true })
  globalThis.addEventListener?.('keydown', interrupt)

  return {
    version: WORLD_API_VERSION,
    tools: tools.map(({ name, description, inputSchema, readOnly }) => ({
      name,
      description,
      inputSchema,
      readOnly,
    })),
    call,
    session,
    /** Apply the share keys of a route hash to the open world, as the person (once per world and hash). */
    applyLink: (hash) => withCam(cams.person(), () => withCrs({}, () => applyLinkOnce(hash))),
    cameras: cams,
    /** Fly the person's view to eye, target (world units) on the shared flight system (navigation.js: a double
     *  tap). spec: duration_s, style, gaze, ... (flight-run.js flyCamera). -> the run, or null for a jump. */
    fly: (eye, target, spec = {}) => withCam(cams.person(), () => glide(eye, target, spec.duration_s ?? null, spec)),
    PERSON,
    BROWSER_AGENT,
    motion,
    dispose() {
      stopMotion('stopped')
      canvas?.removeEventListener?.('wheel', interrupt)
      globalThis.removeEventListener?.('keydown', interrupt)
    },
  }
}

/** WebMCP execute() wrapper: a result object, or isError with a plain refusal. */
export function webmcpTool(api, t, signal) {
  return {
    name: t.name,
    description: t.description + ' (Lucid Goose world tools ' + WORLD_API_VERSION + ')',
    inputSchema: t.inputSchema,
    annotations: { readOnlyHint: t.readOnly, title: t.name.replace(/_/g, ' ') },
    async execute(input) {
      if (signal?.aborted) return failure('The world tools are disconnected.')
      try {
        // A WebMCP caller is a browser agent: its own look camera; the person's view needs their grant.
        return result(await api.call(t.name, input ?? {}, BROWSER_AGENT))
      } catch (e) {
        return failure(String(e?.message || e))
      }
    },
  }
}

/**
 * Drift City's tools as WebMCP tools named titan_<name> (titan_get_view,
 * titan_go_to ...), executed through the world tools' call() so that they
 * share its argument check, refusals and result form. `api` is the world tools
 * (worldTools), `titanTools` the city's tool list (world.expedition.api.tools).
 */
export function titanWebmcpTools(api, titanTools, signal) {
  return titanTools.map((t) => ({
    name: 'titan_' + t.name,
    description: t.description + ' (Drift City on Titan; positions in IAU_2015:60600)',
    inputSchema: t.inputSchema,
    annotations: { readOnlyHint: !!t.readOnly, title: ('titan ' + t.name).replace(/_/g, ' ') },
    async execute(input) {
      if (signal?.aborted) return failure('Drift City has closed.')
      try {
        return result(await api.call('titan_' + t.name, input ?? {}, BROWSER_AGENT))
      } catch (e) {
        return failure(String(e?.message || e))
      }
    },
  }))
}
/** Register Drift City's titan_* tools where the browser has WebMCP; dispose() removes them. */
export function installTitanTools(api, titanTools, context) {
  return registerTools((signal) => titanWebmcpTools(api, titanTools, signal), context)
}

/** Build the tools and register them where the browser has WebMCP. */
export function installWorldTools(host, context) {
  const api = worldTools(host)
  const webmcp = registerTools((signal) => api.tools.map((t) => webmcpTool(api, t, signal)), context)
  return { ...api, webmcp }
}
