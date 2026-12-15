// Traffic in #moglob: self-driving cars and cabs on Moglob's OpenStreetMap road
// tiles (via Overture, ODbL), streamed in and out round the eye into the shared
// lane graph (engine/traffic/), on the left. Private cars drive between real
// places (named streets, the street crowd's doors); yellow cabs answer the
// crowd's hails and wait at the rank by One Canada Square, where Parkie 17
// marshals them (parkie.js). Cars stop for people, Crumble, Bramble and the
// Parkie (the contact layer, moglob-contact.js), turn back when a road stays
// blocked, park at the kerb. Drawn by the SDF vehicle fleets (vehicle-sdf.js):
// the cab scene, and the same scene with a private car's paint and no roof sign.
// Keys: ?traffic=<n> cars (0: none), ?cabs=<n> of them cabs, ?rank=<n> rank
// slots, ?cablive=<near>,<mid>[,<px>] the live SDF budget, ?edit=cab|car.
// Docs: docs/traffic-20261215.md (and docs/vehicles-20261215.md for the cab).
import { Group, Vector3 } from 'three'
import cab from '../../public/vehicles/cab.json' with { type: 'json' }
import { LOD_DISTANCES } from '../engine/vehicles.js'
import { LIVE_BUDGET, SMALL_BUDGET, createSdfFleet } from '../engine/vehicle-sdf.js'
import { createLaneGraph } from '../engine/traffic/lanes.js'
import { createRoadStream } from '../engine/traffic/road-stream.js'
import { createTraffic } from '../engine/traffic/traffic.js'
import { createTrafficView } from '../engine/traffic/traffic-view.js'
import { crowdHails } from '../engine/traffic/hails.js'
import { addParkies } from './parkie.js'

/** Quest and phone tiers: the near model to 20 m, the mid one to 90 m, the box to 360 m. */
export const SMALL_LOD = Object.freeze([20, 90, 360])

/**
 * Options from the route hash: { on, count, cabs, rank, radius, slots, distances, budget, edit, tier }
 * (fewer cars, a smaller radius and fewer drawn on the quest and phone tiers and with ?lite).
 */
export function trafficOptions(hash = globalThis.location?.hash ?? '', tier = '') {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const small = /quest|phone/.test(tier) || q.has('lite')
  const int = (k, d, max) => {
    if (!q.has(k)) return d
    const v = q.get(k)
    if (v === 'off') return 0
    const n = Math.floor(Number(v))
    return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : d
  }
  const count = int('traffic', small ? 400 : 1500, 8000)
  const cabs = Math.min(count, int('cabs', Math.round(count * (small ? 0.2 : 0.12)), 8000))
  const rank = int('rank', 3, 24)
  const live = q.has('cablive') ? q.get('cablive').split(',').map(Number) : []
  const budget = {
    near: Number.isInteger(live[0]) && live[0] >= 0 ? Math.min(24, live[0]) : (small ? SMALL_BUDGET : LIVE_BUDGET).near,
    mid: Number.isInteger(live[1]) && live[1] >= 0 ? Math.min(24, live[1]) : (small ? SMALL_BUDGET : LIVE_BUDGET).mid,
  }
  if (Number.isFinite(live[2]) && live[2] >= 0) budget.pixels = live[2]
  return {
    on: count > 0,
    count,
    cabs,
    rank,
    // the roads loaded round the eye (metres) and the cars drawn of each kind
    radius: small ? 900 : 1500,
    slots: small ? { cab: 48, car: 72 } : { cab: 120, car: 240 },
    distances: small ? SMALL_LOD : LOD_DISTANCES,
    budget,
    edit: q.get('edit') === 'cab' ? 'cab' : q.get('edit') === 'car' ? 'car' : null,
    tier: small ? 'small' : 'desktop',
  }
}

/** The private car: the cab scene with a private car's paint and the roof sign off (a parameter patch). */
export function carDocument(doc = cab) {
  const d = structuredClone(doc)
  d.title = 'Car'
  d.description = 'A private car of the city traffic: the cab scene, dark blue paint, no roof sign.'
  d.params.paint.value = [0.03, 0.06, 0.13]
  d.params.paint.description = 'Paint (dark blue)'
  d.params.roofSign.value = 0
  return d
}

/** Real places to drive to: each named street once, at the middle of its longest link. [{ id, name, x, z }] */
export function roadPlaces(graph) {
  const best = new Map()
  for (const L of graph.links) {
    if (!L || !L.name || L.len < 25) continue
    const b = best.get(L.name)
    if (!b || L.len > b.len) best.set(L.name, L)
  }
  return [...best.values()].map((L) => ({ id: 'street:' + L.name, name: L.name, x: (L.ax + L.bx) / 2, z: (L.az + L.bz) / 2 }))
}

