// Night windows from data about each building: its floors and floor height,
// its use (per building, and a shop podium on the ground floor), and how many
// of its rooms are lit at the local time of day and day of week of the world's
// instant. The shaders (gpu-mesh.js buildingNight, gpu-facade.js
// ldnNightWindows) draw floor bands at the real floor heights and light them
// by these shares. Sources, coverage and what is still a default:
// docs/night-windows-data-20261215.md.

/** Use codes, shared with the shaders (gpu-mesh.js, gpu-facade.js). */
export const USE = Object.freeze({
  unknown: 0,
  residential: 1,
  office: 2,
  hotel: 3,
  retail: 4,
  parking: 5,
  industrial: 6,
  civic: 7,
  hospital: 8,
  none: 9, // a structure with no rooms to light: roof, canopy, bridge, viaduct, shaft
})
export const USE_NAMES = Object.freeze(Object.keys(USE))
/** Code bit: the ground floor is a shop or café (OSM shop or amenity on or in the outline). */
export const PODIUM = 16

// OpenStreetMap building=* values (https://wiki.openstreetmap.org/wiki/Key:building) to a use.
const TYPES = {
  residential: [
    'house', 'apartments', 'residential', 'terrace', 'semidetached_house', 'detached', 'bungalow', 'houseboat',
    'dormitory', 'flats', 'terraced_house', 'cabin', 'hut', 'barracks', 'farm', 'static_caravan',
  ],
  office: ['office', 'commercial', 'government', 'bank'],
  hotel: ['hotel', 'hostel', 'motel'],
  retail: ['retail', 'supermarket', 'shop', 'kiosk', 'pub', 'restaurant', 'mall'],
  parking: ['parking', 'garage', 'garages', 'carport', 'multi-storey_car_park'],
  industrial: [
    'industrial', 'warehouse', 'service', 'shed', 'storage_tank', 'manufacture', 'data_center',
    'container', 'transformer_tower', 'hangar', 'greenhouse', 'farm_auxiliary', 'boathouse', 'barn', 'conservatory',
  ],
  civic: [
    'school', 'college', 'university', 'public', 'civic', 'kindergarten', 'library', 'museum', 'train_station',
    'transportation', 'station', 'church', 'chapel', 'cathedral', 'mosque', 'temple', 'synagogue', 'religious',
    'sports_centre', 'sports_hall', 'pavilion', 'castle', 'community_centre', 'fire_station', 'townhall', 'grandstand',
    'stadium', 'police', 'courthouse',
  ],
  hospital: ['hospital', 'clinic'],
  none: [
    'roof', 'bridge', 'viaduct', 'air_shaft', 'tunnel_shaft', 'ship', 'stairway', 'elevator', 'column', 'tower',
    'ruins', 'tent', 'guardhouse', 'construction', // building=construction: not yet built, no rooms lit
  ],
}
const TYPE_USE = new Map()
for (const [use, list] of Object.entries(TYPES)) for (const t of list) TYPE_USE.set(t, USE[use])

/**
 * The use of a building from its OSM building=* value (a building:part's
 * "part:<type>" counts as <type>; "yes" and unknown values give unknown).
 */
export function useOfType(type) {
  if (!type) return USE.unknown
  const t = String(type).toLowerCase().replace(/^part:/, '')
  return TYPE_USE.get(t) ?? USE.unknown
}

/** Typed floor-to-floor heights (metres) where the data give no floor count. */
export const FLOOR_HEIGHT = Object.freeze({
  [USE.unknown]: 3.3,
  [USE.residential]: 3.05,
  [USE.office]: 4.0,
  [USE.hotel]: 3.15,
  [USE.retail]: 4.5,
  [USE.parking]: 3.0,
  [USE.industrial]: 6.0,
  [USE.civic]: 4.2,
  [USE.hospital]: 4.0,
  [USE.none]: 4.0,
})
/** Floor-to-floor heights the data may give before a floor count is not believed (metres). */
export const STOREY_RANGE = Object.freeze([2.4, 6.5])

