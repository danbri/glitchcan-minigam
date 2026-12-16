// Drift City's people on the shared character system (src/engine/characters/): the people of #titancity since
// 2026-12-15 (they replace Drift's one-off walkers and the night-market opt-in; ?crowd=<n> sets the number). A district of 3 x 3 streaming blocks round the eye, in a local tangent frame at its
// centre: homes and workplaces of the lots (titan-people.js placesOf) as doors on the lots' pavements, the
// markets' tea stalls, and spots on the pavements for a stroll. People walk the pavement lines (a route
// along the street grid, as Drift's walkers), not through buildings. When the eye leaves the middle block
// the district is built again round the eye's block. Everybody is fictional. Docs: docs/characters-20261215.md,
// section 10.
import { BoxGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { characterSteps, createCharacters, placeIndex } from '../engine/characters/system.js'
import { createBodies, dressPeople, FADE, pxPerMetre } from '../engine/characters/body.js'
import { PX_PER_M } from '../engine/characters/system.js'
import { BLOCK_LOTS, planBlock } from './titan-city-plan.js'
import { PAVEMENT, placesOf } from './titan-people.js'
import { fromSphere, onSphere, tiltAt } from './titan-terrain.js'

/** Titan's surface gravity, m/s^2: people walk under 0.95 m/s and lope over it, out of doors (gait.js gaitShape). */
export const TITAN_G = 1.352
/** The density of Titan's air at the surface, kg/m^3 (1.5 bar, 94 K): the capes trail in it (system.js capeStep). */
export const TITAN_AIR = 5.4
/** The gravity and air the people move in: Earth's for now. Owner, 2026-12-16: "Don't obsess over Titan gravity
 * atmosphere weather etc., pretend earthlike for now". Titan's numbers (1.35 m/s^2, a lope over 0.95 m/s, capes
 * trailing in thick air) gave a slow pace with short steps and a bounding lope, which read as a shuffle and as
 * overactuated (docs/market-critique-20261216.md, section 2). */
export const PEOPLE_G = 9.81
export const PEOPLE_AIR = 1.2
/** ms of a district's build a frame (spread over frames). */
const STEP_MS = 3

/** The benches of the markets (places of kind 'bench'): one instanced draw of dark metal seats. */
function benchMesh(places, ground = () => 0) {
  const list = places.byKind('bench')
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: '#3a3f46', roughness: 0.6, metalness: 0.4 }), Math.max(1, list.length * 2))
  mesh.name = 'Characters · benches'
  const m = new Matrix4()
  let n = 0
  for (const b of list) {
    // the seat (0.45 m deep, len long, 0.42 m up) and its back behind the sitter
    const fx = Math.sin(b.face), fz = Math.cos(b.face)
    const rot = new Matrix4().makeRotationY(b.face)
    const gy = ground(b.seat[0], b.seat[1])
    mesh.setMatrixAt(n++, m.makeScale(b.len, 0.07, 0.45).premultiply(rot).setPosition(b.seat[0], gy + 0.42, b.seat[1]))
    mesh.setMatrixAt(n++, m.makeScale(b.len, 0.42, 0.06).premultiply(rot).setPosition(b.seat[0] - fx * 0.28, gy + 0.68, b.seat[1] - fz * 0.28))
  }
  mesh.count = n
  return mesh
}

/**
 * People in Drift's rooms (titan-rooms.js; furniture from scripts/fields/titan-rooms.mjs): room metres, x forward
 * from the door, z to the right. Drift's rooms have story people in coats (scene.wgsl propPerson); here a small
 * crowd of the shared characters in Drift's indoor clothes (outfits.js 'titan-indoor'): the bar is a stall (a
 * bartender, people at the counter), stools and booth benches are benches, spots stand on the floor, the door is
 * everybody's home and work (people come and go). The clock stands at 20:00 in a room: everyone is free.
 */