/**
 * Add the traffic. ctx: { filesNear(x, z, r), load(key) -> Promise<roads in metres>, centre: [x, z] (the site),
 * roadY(x, z), scale (world units a metre), options (trafficOptions), contact (the contact world, or null) }.
 * Resolves to { traffic, graph, stream, view(camera), stats() } once the first roads are in.
 */
export async function addTraffic(world, { filesNear, load, centre, roadY, scale, options, contact = null }) {
  const graph = createLaneGraph({ side: 'left' })
  const stream = createRoadStream(graph, { filesNear, load, radius: options.radius })
  await stream.update(centre[0], centre[1])
  let places = roadPlaces(graph)
  // the people's doors are places too (the street crowd's homes and workplaces)
  const crowdPlaces = () => world.characterSystem?.system?.places?.list?.filter((p) => p.kind === 'home' || p.kind === 'work') ?? []
  const people = () => world.characterSystem?.system?.people ?? []
  const traffic = createTraffic(graph, {
    count: options.count,
    taxis: options.cabs,
    taxi: 'cab',
    seed: 11,
    tier: options.tier,
    places: () => (crowdPlaces().length ? places.concat(crowdPlaces()) : places),
    ranks: options.rank ? [{ id: 'rank:one-canada-square', name: 'the rank by One Canada Square', x: centre[0], z: centre[1], slots: options.rank }] : [],
    obstacles: (c, range) => obstacleAhead(c, range),
    groundAt: roadY,
  })
  traffic.populate()
  graph.on(() => (places = roadPlaces(graph)))

  // people in the lane ahead (the street crowd), and the contact layer's big bodies (Crumble, Bramble, the Parkie)
  const half = 1.25
  function obstacleAhead(c, range) {
    let best = contact ? contact.ahead(c.x, c.z, c.yaw, { range, half, kinds: ['crumble', 'donkey', 'parkie'] }) : Infinity
    const s = Math.sin(c.yaw),
      k = Math.cos(c.yaw)
    for (const p of people()) {
      if (p.indoors) continue
      const dx = p.x - c.x,
        dz = p.z - c.z
      if (dx * dx + dz * dz > range * range) continue
      const along = dx * s + dz * k,
        side = dx * k - dz * s
      if (along > 0 && Math.abs(side) < half + 0.35) best = Math.min(best, along - 0.3)
    }
    return best
  }

  // the fleets: cabs, and private cars (the same scene with another paint)
  const root = new Group()
  root.name = 'Moglob traffic'
  root.scale.setScalar(scale)
  const fleets = {
    cab: createSdfFleet({ doc: cab, world, max: options.slots.cab, name: 'Cabs', budget: options.budget, distances: options.distances }),
    car: createSdfFleet({ doc: carDocument(cab), world, max: options.slots.car, name: 'Cars', budget: options.budget, distances: options.distances }),
  }
  for (const f of Object.values(fleets)) root.add(f.root)
  world.add('moglobTraffic', root, null, 'Traffic')
  world.cleanup(() => Object.values(fleets).forEach((f) => f.dispose()))
  const view = createTrafficView(traffic, { fleets, slots: options.slots, distance: options.distances[2] })
  // ?edit=cab or ?edit=car: the Node editor edits that scene; Apply recompiles it for every car of the kind
  const edited = options.edit ? fleets[options.edit] : null
  if (edited?.setDocument)
    world.character = {
      editKey: options.edit,
      getGraph: () => structuredClone(edited.document),
      setGraph: (doc) => {
        edited.setDocument(doc)
        world.revision++
      },
      get anatomy() {
        return edited.anatomy
      },
    }

  // near cars are kinematic bodies of the contact layer: the people step round them, Crumble feels them
  const bodies = contact ? Array.from({ length: 24 }, (_, i) => contact.add({ id: 'car-body-' + i, kind: 'cab', kinematic: true })) : []
  const owner = new Map()
  function syncBodies(dt) {
    const near = traffic.cars.filter((c) => c.tier === 'near')
    near.sort((a, b) => (a.d2 ?? 0) - (b.d2 ?? 0))
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i],
        c = near[i]
      if (!c) {
        b.active = false
        owner.delete(b)
        continue
      }
      const was = owner.get(b)
      b.vx = was && was.c === c && dt > 0 ? (c.x - was.x) / dt : 0
      b.vz = was && was.c === c && dt > 0 ? (c.z - was.z) / dt : 0
      b.x = c.x
      b.z = c.z
      b.yaw = c.yaw
      b.active = true
      b.car = c.id
      owner.set(b, { c, x: c.x, z: c.z })
    }
  }
  if (contact) contact.sources.push(syncBodies)

  // the crowd hails cabs (when the street crowd is there)
  let hails = null
  const eye = [centre[0], 2, centre[1]]
  let streamAt = performance.now(),
    eyeMoved = false
  world.animate((_, dt) => {
    traffic.step(dt, eye)
    const sys = world.characterSystem?.system
    if (sys && !hails) hails = crowdHails(traffic, sys, { rand: Math.random })
    hails?.step(dt)
    if (traffic.cars.length) world.revision++
  })

  // Parkie 17 marshals the rank (parkie.js, docs/parkie-20261215.md)
  const rank = traffic.ranks[0]
  const parkie = rank && rank.link >= 0 ? rankParkie(world, { root, traffic, rank, roadY, scale }) : null
  if (contact && parkie) {
    // the Parkie is a kinematic body too (people step round it; cars stop for it)
    const units = parkie.parkies.units
    const robots = units.map((u) => contact.add({ id: u.id, kind: 'parkie', kinematic: true }))
    const last = new Map()
    contact.sources.push((dt) =>
      units.forEach((u, i) => {
        const b = robots[i],
          s = u.mind.state
        const p = last.get(b)
        b.vx = p && dt > 0 ? (s.x - p[0]) / dt : 0
        b.vz = p && dt > 0 ? (s.z - p[1]) / dt : 0
        last.set(b, [s.x, s.z])
        b.x = s.x
        b.z = s.z
        b.yaw = s.yaw
      }),
    )
  }
  let frameDt = 0
  let lastView = performance.now()
  function update(camera) {
    const now = performance.now()
    frameDt = Math.min(0.1, (now - lastView) / 1000)
    lastView = now
    eye[0] = camera.position.x / scale
    eye[1] = camera.position.y / scale
    eye[2] = camera.position.z / scale
    // the roads follow the eye (every 2 s at most; Greater London only: the frame is flat to about 30 km)
    if (now - streamAt > 2000 && Math.hypot(eye[0], eye[2]) < 30000 && eye[1] - roadY(eye[0], eye[2]) < 2500) {
      const c = stream.centre
      if (!c || Math.hypot(c[0] - eye[0], c[1] - eye[2]) > 150) {
        streamAt = now
        eyeMoved = true
        stream.update(eye[0], eye[2])
      }
    }
    if (parkie) parkie.view(camera, frameDt)
    const sunUp = world.sky?.sunUp ?? (world.preset?.night ? -1 : 1)
    return view.update(eye, sunUp, { fov: camera.fov, height: globalThis.innerHeight })
  }
  const out = {
    traffic,
    graph,
    stream,
    fleets,
    parkie,
    get hails() {
      return hails
    },
    view: update,
    stats: () => ({ ...traffic.stats, graph: graph.stats(), stream: { ...stream.stats }, drawn: { ...view.stats }, streamed: eyeMoved }),
  }
  world.traffic = trafficFacade(world, out, { scale, groundY: roadY })
  return out
}

