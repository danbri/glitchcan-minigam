// The multiverse: every scene of Lucid Goose as a place, with no DOM (Node tests run it).
// Earth places carry WGS 84 lon and lat (EPSG:4326), Titan places IAU_2015:60600 lon
// (east) and lat; scenes with no real place are pocket places, each with the host world
// its portal would stand in where it has one. The map view (multiverse-map.js, route
// #multiverse) and the world tools' list_places read this list. Design:
// docs/multiverse-20261215.md.

import { PLACED, gateOpen, placedAt, placedBodies, placedLink } from './engine/placed-scenes.js'
import { storyVars } from './engine/story-vars.js'
import { TITAN_DESTINATIONS } from './worlds/titan-sites.js'
import { SPACE_PLACES } from './worlds/titan-space.js'
import TITAN_PLACES from './worlds/titan-places.json' with { type: 'json' }
import { STORY_PLACES } from './engine/story-world.js'

export const MAP_ROUTE = 'multiverse'

/** The bodies of the map. radius_km is the real mean radius; the map draws them not to scale. */
export const BODIES = Object.freeze({
  earth: { id: 'earth', name: 'Earth', crs: 'EPSG:4326', radius_km: 6371, centre: { lon: -18, lat: 48 } },
  // Earth -1: the mirrored Earth (crs.js BODIES), drawn as Earth's mirror image beside it.
  'earth-1': { id: 'earth-1', name: 'Earth -1', crs: 'EPSG:4326', radius_km: 6371, centre: { lon: 18, lat: 48 }, mirror_of: 'earth' },
  titan: { id: 'titan', name: 'Titan', crs: 'IAU_2015:60600', radius_km: 2574.7, centre: { lon: 46, lat: 52 } },
  pocket: { id: 'pocket', name: 'Pocket places', crs: 'local', radius_km: null, centre: null },
})

/** Sites: one marker each on the map. lon and lat in the CRS of the body. */
export const SITES = Object.freeze({
  'canary-wharf': { name: 'Canary Wharf', body: 'earth', lon: -0.0195, lat: 51.5049 },
  // Scenes placed in the one Earth of #moglob (engine/placed-scenes.js): no scene load, streamed in near them.
  'greenland-dock': { name: 'Greenland Dock', body: 'earth', lon: -0.03756, lat: 51.49499 },
  'hampstead-heath': { name: 'Hampstead Heath', body: 'earth', lon: -0.1645, lat: 51.5733, approximate: true },
  stromboli: { name: 'Stromboli', body: 'earth', lon: 15.211, lat: 38.7937, approximate: true },
  'drift-city': { name: 'Drift City', body: 'titan', lon: 42, lat: 58 },
  'aster-vale': { name: 'Aster Vale', body: 'titan', lon: -17, lat: -67 },
  'kraken-mare': { name: 'Kraken Mare', body: 'titan', lon: 50, lat: 68 },
  'lucid-gallery': { name: 'Lucid gallery', body: 'pocket' },
  // The whole body from orbit: a marker above each disc.
  'earth-orbit': { name: 'Earth from orbit', body: 'earth', orbit: true, lon: -0.0195, lat: 51.5049 },
  // Canary Wharf on Earth -1 is at 0.0195 E (longitude negated).
  'canary-wharf-1': { name: 'Canary Wharf, Earth -1', body: 'earth-1', lon: 0.0195, lat: 51.5049 },
  'hampstead-heath-1': { name: 'Hampstead Heath, Earth -1', body: 'earth-1', lon: 0.1658, lat: 51.5615, approximate: true },
  // Squibb's home of fire is on Earth -1 (section 0h): Stromboli at 15.211 W there.
  'stromboli-1': { name: 'Stromboli, Earth -1', body: 'earth-1', lon: -15.211, lat: 38.7937, approximate: true },
  'titan-orbit': { name: 'Titan from orbit', body: 'titan', orbit: true, lon: 42, lat: 58 },
  // Saturn and its moons (worlds/titan-space.js): out in space beside Titan's disc; Saturn stands over 0 N 0 E
  'saturn-system': { name: 'Saturn system', body: 'titan', orbit: true, lon: 0, lat: 0, dx: 150, dy: 120 },
  // Drift's destinations (worlds/titan-sites.js): its landscape drawn from the destination's own anchor in #titancity
  ...Object.fromEntries(TITAN_DESTINATIONS.map((d) => ['titan-' + d.id, { name: d.name, body: 'titan', lon: d.lon, lat: d.lat }])),
})
/** The site of a place on the other Earth: Earth -1's sites are Earth's with "-1" (canary-wharf-1, stromboli-1). */
const siteOn = (site, body) => (body === 'earth-1' ? (site.endsWith('-1') ? site : site + '-1') : site.replace(/-1$/, ''))
// Views from orbit: the globe camera reaches 20,000 km over Earth (Moglob) and 10,000 km over Titan (Drift City).
// Earth -1 (the mirrored Earth): Moglob with body=earth-1; lon, lat and heading are Earth -1's.
const MIRRORED = [
  { id: 'moglob@earth-1', name: 'Canary Wharf, Earth -1', place: 'The mirrored Earth', world: 'moglob', site: 'canary-wharf-1', link: '#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25' },
]
const ORBITS = [
  { id: 'moglob@orbit', name: 'Earth from 20,000 km', place: 'Moglob globe', world: 'moglob', site: 'earth-orbit', link: '#moglob?view=aerial&lon=-0.0195&lat=51.5049&alt=20000000&pitch=89' },
  { id: 'titancity@orbit', name: 'Titan from 5,000 km', place: 'Over Drift City', world: 'titancity', site: 'titan-orbit', link: '#titancity?lon=42&lat=58&alt=5000000' },
]

