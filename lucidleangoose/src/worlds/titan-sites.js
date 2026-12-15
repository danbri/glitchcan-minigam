// Drift's destinations on Titan for #titancity: the places outside Drift City that Drift's "Go" menu flies to
// (src/expedition/titan.js DESTS, the surface ones), in IAU_2015:60600 with longitude EAST (Drift lists them west:
// east = 360 - west), and the anchor rule that draws their landscape. Drift's rule (titan.js setAnchor): "Nothing
// about the planet changes: the same function is sampled from a new anchor. The city exists in one place only, so
// it is drawn when the anchor is the city." So a destination's landscape is a second Drift generator anchored at
// the destination (REG.city = 0), drawn by a second terrain pyramid in the destination's own tangent frame.
// No DOM. docs/titan-world-20261214.md, section 11.11.
import { Group, Matrix4, Vector3 } from 'three'
import { createDriftGen, TITAN_FEATURES } from '../engine/titan-gen.js'
import { createTitanTerrain, fromSphere, onSphere, tiltAt } from './titan-terrain.js'
import { createWildForest } from './titan-wild.js'

const DEG = Math.PI / 180
const TR_KM = 2575
const norm3 = (a) => {
  const l = Math.hypot(a[0], a[1], a[2])
  return [a[0] / l, a[1] / l, a[2] / l]
}
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** Drift's Titan-fixed frame (+Y north, +X longitude 0), longitude east. */
const llDir = (lat, lonE) => {
  const f = lat * DEG,
    l = lonE * DEG
  return [Math.cos(f) * Math.cos(l), Math.sin(f), Math.cos(f) * Math.sin(l)]
}
/** Drift's frameAt: the tangent frame (E east, U up, N north) at a direction. */
export function frameAt(u) {
  const lam = Math.atan2(u[2], u[0])
  const E = [-Math.sin(lam), 0, Math.cos(lam)]
  return { E, U: u, N: cross3(E, u) }
}
/** Drift's pointNear: a point km from (lat, lonE) toward a bearing (0 north, 90 east); [lat, lonE]. */
export function pointNear(lat, lonE, km, bearingDeg) {
  const f = frameAt(llDir(lat, lonE)),
    b = bearingDeg * DEG,
    a = km / TR_KM
  const h = [0, 1, 2].map((i) => f.N[i] * Math.cos(b) + f.E[i] * Math.sin(b))
  const dir = norm3([0, 1, 2].map((i) => f.U[i] * Math.cos(a) + h[i] * Math.sin(a)))
  const lon = Math.atan2(dir[2], dir[0]) / DEG
  return [Math.asin(dir[1]) / DEG, ((lon % 360) + 360) % 360]
}
const east = (w) => (360 - w) % 360
/** Longitude in -180..180. */
export const lon180 = (l) => ((((l + 180) % 360) + 360) % 360) - 180

// Drift's DESTS (surface), in Drift's order, with Drift's notes. `at`: [feature, fraction of its radius, bearing].
const RAW = [
  { id: 'kraken', name: 'Kraken Mare', at: ['Kraken Mare', 0.9, 200], type: 1, note: "The shore of Kraken Mare, Titan's largest sea of liquid methane and ethane: about 400,000 square km, larger than the Caspian Sea." },
  { id: 'ligeia', name: 'Ligeia Mare', at: ['Ligeia Mare', 0.9, 180], type: 1, note: "Ligeia Mare: the second largest sea, mostly methane, measured by Cassini's radar at up to about 160 m deep." },
  { id: 'punga', name: 'Punga Mare', at: ['Punga Mare', 0.9, 180], type: 1, note: 'Punga Mare, near the north pole.' },
  { id: 'lakes', name: 'Northern lakes', lat: 74, lonW: 120, type: 2, note: 'The northern lake district: many methane lakes, a few km to tens of km across, in steep-sided basins.' },
  { id: 'ontario', name: 'Ontario Lacus', at: ['Ontario Lacus', 0.97, 0], type: 1, note: 'The north shore of Ontario Lacus, the largest lake in the south. From this far side of Titan, Saturn is never visible.' },
  { id: 'xanadu', name: 'Xanadu', lat: -12, lonW: 100, type: 4, note: 'Xanadu: a bright, rugged region about 4,000 km across, full of eroded water-ice mountains.' },
  { id: 'shangrila', name: 'Shangri-La', lat: -8, lonW: 165, type: 3, note: 'Shangri-La: a dark equatorial sea of dunes about 100 m high, a few km apart and hundreds of km long, made of organic grains.' },
  { id: 'belet', name: 'Belet dunes', lat: -5, lonW: 255, type: 3, note: 'Belet: another great dune sea; the dunes run east to west, shaped by the winds.' },
  { id: 'huygens', name: 'Huygens site', lat: -10.3, lonW: 192.3, type: 5, note: 'Where the Huygens probe landed on 14 January 2005: a damp plain strewn with rounded pebbles of water ice, where the bright Adiri highlands meet the dunes.' },
  { id: 'selk', name: 'Selk crater', at: ['Selk', 1.0, 0], type: 6, note: "The northern rim of Selk crater, about 90 km across, so the far rim is beyond the horizon. NASA's Dragonfly rotorcraft is due to fly here in the 2030s." },
  { id: 'menrva', name: 'Menrva crater', at: ['Menrva', 1.0, 0], type: 6, note: "The rim of Menrva, Titan's largest known impact crater, about 400 km across." },
  { id: 'sotra', name: 'Sotra Patera', at: ['Sotra Patera', 1.0, 300], type: 7, note: 'The edge of Sotra Patera, a pit about 1.7 km deep beside the 1.45 km peak Doom Mons: a proposed cryovolcano that erupted water and ammonia.' },
]