export const ROOM_PEOPLE = Object.freeze({
  cold_tap: {
    count: 9,
    bar: { x: 4.6, z: 2.35, face: Math.PI, width: 7.2, front: [4.6, 1.55], back: [4.6, 3.0], box: [1.0, 1.95, 8.2, 2.75] },
    // the stools along the bar (pairs), the booths' benches
    benches: [[1.8, 1.3, 0, 1.7], [5.2, 1.3, 0, 1.7], [7.75, 1.3, 0, 0.3], [2.2, -3.2, 0, 2.0], [5.4, -3.2, 0, 2.0]],
    tables: [[2.2, -2.75, 0.45], [5.4, -2.75, 0.45]],
    spots: [[3, 0], [5.5, -0.4], [7.4, 0.5], [1.6, -1.0], [6.5, -1.6]],
  },
  low_orbit_bar: {
    count: 14,
    bar: { x: 17.6, z: 0.9, face: -Math.PI / 2, width: 6.0, front: [16.7, 0.9], back: [19.0, 0.9], box: [17.25, -2.3, 17.95, 4.1] },
    benches: [3.5, 6.5, 9.5, 12.5, 15.5].flatMap((x) => [[x - 0.95, -3.5, Math.PI / 2, 0.8], [x + 0.95, -3.5, -Math.PI / 2, 0.8]]),
    tables: [3.5, 6.5, 9.5, 12.5, 15.5].map((x) => [x, -3.5, 0.55]),
    spots: [[4, 0.5], [8, 1.5], [11, 0], [14, 1.8], [15.6, -1.4], [2, 2.5], [6, 3.2], [12, 3.4]],
  },
  lantern_cellar: {
    count: 16,
    benches: [],
    tables: [2.0, 4.8, 7.6].flatMap((x) => [[x, -3, 0.45], [x, 3, 0.45]]),
    // standing to the sides before the band's stand (the middle is left open: from the door the band shows), and
    // at the tables; none on the stand's apron (STAND_APRON)
    spots: [[8.6, -2.4], [8.8, 2.4], [9.0, -3.6], [9.0, 3.6], [7.2, -1.7], [7.0, 1.8], [3.4, -2.1], [6.2, 2.1], [3.4, 2.1], [6.2, -2.1]],
    stand: [10.6, -4.6, 13.8, 4.6],
  },
  warmhouse_club: {
    count: 30,
    benches: [],
    tables: [
      ...[-5, -4, -3, -2, 2, 3, 4].map((i) => [12 + 7.8 * Math.cos((i / 10) * 2 * Math.PI), 7.8 * Math.sin((i / 10) * 2 * Math.PI), 0.5]),
      ...[-6.5, -5.5, -4.5, -3.5, -2.5, 2.5, 3.5, 4.5, 5.5, 6.5].map((i) => [12 + 12 * Math.cos((i / 14) * 2 * Math.PI), 12 * Math.sin((i / 14) * 2 * Math.PI), 0.5]),
    ],
    // the floor round the glitterball, and before the stand
    spots: [[10, -2], [12, 0], [14, 2], [10, 2], [14, -2], [12, -3.5], [12, 3.5], [15.4, -4.2], [15.4, 4.2], [8.5, 0], [5, -5], [5, 5]],
    stand: [17.6, -6.2, 30.2, 6.2],
  },
})

/** Metres in front of a band's stand that people keep clear (the stand and its apron are a static box). */
export const STAND_APRON = 1.3
/** The places of a room's people (ROOM_PEOPLE), in room metres. */
export function roomPlaces(id) {
  const r = ROOM_PEOPLE[id]
  if (!r) return null
  const list = [
    { id: 'home:' + id, kind: 'home', x: -0.8, z: 0, door: true },
    { id: 'work:' + id, kind: 'work', x: -0.8, z: 0.2, door: true },
  ]
  r.spots.forEach(([x, z], i) => list.push({ id: 'spot:' + id + ':' + i, kind: 'spot', x, z }))
  r.benches.forEach(([x, z, face, len], i) => list.push({ id: 'bench:' + id + ':' + i, kind: 'bench', x, z, face, seat: [x, z], len }))
  r.tables.forEach(([x, z, rad], i) => list.push({ id: 'table:' + id + ':' + i, kind: 'table', x, z, circle: rad }))
  if (r.bar) list.push({ id: 'stall:' + id, kind: 'stall', ...r.bar, counter: [r.bar.box[0], 0, r.bar.box[1], r.bar.box[2], 1.1, r.bar.box[3]], lanterns: [], hue: 0.08 })
  // the band's stand and its apron: a box the people steer round (titan-props.js ROOM_BAND stands the band on it)
  if (r.stand) list.push({ id: 'stand:' + id, kind: 'stand', x: (r.stand[0] + r.stand[2]) / 2, z: 0, box: [r.stand[0] - STAND_APRON, r.stand[1], r.stand[2], r.stand[3]] })
  const room = ROOM_FLOORS[id]
  return placeIndex(list, { x0: room[0], z0: -room[2], x1: room[1], z1: room[2] })
}
/** The rooms' floors inside their walls (scripts/fields/titan-rooms.mjs shells): x0, x1, half width (m). */
export const ROOM_FLOORS = Object.freeze({ cold_tap: [-1.8, 9.3, 3.5], low_orbit_bar: [-1.8, 20.1, 4.8], lantern_cellar: [-1.8, 13.7, 5.2], warmhouse_club: [-3.8, 27.6, 15.8] })

