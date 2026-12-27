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
import { createTraffic, random, TRAFFIC_TIERS } from '../engine/traffic/traffic.js'
import { createTrafficView } from '../engine/traffic/traffic-view.js'
import { createTrafficDots } from '../engine/traffic/traffic-dots.js'
import { crowdHails } from '../engine/traffic/hails.js'
import { trafficFacade } from '../engine/traffic/tools.js'
import { tunnelIndex } from '../engine/traffic/tunnels.js'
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
  // v: the key's value (null when absent)
  const int = (v, d, max) => {
    if (v == null) return d
    if (v === 'off') return 0
    const n = Math.floor(Number(v))
    return Number.isFinite(n) && n >= 0 ? Math.min(max, n) : d
  }
  const count = int(q.get('traffic'), small ? 400 : 1500, 8000)
  const cabs = Math.min(count, int(q.get('cabs'), Math.round(count * (small ? 0.2 : 0.12)), 8000))
  const rank = int(q.get('rank'), 3, 24)
  const live = q.has('cablive') ? q.get('cablive').split(',').map(Number) : []
  const budget = {
    near: Number.isInteger(live[0]) && live[0] >= 0 ? Math.min(24, live[0]) : (small ? SMALL_BUDGET : LIVE_BUDGET).near,
    mid: Number.isInteger(live[1]) && live[1] >= 0 ? Math.min(24, live[1]) : (small ? SMALL_BUDGET : LIVE_BUDGET).mid,
  }
  if (Number.isFinite(live[2]) && live[2] >= 0) budget.pixels = live[2]
  return {
    // ?traffic=0 keeps the rank's cabs (a still scene for measurements); ?traffic=0&rank=0 is none at all
    on: count > 0 || rank > 0,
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
 * roadY(x, z), scale (world units a metre), options (trafficOptions), contact (the contact world, or null),
 * toLocal(lon, lat) -> [x, y, z] metres (the tools' lon, lat goals) }.
 * Resolves to { traffic, graph, stream, view(camera), stats() } once the first roads are in.
 */
export async function addTraffic(world, { filesNear, load, centre, roadY, scale, options, contact = null, toLocal = null, underData = null }) {
  const graph = createLaneGraph({ side: 'left', ...options.carriageway })
  const stream = createRoadStream(graph, { filesNear, load, radius: options.radius })
  await stream.update(world.simulationEye?.[0] ?? centre[0], world.simulationEye?.[2] ?? centre[1])
  let places = roadPlaces(graph)
  // the people's doors are places too (the street crowd's homes and workplaces)
  const crowdPlaces = () => world.characterSystem?.system?.places?.list?.filter((p) => p.kind === 'home' || p.kind === 'work') ?? []
  const people = () => world.characterSystem?.system?.people ?? []
  // Finish route searches within the tick for the small resident fleet.
  // A wall-clock cutoff can change which exit a car takes at a junction.
  const tier = TRAFFIC_TIERS[options.tier] ?? options.tier
  const localFleet = world.simulationEye && options.count + (options.rank ?? 0) <= 24
  const traffic = createTraffic(graph, {
    count: options.count,
    taxis: options.cabs,
    taxi: 'cab',
    seed: 11,
    tier: localFleet ? { ...tier, planMs: Infinity, farMs: Infinity } : options.tier,
    places: () => (crowdPlaces().length ? places.concat(crowdPlaces()) : places),
    ranks: options.rank ? [{ id: 'rank:one-canada-square', name: 'the rank by One Canada Square', x: centre[0], z: centre[1], slots: options.rank, fill: options.rank }] : [],
    obstacles: (c, range) => obstacleAhead(c, range),
    groundAt: roadY,
  })
  traffic.populate()
  // tunnels: Moglob's below-ground data gives the links in a tunnel their level (the road tiles have no tunnel tag;
  // engine/traffic/tunnels.js). Until it loads (or where it has no line) a road is at street level.
  const tunnels = { index: null, unmatched: [] }
  if (underData)
    Promise.resolve(typeof underData === 'function' ? underData() : underData)
      .then((data) => {
        if (!data) return
        tunnels.index = tunnelIndex(data)
        traffic.setLevels((L) => belowStreet(tunnels.index.level(L), L, roadY))
        tunnels.unmatched = tunnels.index.unmatched(graph.links)
      })
      .catch(() => {})
  graph.on(() => (places = roadPlaces(graph)))

  // people in the lane ahead (the street crowd), and the contact layer's big bodies (Crumble, Bramble, the Parkie)
  const half = 1.25
  function obstacleAhead(c, range) {
    // in a tunnel: nobody of the street above is in the way
    if (c.under) return Infinity
    let best = contact ? contact.ahead(c.x, c.z, c.yaw, { range, half, kinds: ['crumble', 'donkey', 'parkie', 'dog'] }) : Infinity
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
  // every other car as a dot of at least a few pixels (the aerial view: streams of moving points)
  const dots = createTrafficDots({ max: Math.ceil(options.count * 1.6) + (options.rank ?? 0) + 256 })
  root.add(dots.mesh)
  world.add('moglobTraffic', root, null, 'Traffic')
  world.cleanup(() => {
    Object.values(fleets).forEach((f) => f.dispose())
    dots.dispose()
  })
  // cars in a tunnel are drawn only when the ground is see-through (the compositor's below-ground layer,
  // ?comp=under; compositor-view.js sets world.belowGround)
  const view = createTrafficView(traffic, { fleets, slots: options.slots, distance: options.distances[2], hidden: (c) => c.under && !world.belowGround, dots })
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
    const near = traffic.cars.filter((c) => c.tier === 'near' && !c.under)
    // The renderer writes c.d2 and may skip culled cars. A camera cut must
    // not reassign the contact slots or zero the velocity of a moving car.
    const anchor = world.simulationEye
    const distance2 = anchor ? (c) => (c.x - anchor[0]) ** 2 + (c.z - anchor[2]) ** 2 : (c) => c.d2 ?? 0
    near.sort((a, b) => distance2(a) - distance2(b))
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i],
        c = near[i]
      if (!c) {
        b.active = false
        owner.delete(b)
        continue
      }
      const was = owner.get(b)
      if (was?.c !== c) contact.space?.reset(b)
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
    traffic.step(dt, world.simulationEye ?? eye)
    const sys = world.characterSystem?.system
    if (sys && !hails) hails = crowdHails(traffic, sys, { rand: world.simulationEye ? random(11) : Math.random })
    hails?.step(dt)
    if (world.simulationEye) parkie?.view(lastCamera, dt)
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
  let lastCamera = null
  let lastView = performance.now()
  function update(camera) {
    const now = performance.now()
    const frameDt = Math.min(0.1, (now - lastView) / 1000)
    lastView = now
    lastCamera = camera
    eye[0] = camera.position.x / scale
    eye[1] = camera.position.y / scale
    eye[2] = camera.position.z / scale
    // the roads follow the eye (every 2 s at most; Greater London only: the frame is flat to about 30 km)
    const [x, y, z] = world.simulationEye ?? eye
    if (now - streamAt > 2000 && Math.hypot(x, z) < 30000 && y - roadY(x, z) < 2500) {
      const c = stream.centre
      if (!c || Math.hypot(c[0] - x, c[1] - z) > 150) {
        streamAt = now
        eyeMoved = true
        stream.update(x, z)
      }
    }
    if (parkie && !world.simulationEye) parkie.view(camera, frameDt)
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
    /** The cabs waiting at the rank, front first ({ x, y, z, yaw } in metres; the measurement scripts aim at them). */
    get rank() {
      return traffic.ranks[0]?.queue.filter((c) => c.state === 'rank') ?? []
    },
    /** The cab fleet's draw stats (vehicle-sdf.js). */
    fleet: fleets.cab,
    view: update,
    places: () => places,
    tunnels,
    stats: () => ({ ...traffic.stats, under: traffic.cars.reduce((n, c) => n + (c.under ? 1 : 0), 0), graph: graph.stats(), stream: { ...stream.stats }, drawn: { ...view.stats }, streamed: eyeMoved }),
  }
  world.traffic = trafficFacade(world, out, { scale, toLocal })
  return out
}

/**
 * A tunnel level from the data, kept only when the link is below the street: no end above the road surface, and
 * one end 2 m or more under it (the data also has covered ways at street level and passages under the raised
 * decks of Canary Wharf, which stay as they are).
 */
export function belowStreet(level, L, roadY) {
  if (!level) return null
  const ga = roadY(L.ax, L.az),
    gb = roadY(L.bx, L.bz)
  const ya = Math.min(level[0], ga),
    yb = Math.min(level[1], gb)
  return ya < ga - 2 || yb < gb - 2 ? [ya, yb] : null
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
      if (camera) eye.copy(camera.position).divideScalar(scale)
      parkies.update(
        // the unit's own eye and bubble read the camera on screen (the data camera carries it on a mirrored Earth -1)
        camera?.userData?.real ?? camera,
        (u) => {
          const st = u.mind.state
          const sp = along(st.x, st.z)
          // cabs coming in to the rank, and cars on the rank's road behind the bot (that it could stop)
          const arrivals = rank.queue.filter((c) => c.state === 'drive' || c.state === 'pull').filter((c) => Math.hypot(c.x - st.x, c.z - st.z) < 50).map((c) => ({ id: c.id, x: c.x, z: c.z }))
          const passing = []
          for (const list of L.cars) for (const c of list) if (c.s < sp - 12 && c.s > sp - 60 && c.job !== 'rank') passing.push({ id: c.id, x: c.x, z: c.z, lane: graph.lanePoint(rank.link, sp, c.lane, [0, 0]) })
          const people = !world.simulationEye && eye.y - roadY(eye.x, eye.z) < 2.6 ? [{ x: eye.x, z: eye.z }] : []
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