/** Drift's surface destinations: { id, name, lat, lon (east), type, note }. */
export const TITAN_DESTINATIONS = Object.freeze(
  RAW.map((d) => {
    let lat, lon
    if (d.at) {
      const f = TITAN_FEATURES.find((x) => x.name === d.at[0])
      ;[lat, lon] = pointNear(f.lat, east(f.lon), f.r * d.at[1], d.at[2])
    } else [lat, lon] = [d.lat, east(d.lonW)]
    return Object.freeze({ id: d.id, name: d.name, lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon180(lon) * 1e6) / 1e6, type: d.type, note: d.note })
  }),
)
export const destination = (id) => TITAN_DESTINATIONS.find((d) => d.id === id) ?? null

/** Great-circle distance on Titan (m) between two { lon, lat } (degrees). */
export function titanDistanceM(a, b) {
  const p = llDir(a.lat, a.lon),
    q = llDir(b.lat, b.lon)
  return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) * TR_KM * 1000
}

/**
 * Point a Drift generator's local frame at (lat, lonE) (Drift's setAnchor): GEO's E, U, N at the point, the window
 * at the origin, the city off (it is drawn only at its own anchor), caches cleared.
 */
export function anchorGen(gen, lat, lonE) {
  const f = frameAt(llDir(lat, lonE))
  gen.GEO.E = f.E
  gen.GEO.U = f.U
  gen.GEO.N = f.N
  gen.REG.ox = 0
  gen.REG.oz = 0
  gen.REG.cx = 0
  gen.REG.cz = 0
  gen.REG.city = 0
  gen.resetWorldCaches?.()
  return gen
}
/** A Drift generator anchored at a destination (one per destination drawn; the city keeps its own). */
export function siteGen(dest) {
  return anchorGen(createDriftGen(), dest.lat, dest.lon)
}

/**
 * A destination's landscape in the city's globe frame: Drift's terrain sampled from the destination's anchor (a
 * second terrain pyramid, its lakes and seas), the wild forest, in a group whose matrix maps the destination's own
 * tangent frame (metres: x east, y up, z south, the same gnomonic map as the city's, titan-terrain.js onSphere)
 * into the city frame (metres). The group goes in the world's landscape group (scaled to world units).
 * update(pm, K): pm the eye in city-frame metres; K the projection's pixels per radian.
 */
export function createSiteLandscape(dest, { globe, governor = null, onChange = () => {}, forest = true } = {}) {
  const gen = siteGen(dest)
  const group = new Group()
  group.name = 'Titan site ' + dest.id
  const T = globe.point(dest.lon, dest.lat, 0)
  const t = globe.tangentAt(dest.lon, dest.lat)
  const south = t.north.map((v) => -v)
  const m = new Matrix4().makeBasis(new Vector3(...t.east), new Vector3(...t.up), new Vector3(...south)).setPosition(...T)
  group.matrix.copy(m)
  group.matrixAutoUpdate = false
  const inv = m.clone().invert()
  const terrain = createTitanTerrain(gen, { governor, onChange, name: 'Titan terrain ' + dest.id })
  group.add(terrain.root)
  const P = [0, 0, 0]
  const trees = forest ? createWildForest(gen, { parent: group, place: (x, z, h) => onSphere(x, z, h, P), tilt: tiltAt, governor, name: 'Titan wild forest ' + dest.id }) : null
  const v = new Vector3()
  /** City-frame metres -> the site's local { x, z, h (above the sphere) }. */
  const local = (pm) => fromSphere(v.fromArray(pm).applyMatrix4(inv).toArray())
  /** Site-local x, z, h -> city-frame metres. */
  const toCity = (x, z, h) => v.fromArray(onSphere(x, z, h)).applyMatrix4(m).toArray()
  /** Drift's arrival (titan.js hop): the drone 250 m over the anchor, heading on; here looking north, down 12 degrees. */
  function view() {
    const g = Math.max(0, terrain.heightAt(0, 0))
    const eye = toCity(0, 400, g + 250)
    const target = toCity(0, -1400, Math.max(0, terrain.heightAt(0, -1400)))
    return { eye, target }
  }
  let eyeAt = null
  return {
    dest,
    gen,
    group,
    terrain,
    forest: trees,
    local,
    toCity,
    view,
    get eye() {
      return eyeAt
    },
    update(pm, K) {
      const l = local(pm)
      const alt = l.h - terrain.heightAt(l.x, l.z)
      eyeAt = { x: l.x, z: l.z, h: l.h, alt }
      // the pyramid covers the destination's 26 km square; the eye far above still asks for its coarse root
      terrain.update([l.x, l.h, l.z], K)
      // the forest over the destination's own 26 km square only
      trees?.update(Math.max(Math.abs(l.x), Math.abs(l.z)) < 13312 ? { x: l.x, z: l.z, alt } : null)
      return eyeAt
    },
    dispose() {
      trees?.dispose()
      terrain.dispose()
      group.removeFromParent()
    },
  }
}