/**
 * The tools' view of the traffic (webmcp-world.js reads world.traffic): vehicles listed with the characters,
 * located for follow=, steered by steer_character (a place, a point, the rank, stop, release), and hails for people.
 */
export function trafficFacade(world, t, { scale, groundY, toLocal = null }) {
  const traffic = t.traffic
  const at = (c) => [c.x * scale, (c.y + 1.2) * scale, c.z * scale]
  return {
    traffic,
    stats: t.stats,
    characters(x, z, n = 8) {
      return traffic.near(x / scale, z / scale, 600, n).map((c) => ({ ...traffic.describe(c), name: c.id, at: at(c) }))
    },
    locate(id) {
      const c = traffic.find(String(id).toLowerCase())
      return c ? at(c) : null
    },
    find: (id) => traffic.find(String(id).toLowerCase()),
    /** steer_character for a vehicle: { goal, lon, lat, east_m, north_m, action }. */
    steer(id, a, { places = [] } = {}) {
      const c = traffic.find(String(id).toLowerCase())
      if (!c) throw new Error('Unknown vehicle ' + JSON.stringify(id) + '.')
      if (a.action === 'stop') return traffic.steer(c, 'stop')
      if (a.action === 'wander') return traffic.steer(c, 'release')
      if (a.lon != null || a.lat != null) {
        if (!toLocal || a.lon == null || a.lat == null) throw new Error('Give both lon and lat.')
        const [x, , z] = toLocal(a.lon, a.lat)
        return traffic.steer(c, { x, z, name: a.lat.toFixed(5) + ', ' + a.lon.toFixed(5) })
      }
      if (a.east_m != null || a.north_m != null) return traffic.steer(c, { x: c.x + (a.east_m ?? 0), z: c.z - (a.north_m ?? 0), name: 'a point' })
      const g = String(a.goal ?? '')
      if (g === 'rank') return traffic.steer(c, 'rank')
      if (g === 'wander' || g === 'home') return traffic.steer(c, 'release')
      if (g.startsWith('place:')) {
        const id2 = g.slice(6)
        const p = places.find((q) => q.id === id2) ?? world.characterSystem?.system?.places?.get?.(id2)
        if (!p) throw new Error('Unknown place ' + JSON.stringify(id2) + ' (street:<name> or a door id).')
        return traffic.steer(c, { x: p.front?.[0] ?? p.x, z: p.front?.[1] ?? p.z, name: p.name ?? p.id })
      }
      throw new Error('A vehicle takes goal place:<id> or rank or wander, lon and lat, east_m and north_m, or action stop or wander.')
    },
    /** A person hails a cab (to place id, or their goal's place). */
    hail(personId, placeId = null) {
      const h = t.hails
      if (!h) throw new Error('No crowd here to hail a cab.')
      return h.hailFor(personId, placeId)
    },
    vehicleGoals: ['place:<street:name or door id>', 'rank', 'wander'],
  }
}