/** People, CPU budget (ms a frame) and level-of-detail sizes for a device tier (governor.js TIERS). */
export function crowdTier(tier = 'desktop', lite = false) {
  if (tier === 'quest') return { count: 800, radius: 2, lod: { nearPx: 130, midPx: 44, farPx: 14, dotPx: 1, budgetMs: 1.5, secondary: 16, maxBand: 80, bodies: 4 } }
  if (/phone/.test(tier) || lite) return { count: 500, radius: 1, lod: { nearPx: 120, midPx: 40, farPx: 12, dotPx: 1, budgetMs: 1.2, secondary: 12, maxBand: 50, bodies: 4 } }
  return { count: 2000, radius: 2, lod: { nearPx: 110, midPx: 36, farPx: 12, dotPx: 0.8, budgetMs: 2.5, secondary: 32, maxBand: 300, bodies: 12 } }
}

/** The pavement line nearest v (a street line k C, the pavement PAVEMENT off it on v's side). */
const pavementOf = (C, v) => {
  const k = Math.round(v / C)
  return k * C + (v >= k * C ? PAVEMENT : -PAVEMENT)
}

/**
 * A route along the pavements of Drift's street grid in a frame whose origin is Drift's local (mx, mz):
 * to the pavement line by the start, along it to the pavement line by the target, along that, then in.
 */
export function pavementRoute(C, mx = 0, mz = 0) {
  return (x0, z0, x1, z1) => {
    const za = pavementOf(C, z0 + mz) - mz,
      xb = pavementOf(C, x1 + mx) - mx,
      zb = pavementOf(C, z1 + mz) - mz
    const pts = [[x0, za], [xb, za], [xb, zb], [x1, z1]]
    const out = []
    for (const p of pts) {
      const q = out[out.length - 1] ?? [x0, z0]
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.6) out.push(p)
    }
    return out
  }
}

/** A market's aisle: half its length and width (m), and the ways in (x off the aisle's middle: the ends and the
 * gaps between stalls, 7 m apart and 4.1 m wide). The rows' stalls reach 4.75 m either side of the aisle's line. */
// ways in: the aisle's two ends. (The rows' stalls stand 0.2 m apart, 2.9 m wide at a 3.1 m pitch: the 'gaps' at
// +-3.5 m were 0.2 m slits, and walkers routed through them jammed there in clusters; 2026-12-15.)
const AISLE = { hx: 9.4, hz: 2.2, ways: [-10.6, 10.6], back: 5.6, inner: 1.1 }
const inAisle = (m, x, z) => Math.abs(x - m.ax) < AISLE.hx && Math.abs(z - m.az) < AISLE.hz

/**
 * pavementRoute, with the markets: a walker going into a market's aisle (a stall's counter, a spot in the aisle)
 * goes round to the way in nearest the target (an end or a gap between stalls) and in; one leaving goes out by the
 * way nearest the next target. Not through the stalls' backs.
 */