// Where each world and route is. Titan longitudes: drift-city/src/titan.js gives them west
// (Drift City 318 W, Kraken Mare 310 W): east = 360 - west.
const WHERE = {
  thames: { site: 'canary-wharf', note: 'Tidal river and skyline · WebGPU' },
  ana: { site: 'hampstead-heath-1', note: 'Ana stands, steps and catches her balance · WebGPU' },
  orchard: { site: 'hampstead-heath-1', note: 'Ana’s apple harvest · WebGPU' },
  orchid: { site: 'drift-city', note: 'Orchid Walk · WebGPU' },
  atlas: { site: 'aster-vale', note: 'Titan terrain · WebGPU' },
  moglob: { site: 'canary-wharf', note: 'The globe: street to orbit' },
  london: { site: 'canary-wharf' },
  rookstorm: { site: 'canary-wharf' },
  crumble: { site: 'canary-wharf', name: 'Crumble', place: 'Jubilee Park' },
  fox: { site: 'canary-wharf', name: 'Red fox', place: 'Jubilee Park' },
  gull: { site: 'canary-wharf', name: 'Herring gull', place: 'Jubilee Park' },
  titancity: { site: 'drift-city' },
  expedition: { site: 'drift-city', note: 'Drift City in its own renderer (WebGPU)' },
  titan: { site: 'kraken-mare' },
  drift: { site: 'kraken-mare', note: 'Position nominal: on the shore of Kraken Mare' },
  // Pocket places: the host is the world whose portal leads there (design, not yet built in the worlds).
  dragon: { pocket: true, host: 'moglob', place: 'Cinder Rift' },
  donkey: { pocket: true, host: 'crumble' },
  rig: { pocket: true, host: null },
  frontier: { pocket: true, host: null },
  splats: { pocket: true, host: null },
  loris: { pocket: true, host: null, note: 'Slow lorises at night, on the shared tetrapod' },
}
// Routes that open a world under another name (main.js navigate()): listed as their own places. (#patrol is the
// placed scene squibb-patrol of #moglob now: listed with the placed scenes.)
const ROUTES = ['crumble', 'fox', 'gull']

/**
 * Every place: { id, name, place, body, crs, site, site_name, lon, lat, approximate,
 * route, link, host, kind ('world', 'route' or 'artwork'), group, note }.
 * worlds: [{ id, name, place }] (worlds/index.js); lucid: the Lucid catalogue
 * ([{ slug, title, category }], catalog.js); lucidLink(entry): the route hash of an artwork.
 */