/** Parkie 17 on the pavement behind the rank, facing the road: waves cabs in, steps out to stop one, grumbles. */
function rankParkie(world, { root, traffic, rank, roadY, scale }) {
  const graph = traffic.graph
  const L = graph.links[rank.link]
  const s0 = rank.s - (rank.slots - 1) * 6.2,
    s1 = rank.s
  const mid = (s0 + s1) / 2
  const home = traffic.kerbPoint(rank.link, Math.max(0, Math.min(L.len, mid)), 2.6)
  const beatA = traffic.kerbPoint(rank.link, Math.max(0, s0 - 4), 2.4),
    beatB = traffic.kerbPoint(rank.link, Math.min(L.len, s1 + 4), 2.4)
  // facing the road: from the pavement towards the lane
  const lane = graph.lanePoint(rank.link, mid, 0, [0, 0])
  const units = [
    {
      id: 'parkie-17',
      number: 17,
      wear: 0.12,
      dents: 1,
      tool: 0,
      job: 'rank',
      // On Earth -1 (the mirrored Earth, docs/multiverse-20261215.md): the same unit, deranged: worn to
      // the limit, dented all over, the lit baton in place of the paddle, contrary orders and glitches.
      bodies: { 'earth-1': { wear: 0.6, dents: 1.6, tool: 1, temper: 'deranged' } },
      home: { x: home[0], z: home[1], yaw: Math.atan2(lane[0] - home[0], lane[1] - home[1]) },
      beat: [beatA, beatB],
    },
  ]
  const parkies = addParkies(world, { root, groundY: (x, z) => roadY(x, z), sunUp: () => world.sky?.sunUp ?? (world.preset?.night ? -1 : 1) }, units)
  const along = (x, z) => (x - L.ax) * L.dx + (z - L.az) * L.dz
  const eye = new Vector3()
  let stop = null
  return {
    parkies,
    view(camera, dt) {
      eye.copy(camera.position).divideScalar(scale)
      parkies.update(
        camera,
        (u) => {
          const st = u.mind.state
          const sp = along(st.x, st.z)
          // cabs coming in to the rank, and cars on the rank's road behind the bot (that it could stop)
          const arrivals = rank.queue.filter((c) => c.state === 'drive' || c.state === 'pull').filter((c) => Math.hypot(c.x - st.x, c.z - st.z) < 50).map((c) => ({ id: c.id, x: c.x, z: c.z }))
          const passing = []
          for (const list of L.cars) for (const c of list) if (c.s < sp - 12 && c.s > sp - 60 && c.job !== 'rank') passing.push({ id: c.id, x: c.x, z: c.z, lane: graph.lanePoint(rank.link, sp, c.lane, [0, 0]) })
          const people = eye.y - roadY(eye.x, eye.z) < 2.6 ? [{ x: eye.x, z: eye.z }] : []
          return { arrivals, passing, people }
        },
        dt,
      )
      const hold = parkies.units[0].mind.state.hold
      if (stop) traffic.stops.splice(traffic.stops.indexOf(stop), 1)
      stop = hold ? { link: rank.link, s: along(hold.x, hold.z) } : null
      if (stop) traffic.stops.push(stop)
    },
  }
}