export function marketRoute(C, mx = 0, mz = 0, markets = []) {
  const streets = pavementRoute(C, mx, mz)
  const at = (x, z) => markets.find((m) => inAisle(m, x, z)) ?? null
  // the way in or out of market m nearest x, from the side of z (outside point, inside point)
  const way = (m, x, z) => {
    let g = AISLE.ways[0]
    for (const w of AISLE.ways) if (Math.abs(m.ax + w - x) < Math.abs(m.ax + g - x)) g = w
    const s = z >= m.az ? 1 : -1
    // the ends are open on the aisle's line; the gaps are reached from behind a row
    const end = Math.abs(g) > 10
    // (the third entry marks a narrow point: system.js keeps a walker's lane small there)
    return end ? [[m.ax + g + Math.sign(g) * 1.5, m.az, 1], [m.ax + g, m.az, 1]] : [[m.ax + g, m.az + s * AISLE.back, 1], [m.ax + g, m.az + s * AISLE.inner, 1]]
  }
  return (x0, z0, x1, z1) => {
    const a = at(x0, z0),
      b = at(x1, z1)
    if (a && a === b) return [[x1, z1]]
    const out = []
    let cx = x0,
      cz = z0
    if (a) {
      const [o, i] = way(a, x1, z1)
      out.push(i, o)
      ;[cx, cz] = o
    }
    if (b) {
      const [o, i] = way(b, cx, cz)
      out.push(...streets(cx, cz, o[0], o[1]), i, [x1, z1])
    } else out.push(...streets(cx, cz, x1, z1))
    return out
  }
}

/**
 * The places of the district round block (bx0, bz0), in metres from its centre (mx, mz):
 * doors (home, work) on each lot's south pavement, spots on the pavements of every built lot, the tea stalls.
 * plans(bx, bz) -> planBlock(...) (the stream's plans when it has them). ground(x, z) in the same frame.
 */
export function titanDistrictPlaces(gen, bx0, bz0, options = {}) {
  const steps = districtPlaceSteps(gen, bx0, bz0, options)
  let r
  while (!(r = steps.next()).done);
  return r.value
}
/** titanDistrictPlaces in steps: a generator that yields after each block (a district built over frames). */
export function* districtPlaceSteps(gen, bx0, bz0, { plans = (bx, bz) => planBlock(gen, bx, bz, { tubes: false }), ground = () => 0, radius = 1 } = {}) {
  const C = gen.C,
    S0 = BLOCK_LOTS * C
  const mx = (bx0 + 0.5) * S0,
    mz = (bz0 + 0.5) * S0
  const list = []
  const markets = []
  for (let i = -radius; i <= radius; i++)
    for (let j = -radius; j <= radius; j++) {
      yield
      const pl = plans(bx0 + i, bz0 + j)
      if (!pl) continue
      const { homes, works } = placesOf(pl.lots)
      // a block with few homes (the neon strip, the financial core) gets flats over every third workplace, so
      // its people do not all share two doors
      if (homes.length < 4) homes.push(...works.filter((_, k) => k % 3 === 0))
      for (const [kind, ls] of [['home', homes], ['work', works]])
        for (const l of ls) list.push({ id: kind + ':' + l.id, kind, x: l.x - mx, z: (l.cz + 1) * C - PAVEMENT - mz, door: true })
      for (const l of pl.lots)
        if (l.h > 0) list.push({ id: 'spot:' + l.id, kind: 'spot', x: l.x - mx, z: l.cz * C + PAVEMENT - mz })
      // the markets (titan-city-plan.js: two rows of five stalls facing an aisle 7.2 m between the rows): spots
      // over the aisle and round the rows, and benches at the aisle's ends
      for (const [i, m] of (pl.markets ?? []).entries()) {
        const ax = m.x - mx,
          az = m.z - mz
        markets.push({ ax, az })
        // (an aisle holds some 30 people walking: five spots along it, six round the rows)
        for (let a = -2; a <= 2; a++) list.push({ id: 'spot:' + pl.key + ':aisle' + i + ':' + a, kind: 'spot', x: ax + a * 4.2, z: az + (a % 2) * 0.6, aisle: true })
        for (let a = -1; a <= 1; a++)
          for (const o of [-7.4, 7.4]) list.push({ id: 'spot:' + pl.key + ':round' + i + ':' + a + ':' + o, kind: 'spot', x: ax + a * 6, z: az + o, aisle: true })
        for (const e of [-1, 1])
          for (const sz of [-1, 1]) {
            // two benches at each end, either side of the way in, facing along the aisle; only the back (behind
            // the sitter) is in the walkers' way
            const bx = ax + e * 12.2,
              bz = az + sz * 2.6
            const bk = bx + e * 0.3
            list.push({ id: 'bench:' + pl.key + ':' + i + ':' + e + ':' + sz, kind: 'bench', x: bx, z: bz, face: e > 0 ? -Math.PI / 2 : Math.PI / 2, seat: [bx, bz], len: 1.8, box: [bk - 0.05, bz - 0.9, bk + 0.05, bz + 0.9] })
          }
      }
      pl.stalls.forEach((st, k) => {
        const x = st.x - mx,
          z = st.z - mz,
          fz = Math.abs(st.ry) < 1 ? 1 : -1, // row 0 faces +z, row 1 -z: both toward the aisle
          gy = ground(x, z),
          w = 2.9,
          d = 1.9
        list.push({
          id: 'stall:' + pl.key + ':' + k,
          kind: 'stall',
          x,
          z,
          face: fz > 0 ? 0 : Math.PI,
          width: w,
          front: [x, z + fz * (d / 2 + 0.55)],
          back: [x, z - fz * (d / 2 + 0.55)],
          box: [x - w / 2, z - d / 2, x + w / 2, z + d / 2],
          counter: [x - w / 2, gy, z - d / 2, x + w / 2, gy + 0.95, z + d / 2],
          // the markets' strings of lanterns stay in the block's own draw (titan-city.js): no second set here
          lanterns: [],
          hue: st.s,
        })
      })
    }
  const half = (radius + 0.5) * S0
  return { places: placeIndex(list, { x0: -half, z0: -half, x1: half, z1: half }), mx, mz, S0, markets }
}