/** A floor count tag ("12", "12;14", "3.5") as a number, else null. */
export function parseLevels(v) {
  if (v == null) return null
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 && v < 300 ? v : null
  const s = String(v).trim()
  const m = /^(\d+(?:\.\d+)?)(?:\s*[-;]\s*(\d+(?:\.\d+)?))?$/.exec(s)
  if (!m) return null
  const a = Number(m[1]),
    b = m[2] != null ? Number(m[2]) : a
  const n = Math.max(a, b)
  return n > 0 && n < 300 ? n : null
}

/**
 * Floors and floor height of one building.
 *   height: walls from the foot (metres; the top minus the base of a part)
 *   levels: a floor count from data (OSM building:levels, Wikidata P1101), or null
 *   use:    a USE code (picks the typed floor height)
 * Returns { floors, floorHeight, from }: from 'data' when the count is believed
 * (floor height within STOREY_RANGE), else 'typed' (height / typed floor height).
 */
export function floorsOf({ height, levels = null, use = USE.unknown }) {
  const h = Math.max(1, Number(height) || 0)
  const n = parseLevels(levels)
  if (n) {
    const fh = h / Math.round(n)
    if (fh >= STOREY_RANGE[0] && fh <= STOREY_RANGE[1]) return { floors: Math.round(n), floorHeight: fh, from: 'data' }
  }
  const typed = FLOOR_HEIGHT[use] ?? FLOOR_HEIGHT[USE.unknown]
  const floors = Math.max(1, Math.round(h / typed))
  return { floors, floorHeight: h / floors, from: 'typed' }
}

/** A stable seed in 0..1023 for a building from a string or number key (FNV-1a). */
export function seedOf(key) {
  const s = String(key)
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h ^= h >>> 15
  return (h >>> 0) & 1023
}

/**
 * The per-building record the mesh shader reads (gpu-mesh.js buildingNight),
 * four integers so it fits a Uint16 attribute:
 *   [floors, floor height in cm, (base + 100 m) in dm, code + 32 x seed]
 * code = use + PODIUM (16) for a shop ground floor; seed 0..1023.
 */
export function nightRecord({ floors, floorHeight, base = 0, use = USE.unknown, podium = false, seed = 0 }) {
  const code = (use & 15) | (podium ? PODIUM : 0)
  return [
    Math.max(1, Math.min(65535, Math.round(floors))),
    Math.max(1, Math.min(65535, Math.round(floorHeight * 100))),
    Math.max(0, Math.min(65535, Math.round((base + 100) * 10))),
    code + 32 * (seed & 1023),
  ]
}

/** Inverse of nightRecord (tests, tools). */
export function decodeRecord([floors, cm, dm, w]) {
  const code = w & 31
  return { floors, floorHeight: cm / 100, base: dm / 10 - 100, use: code & 15, podium: !!(code & PODIUM), seed: w >> 5 }
}

// ---------- occupancy by use over the local time of day and day of week
// Lit share by local hour (0 to 23; linear between hours). Homes, offices,
// hotels and shops are Moglob's nightClock tables (londat docklands/materials.js
// NT, set against the owner's photos of 3 October 2026; shape from UK time-use
// surveys and office occupancy, offices keep about a fifth of their floors lit
// all night). Civic (schools, colleges, stations, churches), industrial and the
// constant shares of car parks and hospitals are added here [estimate].
export const SHARES = Object.freeze({
  home: [.17, .11, .07, .05, .04, .06, .14, .26, .22, .12, .10, .10, .10, .10, .10, .11, .16, .27, .37, .43, .45, .42, .36, .26],
  office: [.22, .20, .20, .20, .20, .22, .30, .45, .70, .85, .86, .86, .86, .86, .86, .85, .82, .78, .66, .52, .42, .35, .30, .26],
  hotel: [.30, .20, .12, .08, .07, .10, .22, .38, .30, .15, .12, .12, .12, .12, .15, .20, .28, .36, .44, .52, .55, .54, .48, .40],
  shop: [.22, .20, .20, .20, .20, .22, .30, .55, .85, .95, .95, .95, .95, .95, .95, .95, .95, .95, .93, .85, .72, .58, .45, .32],
  civic: [.05, .05, .05, .05, .05, .05, .08, .25, .60, .75, .78, .78, .78, .78, .76, .70, .55, .40, .30, .25, .18, .12, .08, .06],
  industrial: [.10, .10, .10, .10, .10, .12, .25, .40, .45, .45, .45, .45, .45, .45, .45, .42, .35, .25, .18, .14, .12, .11, .10, .10],
})
/** Car parks are lit all night; hospital wards and corridors too [estimate]. */
export const STEADY = Object.freeze({ parking: 0.85, hospital: 0.62 })