export function multiversePlaces(worlds = [], lucid = [], lucidLink = (e) => '#lucid/' + e.slug, vars = storyVars.map) {
  const places = []
  const add = (id, base, kind) => {
    const w = WHERE[id] ?? { pocket: true, host: null }
    const site = w.site ? SITES[w.site] : null
    const body = site ? site.body : 'pocket'
    places.push({
      id,
      name: w.name ?? base.name ?? id,
      place: w.place ?? base.place ?? null,
      body,
      crs: BODIES[body].crs,
      site: w.site ?? 'pocket:' + id,
      site_name: site?.name ?? w.name ?? base.name ?? id,
      ...(site?.lon != null ? { lon: site.lon, lat: site.lat } : {}),
      ...(site?.approximate || /nominal/i.test(w.note ?? '') ? { approximate: true } : {}),
      route: id,
      link: '#' + id,
      ...(body === 'pocket' ? { host: w.host ?? null } : {}),
      kind,
      ...(w.note ? { note: w.note } : {}),
    })
  }
  for (const w of worlds) add(w.id, w, 'world')
  for (const r of ROUTES) if (!places.some((p) => p.id === r)) add(r, {}, 'route')
  for (const o of [...ORBITS, ...MIRRORED]) {
    if (!worlds.some((w) => w.id === o.world)) continue
    const site = SITES[o.site]
    places.push({
      id: o.id,
      name: o.name,
      place: o.place,
      body: site.body,
      crs: BODIES[site.body].crs,
      site: o.site,
      site_name: site.name,
      lon: site.lon,
      lat: site.lat,
      route: o.world,
      link: o.link,
      kind: site.body === 'earth-1' ? 'mirror' : 'view',
    })
  }
  // Drift's destinations on Titan: views of #titancity, each at its own site (place=<id> builds its landscape).
  if (worlds.some((w) => w.id === 'titancity'))
    for (const d of TITAN_DESTINATIONS)
      places.push({
        id: 'titancity@' + d.id,
        name: d.name,
        place: 'Titan',
        body: 'titan',
        crs: BODIES.titan.crs,
        site: 'titan-' + d.id,
        site_name: d.name,
        lon: d.lon,
        lat: d.lat,
        route: 'titancity',
        link: '#titancity?place=' + d.id,
        kind: 'view',
        note: d.note,
      })
  // Drift's space destinations (titan-space.js): the Saturn system, inside the rings, Saturn's cloud tops, seven moons
  if (worlds.some((w) => w.id === 'titancity'))
    for (const p of SPACE_PLACES)
      places.push({
        id: 'titancity@' + p.id,
        name: p.name,
        place: 'Saturn system',
        body: 'titan',
        crs: BODIES.titan.crs,
        site: 'saturn-system',
        site_name: SITES['saturn-system'].name,
        lon: 0,
        lat: 0,
        route: 'titancity',
        link: '#titancity?place=' + p.id,
        kind: 'view',
        note: p.note,
      })
  // Drift City's addresses (titan-places.json; Drift's city map and its places list): views of #titancity at the
  // city's site, each at its own point (story-world.js gives each its lon, lat on the sphere)
  if (worlds.some((w) => w.id === 'titancity'))
    for (const p of TITAN_PLACES) {
      const at = STORY_PLACES.find((s) => s.id === p.id && s.body === 'titan')?.at
      places.push({
        id: 'titancity@' + p.id,
        name: p.name,
        place: 'Drift City',
        body: 'titan',
        crs: BODIES.titan.crs,
        site: 'drift-city',
        site_name: SITES['drift-city'].name,
        lon: at.lon,
        lat: at.lat,
        route: 'titancity',
        link: '#titancity?place=' + p.id,
        kind: p.room ? 'room' : 'view',
        note: p.blurb,
      })
    }
  // Placed scenes: content at a real place in #moglob, reached by its link (a free view at the anchor).
  if (worlds.some((w) => w.id === 'moglob'))
    for (const p of PLACED) {
      // A gated place is listed only for those ready to see it (its story variable holds).
      if (!gateOpen(p, vars)) continue
      // One row on each body the scene is on (section 0h: the patrol is on both Earths); the scene's own body first.
      for (const body of placedBodies(p)) {
        const id = body === p.body ? p.site : siteOn(p.site, body)
        const site = SITES[id]
        const link = placedLink(p, { body })
        places.push({
          id: 'placed/' + p.id + (body === p.body ? '' : '@' + body),
          name: p.name,
          place: p.place,
          body: site.body,
          crs: BODIES[site.body].crs,
          site: id,
          site_name: site.name,
          ...placedAt(p, body),
          ...(p.approximate ? { approximate: true } : {}),
          route: 'moglob',
          link,
          kind: 'placed',
          ...(p.gate ? { gate: p.gate.var } : {}),
          // the events a person or an agent asks for (a fox matchup, Crumble and the fox pack): each with its link
          ...(p.events.some((e) => e.manual)
            ? { events: p.events.filter((e) => e.manual).map((e) => ({ id: e.id, name: e.name, link: link + '&event=' + p.id + '.' + e.id })) }
            : {}),
          note: 'Placed in #moglob' + (body === 'earth-1' ? ' on Earth -1' : '') + ', streamed in within ' + p.radius_m.enter + ' m' + (p.gate ? ', while ' + p.gate.var + ' holds' : '') + '; ' + p.source,
        })
      }
    }
  for (const e of lucid) {
    const link = lucidLink(e)
    places.push({
      id: 'lucid/' + e.slug,
      name: e.title,
      place: e.category ?? null,
      body: 'pocket',
      crs: 'local',
      site: 'lucid-gallery',
      site_name: SITES['lucid-gallery'].name,
      route: 'lucid/' + e.slug,
      link,
      host: null,
      kind: 'artwork',
      group: e.category ?? null,
    })
  }
  return { bodies: Object.values(BODIES).map(({ id, name, crs, radius_km }) => ({ id, name, crs, radius_km })), places }
}