/**
 * Mount the crowd on Drift City. ctx: { gen, root (scaled by scale), heightAt(x, z) (m above the sphere),
 * clock ({ look }), planOf(bx, bz) or null, tier, lite, count (0: the tier's), scale }.
 * Returns { update(dt), facade (world.characterSystem), stats(), walkingNear(x, z, r), dispose() }.
 */
export function mountTitanCrowd(world, { gen, root, heightAt, clock, planOf = null, tier = 'desktop', lite = false, count = 0, scale = 0.1, start = [-221, 48.4], rooms = null }) {
  const T = crowdTier(tier, lite)
  const S0 = BLOCK_LOTS * gen.C
  let d = null // the district now: { bx, bz, mx, mz, g0, system, bodies, frame }
  let lastBuild = -Infinity
  let builds = 0
  let pending = null // a district being built over frames
  const leaving = [] // districts fading out
  let worstStep = 0,
    lastSpread = null
  const v = new Vector3()
  const eye = [0, 0, 0]
  let dormant = false
  const ms = { last: 0, smooth: 0 }

  // A district is built in steps over frames (createCharacters' steps, a few ms a frame) while the old one keeps
  // walking; then the old one fades out and the new one fades in (body.js fadeAll). The first is built at once.
  function* building(bx, bz, near) {
    const t0 = performance.now()
    const mx0 = (bx + 0.5) * S0,
      mz0 = (bz + 0.5) * S0
    const g0 = heightAt(mx0, mz0)
    const ground = (x, z) => heightAt(mx0 + x, mz0 + z) - g0
    const ps = districtPlaceSteps(gen, bx, bz, { radius: (count || T.count) > 900 ? 2 : T.radius, plans: (i, j) => (planOf ? planOf(i, j) : planBlock(gen, i, j, { tubes: false })), ground })
    let q
    while (!(q = ps.next()).done) yield
    const { places, mx, mz, markets } = q.value
    yield
    if (!places.byKind('home').length) return { bx, bz, mx, mz, g0, system: null }
    const steps = characterSteps({
      count: count || T.count,
      // the same people for the same district
      seed: 1 + ((((bx * 73856093) ^ (bz * 19349663)) >>> 0) % 100000),
      places,
      groundAt: ground,
      startHour: clock.look === 'night' ? 21 : clock.look === 'dusk' ? 19 : 13,
      hoursPerSecond: 1 / 60,
      lod: T.lod,
      gravity: PEOPLE_G,
      air: PEOPLE_AIR,
      route: marketRoute(gen.C, mx, mz, markets),
      // most start near the eye (a market's aisles first), the rest anywhere on the district's pavements
      start: (k, r) => {
        const e = near ? [near[0] - mx, near[1] - mz] : [0, 0]
        const spots = places.byKind('spot')
        const close = spots.filter((s) => Math.hypot(s.x - e[0], s.z - e[1]) < (s.aisle ? 90 : 70))
        // about 200 start round the eye whatever the count (a busy street, not a jam); the rest anywhere
        // at most about two a spot, so the start is not a jam
        if (!close.length || r(0) > Math.min(0.6, Math.min(200, 2 * close.length) / (count || T.count))) return null
        const s = close[Math.floor(r(1) * close.length)]
        return [s.x + (s.aisle ? (r(2) - 0.5) * 2 : 0), s.z + (s.aisle ? (r(3) - 0.5) * 1 : 0)]
      },
    })
    let r
    while (!(r = steps.next()).done) yield
    const system = r.value
    const dress = dressPeople(system, 'titan')
    while (!dress.next().done) yield
    const frame = new Group()
    frame.name = 'Characters (Drift City)'
    frame.position.fromArray(onSphere(mx, mz, g0))
    frame.quaternion.copy(tiltAt(mx, mz, new Quaternion()))
    frame.add(benchMesh(places, ground))
    return { bx, bz, mx, mz, g0, system, bodies: null, frame, look: clock.look, buildMs: performance.now() - t0 }
  }
  // the bodies are made as the district is attached, after the old district gave its live programs back (so the
  // pooled programs are reused, not compiled again)
  function attach(next) {
    if (d?.system) {
      // the old district fades out and is dropped when its fade is over
      const old = d
      old.bodies.fadeAll(-1)
      leaving.push({ d: old, until: performance.now() + FADE * 1000 + 50 })
    }
    d = next
    if (d.system) {
      d.bodies = createBodies(d.system, { world, tier, setting: 'titan', sunUp: () => (clock.look === 'night' ? -1 : clock.look === 'dusk' ? -0.05 : 1) })
      d.frame.add(d.bodies.root)
      root.add(d.frame)
      if (leaving.length) d.bodies.fadeAll(1)
      builds++
    }
  }
  function build(bx, bz, near = null) {
    const g = building(bx, bz, near)
    let r
    while (!(r = g.next()).done);
    attach(r.value)
  }
  function dispose(x) {
    if (!x?.system) return
    x.frame.removeFromParent()
    x.system.dispose()
    x.bodies.dispose()
  }
  function drop() {
    for (const rc of inRooms.values()) {
      rc.group.removeFromParent()
      rc.system.dispose()
      rc.bodies.dispose()
    }
    inRooms.clear()
    dispose(d)
    for (const l of leaving) dispose(l.d)
    leaving.length = 0
    pending = null
    d = null
  }

  // ---- the people of Drift's rooms: a small crowd in each loaded room, in the room's own frame ----
  const inRooms = new Map()
  const rv = new Vector3()
  function roomCrowd(room) {
    const places = roomPlaces(room.id)
    if (!places) return null
    const spec = ROOM_PEOPLE[room.id]
    const system = createCharacters({
      count: spec.count,
      seed: 7 + room.kind * 131,
      places,
      startHour: 20,
      hoursPerSecond: 0,
      lod: T.lod,
      gravity: PEOPLE_G,
      air: PEOPLE_AIR,
      // a room's floor: people walk, nobody lopes (gait.js)
      indoors: true,
      // everyone starts on the floor (spots), not at the door
      start: (k, r) => {
        const s = spec.spots[Math.floor(r(1) * spec.spots.length)]
        return [s[0] + (r(2) - 0.5) * 1.2, s[1] + (r(3) - 0.5) * 1.2]
      },
    })
    const group = new Group()
    group.name = 'Characters (' + room.id + ')'
    // the room's lamps light its people: Drift's first lamp (rmLight0), from above, warm
    const lamp = room.lamp
    const up = new Vector3()
    const light = () => {
      room.group.getWorldQuaternion(q)
      up.set(0.25, 1, 0.15).normalize().applyQuaternion(q)
      return { sun: [up.x, up.y, up.z], key: [lamp[0] * 0.95, lamp[1] * 0.95, lamp[2] * 0.95], ambient: 0.3, zenith: [0.2, 0.15, 0.1] }
    }
    const bodies = createBodies(system, { world, tier, setting: 'titan-indoor', light })
    group.add(bodies.root)
    room.group.add(group)
    return { room, system, bodies, group }
  }
  const q = new Quaternion()
  function updateRooms(dt, cam) {
    for (const room of rooms?.rooms ?? []) {
      let rc = inRooms.get(room.id)
      if (room.group && !rc) {
        rc = roomCrowd(room)
        if (rc) inRooms.set(room.id, rc)
      } else if (!room.group && rc) {
        rc.group.removeFromParent()
        rc.system.dispose()
        rc.bodies.dispose()
        inRooms.delete(room.id)
        rc = null
      }
      if (!rc || !cam) continue
      // only a room the eye is in or by (room metres) moves; the others are not drawn
      const e = room.group.worldToLocal(cam.getWorldPosition(rv))
      const near = Math.hypot(e.x - 10, e.z) < 45 && e.y > -5 && e.y < 20
      rc.group.visible = near
      if (!near) continue
      rc.system.update(dt ?? 0, { eye: [e.x, e.y, e.z], pxPerM: pxPerMetre(cam) })
      rc.bodies.update()
    }
  }

  function update(dt) {
    const t0 = performance.now()
    updateRooms(dt, globalThis.player?.camera)
    const cam = globalThis.player?.camera
    // the eye in Drift's local metres (x, z) and its height over the sphere
    let el = null
    if (cam) {
      root.updateWorldMatrix(true, false)
      const p = root.worldToLocal(cam.getWorldPosition(v))
      el = fromSphere([p.x, p.y, p.z])
    }
    const now = performance.now()
    if (!d) {
      // the first district: round the eye at street level, round the looked-at point from above
      let at = el ? [el.x, el.z] : start
      const tg = globalThis.player?.controls?.target
      if (el && tg && el.h - heightAt(el.x, el.z) > 150) {
        const t = fromSphere(root.worldToLocal(v.copy(tg)).toArray())
        at = [t.x, t.z]
      }
      build(...blockOf(at), at)
    }
    else if (!pending && el && el.h - heightAt(el.x, el.z) < 150 && now - lastBuild > 2000) {
      // the eye left the middle block (with 0.15 of a block of slack): build the district round it again
      const [bx, bz] = blockOf([el.x, el.z])
      const out = Math.max(Math.abs(el.x - d.mx), Math.abs(el.z - d.mz)) > S0 * 1.15
      if ((bx !== d.bx || bz !== d.bz) && out) {
        lastBuild = now
        pending = { gen: building(bx, bz, [el.x, el.z]), t0: now, ms: 0, frames: 0 }
      }
    }
    if (pending) {
      // a few ms of the build a frame
      const a = performance.now()
      let r
      do r = pending.gen.next()
      while (!r.done && performance.now() - a < STEP_MS)
      pending.ms += performance.now() - a
      pending.frames++
      worstStep = Math.max(worstStep, performance.now() - a)
      if (r.done) {
        lastSpread = { frames: pending.frames, ms: Math.round(pending.ms), worst_ms: Math.round(worstStep * 10) / 10 }
        worstStep = 0
        pending = null
        attach(r.value)
      }
    }
    for (let i = leaving.length - 1; i >= 0; i--) {
      const l = leaving[i]
      if (now > l.until) {
        dispose(l.d)
        leaving.splice(i, 1)
        continue
      }
      // the old district stands still while it fades (a third of a second)
      l.d.bodies.update({ dt: dt ?? 0 })
    }
    const s = d?.system
    if (!s) return
    // far away or high up (an aerial or orbital view): nobody can be seen; the district sleeps
    dormant = !!el && Math.hypot(el.x - d.mx, el.z - d.mz, el.h - d.g0) > (1.9 * PX_PER_M) / T.lod.dotPx + 2.5 * S0
    d.frame.visible = !dormant
    if (dormant) {
      ms.last = performance.now() - t0
      return
    }
    if (d.look !== clock.look) {
      d.look = clock.look
      s.setHour(clock.look === 'night' ? 21 : clock.look === 'dusk' ? 19 : 13)
    }
    if (cam) {
      d.frame.updateWorldMatrix(true, false)
      const e = d.frame.worldToLocal(cam.getWorldPosition(v))
      eye[0] = e.x
      eye[1] = e.y
      eye[2] = e.z
    }
    s.update(dt ?? 0, { eye: cam ? eye : null, pxPerM: pxPerMetre(cam) })
    d.bodies.update()
    ms.last = performance.now() - t0
    ms.smooth = ms.smooth * 0.9 + ms.last * 0.1
  }
  const blockOf = ([x, z]) => [Math.floor(x / S0), Math.floor(z / S0)]
  const toWorld = (m) => {
    d.frame.updateWorldMatrix(true, false)
    return d.frame.localToWorld(v.set(m[0], m[1], m[2])).toArray()
  }
  const sys = () => {
    if (!d?.system) throw new Error('No people in Drift City near the view.')
    return d.system
  }
  // world.characterSystem: the tools (list_characters, steer_character, a camera's follows) read it
  const facade = {
    get system() {
      return d?.system ?? null
    },
    get bodies() {
      return d?.bodies ?? null
    },
    characters(n = 12) {
      if (!d?.system) return []
      const cam = globalThis.player?.camera
      let x = 0,
        z = 0
      if (cam) {
        d.frame.updateWorldMatrix(true, false)
        const e = d.frame.worldToLocal(cam.getWorldPosition(new Vector3()))
        x = e.x
        z = e.z
      }
      return d.system.list(x, z, n).map((c) => ({ ...c, at: toWorld([c.metres[0], c.metres[1] + 1.6, c.metres[2]]) }))
    },
    find: (id) => d?.system?.find(id) ?? null,
    stats: () => stats(),
    /** The steady CPU of the people (warm code, 72 Hz steps at the current eye): n steps, the median and p95 (ms). */
    bench(n = 300) {
      const s = d?.system
      if (!s) return null
      const ms = [], band = []
      for (let i = 0; i < n; i++) {
        const a = performance.now()
        s.update(1 / 72, { eye: eye, pxPerM: pxPerMetre() })
        if (i < n / 3) continue
        ms.push(performance.now() - a)
        band.push(s.stats.bandMs)
      }
      ms.sort((a, b) => a - b)
      band.sort((a, b) => a - b)
      const q = (a, f) => Math.round(a[Math.min(a.length - 1, Math.floor(a.length * f))] * 100) / 100
      return { steps: ms.length, median_ms: q(ms, 0.5), p95_ms: q(ms, 0.95), band_median_ms: q(band, 0.5), near: s.stats.near, mid: s.stats.mid, far: s.stats.far, dot: s.stats.dot }
    },
    steer: ({ id, ...rest }) => sys().steer(id, rest),
    head(id) {
      const p = d?.system?.find(id)
      return p && !p.indoors ? toWorld([p.x, p.y + p.body.H * 0.93, p.z]) : null
    },
  }
  return {
    update,
    facade,
    /** People out of doors and walking (within r metres of Drift's local x, z when given). */
    walkingNear(x, z, r = Infinity) {
      if (!d?.system) return 0
      return d.system.people.filter((p) => !p.indoors && p.activity === 'walk' && Math.hypot(p.x + d.mx - x, p.z + d.mz - z) < r).length
    },
    /**
     * The walkers nearest Drift's local (x, z) within r metres, at most n: [{ id, x, z, phase, person }] in Drift's
     * local metres (the sound's footfalls, titan-sound.js).
     */
    walkers(x, z, r = 30, n = 16) {
      if (!d?.system) return []
      const out = []
      for (const p of d.system.people) {
        if (p.indoors || !(p.speed > 0.2)) continue
        const px = p.x + d.mx,
          pz = p.z + d.mz,
          dist = Math.hypot(px - x, pz - z)
        if (dist < r) out.push({ id: p.id, x: px, z: pz, phase: p.phase, person: p, dist })
      }
      return out.sort((a, b) => a.dist - b.dist).slice(0, n)
    },
    stats,
    dispose: drop,
  }
  function stats() {
      const s = d?.system?.stats
      return {
        district: d ? [d.bx, d.bz] : null,
        builds,
        build_ms: d?.buildMs != null ? Math.round(d.buildMs) : null,
        // the last district built over frames: frames, ms of build in all, the longest step (ms)
        build_spread: lastSpread,
        dormant,
        people: d?.system?.people.length ?? 0,
        cpu_ms: Math.round(ms.last * 100) / 100,
        cpu_ms_smooth: Math.round(ms.smooth * 100) / 100,
        budget_ms: T.budgetMs,
        ...(s ? { near: s.near, bodies: s.bodies, mid: s.mid, far: s.far, dot: s.dot, hidden: s.hidden, indoors: s.indoors, levels_px: [Math.round(s.nearPx), Math.round(s.midPx), T.lod.farPx, T.lod.dotPx], rings_m: d.system.rings(), system_ms: Math.round(s.ms * 100) / 100 } : {}),
        drawn: d?.bodies ? { ...d.bodies.counts } : null,
        rooms: Object.fromEntries([...inRooms].map(([id, rc]) => [id, { people: rc.system.people.length, visible: rc.group.visible, drawn: { ...rc.bodies.counts } }])),
      }
  }
}