const atHour = (T, x) => {
  x = ((x % 24) + 24) % 24
  const i = Math.floor(x),
    f = x - i
  return T[i] + (T[(i + 1) % 24] - T[i]) * f
}

const FMT = new Map()
function formatter(tz) {
  if (!FMT.has(tz))
    FMT.set(
      tz,
      new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }),
    )
  return FMT.get(tz)
}
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Local hour (fractional) and day of week (0 Monday .. 6 Sunday) of an instant (ms UTC) in a time zone. */
export function localClock(ms, tz = 'Europe/London') {
  const parts = Object.fromEntries(formatter(tz).formatToParts(new Date(ms)).map((p) => [p.type, p.value]))
  return { hour: Number(parts.hour) + Number(parts.minute) / 60, dow: DAYS.indexOf(parts.weekday) }
}

/**
 * Lit shares by use at a local hour and day of week (Moglob's nightClock rules:
 * the small hours belong to the evening before; Friday and Saturday nights run
 * later; weekend offices stay mostly dark; Sunday shops close early).
 * Returns { home, office, hotel, shop, civic, industrial, parking, hospital, weekend, hour, dow }.
 */
export function sharesAt(hour, dow) {
  const nightDow = hour < 5 ? (dow + 6) % 7 : dow
  const lateNight = nightDow === 4 || nightDow === 5
  const weekend = dow >= 5
  let home = atHour(SHARES.home, hour),
    office = atHour(SHARES.office, hour),
    hotel = atHour(SHARES.hotel, hour),
    shop = atHour(SHARES.shop, hour),
    civic = atHour(SHARES.civic, hour),
    industrial = atHour(SHARES.industrial, hour)
  if (lateNight && (hour >= 21 || hour < 3)) home = Math.min(0.6, home * 1.15)
  if (weekend && hour >= 6 && hour < 9) home *= 0.6
  if (weekend) office = Math.max(0.15, office * 0.75)
  else if (dow === 4 && hour >= 17) office *= 0.8
  if (dow === 6 && hour >= 17) shop *= 0.6
  if (weekend) civic *= 0.45
  if (weekend) industrial *= 0.6
  return { home, office, hotel, shop, civic, industrial, ...STEADY, weekend, hour, dow }
}

/** The instant the windows show when the world has none (no set_time): a Wednesday at 22:00 in London (Moglob's default). */
export const DEFAULT_INSTANT = Date.UTC(2026, 11, 16, 22, 0)

/** Lit share of one use from sharesAt's result; unknown uses mix homes and offices by height (metres). */
export function shareOf(use, s, height = 0) {
  switch (use) {
    case USE.residential:
      return s.home
    case USE.office:
      return s.office
    case USE.hotel:
      return s.hotel
    case USE.retail:
      return s.shop
    case USE.parking:
      return s.parking
    case USE.industrial:
      return s.industrial
    case USE.civic:
      return s.civic
    case USE.hospital:
      return s.hospital
    case USE.none:
      return 0
    default: {
      const t = Math.min(1, Math.max(0, (height - 30) / 30))
      return s.home + (s.office - s.home) * t * t * (3 - 2 * t)
    }
  }
}

let cached = { key: NaN, tz: '', value: null }
/**
 * The window clock of a world for the shaders: six floats, the lit shares of
 * homes, offices, hotels (draw.glow.xyz) and civic, industrial, shops
 * (draw.haze.xyz; glow.w is the clear coat) at the world's instant (world.sunInstant, else
 * DEFAULT_INSTANT) in its time zone (world.timeZone, else Europe/London).
 * Cached per minute of that instant.
 */
export function windowClock(world) {
  const ms = world?.sunInstant ?? DEFAULT_INSTANT
  const tz = world?.timeZone ?? 'Europe/London'
  const key = Math.floor(ms / 60000)
  if (cached.key === key && cached.tz === tz) return cached.value
  const { hour, dow } = localClock(ms, tz)
  const s = sharesAt(hour, dow)
  const value = { ...s, ms, tz, gpu: new Float32Array([s.home, s.office, s.hotel, s.civic, s.industrial, s.shop]) }
  cached = { key, tz, value }
  return value
}