// ---- the map's own plane (map units; y down, as the screen). Not to scale: the bodies are
// drawn large enough to tap, and the 1.2 billion km between Earth and Saturn is left out.
export const LAYOUT = Object.freeze({
  earth: { x: 0, y: 0, r: 170 },
  'earth-1': { x: 420, y: 0, r: 150 },
  titan: { x: 0, y: 760, r: 120 },
  pocket: { x: 0, y: 390, rx: 175, ry: 92 },
})
const D2R = Math.PI / 180

/**
 * Orthographic projection of lon, lat on a body seen from above centre (lon0, lat0):
 * { x, y } in -1..1 (east right, north up, y down as the screen) and front (on the near side).
 */
export function orthographic(lon, lat, lon0, lat0) {
  const f = lat * D2R,
    f0 = lat0 * D2R,
    dl = (lon - lon0) * D2R
  const x = Math.cos(f) * Math.sin(dl)
  const y = Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(dl)
  const c = Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(dl)
  return { x, y: -y, front: c > 0 }
}

/**
 * The sites of the map with their positions (map units): [{ id, name, body, x, y, places }].
 * Body sites by projection on their disc; pocket sites spaced round the pocket ring
 * (each pocket world its own site; the Lucid artworks one site, the gallery).
 */
export function mapSites(all) {
  const sites = new Map()
  for (const p of all.places) {
    let s = sites.get(p.site)
    if (!s) {
      s = { id: p.site, name: p.site_name, body: p.body, places: [] }
      sites.set(p.site, s)
    }
    s.places.push(p)
  }
  const pockets = []
  for (const s of sites.values()) {
    if (s.body === 'pocket') {
      pockets.push(s)
      continue
    }
    const site = SITES[s.id]
    const L = LAYOUT[s.body]
    if (site.orbit) {
      Object.assign(s, { x: L.x + (site.dx ?? 0), y: L.y - L.r - 44 + (site.dy ?? 0), lon: site.lon, lat: site.lat, orbit: true })
      continue
    }
    const c = BODIES[s.body].centre
    const o = orthographic(site.lon, site.lat, c.lon, c.lat)
    // far: on the side of the body turned away from the map (drawn faint over the disc)
    Object.assign(s, { x: L.x + o.x * L.r, y: L.y + o.y * L.r, lon: site.lon, lat: site.lat, approximate: !!site.approximate, ...(o.front ? {} : { far: true }) })
  }
  const P = LAYOUT.pocket
  pockets.forEach((s, i) => {
    // Round the ring from the left, Earth side first.
    const a = Math.PI + (i / pockets.length) * 2 * Math.PI
    Object.assign(s, { x: P.x + Math.cos(a) * P.rx, y: P.y + Math.sin(a) * P.ry })
  })
  return [...sites.values()]
}

/** The site of a route (a world id, an alias or lucid/<slug>), or null. */
export function siteOf(sites, route) {
  const r = String(route ?? '').replace(/^#/, '').split('?')[0]
  return sites.find((s) => s.places.some((p) => p.route === r)) ?? null
}

/**
 * Group sites whose markers would overlap on screen (closer than `gap` px) into clusters:
 * [{ x, y (screen px), sites }]. toScreen(site) -> [x, y]. Greedy, in list order.
 */
export function clusterSites(sites, toScreen, gap = 52) {
  const out = []
  for (const s of sites) {
    const [x, y] = toScreen(s)
    const near = out.find((c) => Math.hypot(c.x - x, c.y - y) < gap)
    if (near) {
      near.sites.push(s)
      const n = near.sites.length
      near.x += (x - near.x) / n
      near.y += (y - near.y) / n
    } else out.push({ x, y, sites: [s] })
  }
  return out
}

/**
 * A flight of the map camera from a = { x, y, k } to b: a function of u in 0..1.
 * The zoom eases out and back in (in log scale) when the two are far apart on screen,
 * so that both ends are seen on the way (van Wijk and Nuij's idea, simplified).
 */
export function mapFlight(a, b, viewport = 400) {
  const d = Math.hypot(b.x - a.x, b.y - a.y)
  const kMin = Math.min(a.k, b.k)
  // Zoom out so that the whole path fits the viewport at the midpoint.
  const kMid = Math.min(kMin, (viewport * 0.8) / Math.max(1, d))
  const la = Math.log(a.k),
    lb = Math.log(b.k),
    lm = Math.log(kMid)
  return (u) => {
    const e = u * u * (3 - 2 * u)
    const base = la + (lb - la) * e
    const dip = Math.max(0, Math.min(la, lb) - lm) * Math.sin(Math.PI * e)
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, k: Math.exp(base - dip) }
  }
}