// ---------- the per-building table of the Docklands model (public/london/night-use.json,
// scripts/build-night-use.mjs): per area.js row one base-36 digit, use + 10 for a
// shop ground floor; two digits of floors (00: none) and one digit of their source.

/** Decode night-use.json into lookups by area.js row and by map.json row. */
export function nightTable(doc) {
  if (!doc?.use) return null
  const n = doc.use.length
  const types = doc.types ?? []
  const at = (i) => {
    if (!(i >= 0 && i < n)) return null
    const c = parseInt(doc.use[i], 36)
    const lv = parseInt(doc.levels.slice(2 * i, 2 * i + 2), 36)
    const t = parseInt(doc.type.slice(2 * i, 2 * i + 2), 36)
    return {
      use: c % 10,
      podium: c >= 10,
      levels: lv || null,
      levelsFrom: doc.levels_from?.[doc.lsrc[i]] ?? null,
      type: types[t] ?? null,
      row: i,
    }
  }
  return {
    count: n,
    at,
    map: (j) => at(doc.map?.[j] ?? -1),
    doc,
  }
}

const r2 = (x) => Math.round(x * 100) / 100
const useFrom = (use, type) =>
  use === USE.unknown
    ? 'no use in the data: lit as homes below 30 m and offices above 60 m, mixed between (typed default)'
    : type
      ? 'OpenStreetMap building=' + type + ' (via londat building-keys.json)'
      : 'data'

/** The world tools' night facts (features_at, describe_view) from what the shaders draw. */
export function nightFacts({ floors, floorHeight, use = USE.unknown, podium = false, floorsFrom, useFrom: from, type = null }) {
  return {
    floors,
    floor_height_m: r2(floorHeight),
    use: USE_NAMES[use] ?? 'unknown',
    shop_ground_floor: !!podium,
    floors_from: floorsFrom,
    use_from: from ?? useFrom(use, type),
    ...(podium ? { shop_from: 'an OpenStreetMap shop or amenity on or in the outline (via londat materials.json)' } : {}),
  }
}

/**
 * Night facts of a building that a world tool found under a point
 * (kg-world.js drawnAt): the London world's map.json rows, the #moglob gap
 * rows, and Moglob cell boxes. ground: metres at the point. Null otherwise.
 */
export function drawnNight(world, drawn, ground) {
  const L = world?.londonMap
  const key = drawn?.key ?? ''
  if (key.startsWith('london-map:')) {
    const d = L?.night?.drawn?.[Number(key.slice(11))]
    return d ? nightFacts(d) : null
  }
  if (key.startsWith('london-gap:')) {
    const g = L?.gap?.find((x) => x.key === key)
    if (!g) return null
    const r = L?.night?.at(g.row)
    const use = r?.use ?? USE.unknown
    const f = floorsOf({ height: g.h - g.floor, levels: r?.levels, use })
    return nightFacts({
      floors: f.floors,
      floorHeight: f.floorHeight,
      use,
      podium: r?.podium,
      type: r?.type,
      floorsFrom: f.from === 'data' ? r.levelsFrom : 'typed default (' + FLOOR_HEIGHT[use] + ' m a floor for ' + USE_NAMES[use] + ')',
    })
  }
  if (drawn?.source === 'cell' && Number.isFinite(drawn.top_m) && Number.isFinite(ground)) {
    // The shader's rule for a compact box (gpu-mesh.js): the cells' storey_m, 3 m; no use in the tiles.
    const h = Math.max(1, drawn.top_m - ground)
    const box = String(drawn.unnamed ?? '').includes('box')
    const floors = box ? Math.max(1, Math.round(h / 3)) : Math.max(1, Math.floor(h / 3.75))
    return nightFacts({
      floors,
      floorHeight: box ? h / floors : 3.75,
      floorsFrom: box
        ? "the cell's height over the cells' 3 m storey: the building's own floor count where Moglob took the height from OSM building:levels or Overture num_floors, else a typed default"
        : 'typed default (3.75 m floors counted from the frame, not the foot): the tiles give an outline no per-building record',
      useFrom: 'no use in the cell tiles: lit as homes below 30 m and offices above 60 m (typed default)',
    })
  }
  return null
}
