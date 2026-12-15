// Cabs in #moglob: a nod to London's Docklands standing in for a US city in
// films. Yellow cabs drive Moglob's road network round Canary Wharf (the roads
// Crumble walks; OpenStreetMap via Overture) on the left, at 20 to 30 mph,
// stopping at junctions, lit after dark; three wait at a rank by One Canada
// Square. The cab is an SDF scene (public/vehicles/cab.json, engine/vehicle-sdf.js):
// live instanced fields near the eye, a mesh baked from the same scene further
// away. ?cabs=0 turns them off, ?cabs=<n> sets the number driving,
// ?edit=cab gives the Node editor the cab (all cabs change live), ?cablive=<near>,<mid>[,<pixels>]
// sets the live budget, ?rank=<n> parks n cabs at the rank (two lanes; for
// measuring), ?vehicles=mesh draws the old triangle model (for comparison).
// docs/vehicles-20261215.md. The rank turns over (rankCycle: a cab pulls out,
// a new one pulls in) and Parkie 17, a civic robot (parkie.js,
// docs/parkie-20261215.md), marshals it: waves cabs in, steps out to stop one,
// grumbles. On Earth -1 the same unit is deranged (parkie-mind.js temper; parkies.setBody).
import { Group, Quaternion, Vector3 } from 'three'
import cab from '../../public/vehicles/cab.json' with { type: 'json' }
import { CAB } from '../engine/vehicle-model.js'
import { LOD_DISTANCES, createDrivers, createFleet, drivableNetwork, rankSlots } from '../engine/vehicles.js'
import { LIVE_BUDGET, SMALL_BUDGET, createSdfFleet } from '../engine/vehicle-sdf.js'
import { roadGraph } from './moglob-roads.js'
import { addParkies } from './parkie.js'

/** Quest and phone tiers: the near model to 20 m, the mid one to 90 m, the box to 360 m. */
export const SMALL_LOD = Object.freeze([20, 90, 360])

/** Options from the route hash: { on, count, rank, distances, budget, mesh, edit } (fewer and simpler on the quest and phone tiers). */
export function cabOptions(hash = globalThis.location?.hash ?? '', tier = '') {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const v = q.get('cabs')
  const small = /quest|phone/.test(tier) || q.has('lite')
  const distances = small ? SMALL_LOD : LOD_DISTANCES
  const live = q.has('cablive') ? q.get('cablive').split(',').map(Number) : []
  const budget = {
    near: Number.isInteger(live[0]) && live[0] >= 0 ? Math.min(24, live[0]) : (small ? SMALL_BUDGET : LIVE_BUDGET).near,
    mid: Number.isInteger(live[1]) && live[1] >= 0 ? Math.min(24, live[1]) : (small ? SMALL_BUDGET : LIVE_BUDGET).mid,
  }
  if (Number.isFinite(live[2]) && live[2] >= 0) budget.pixels = live[2]
  const mesh = q.get('vehicles') === 'mesh'
  const edit = q.get('edit') === 'cab'
  const r = Number(q.get('rank'))
  const rank = q.has('rank') && Number.isInteger(r) && r >= 0 ? Math.min(24, r) : 3
  if (v === '0' || v === 'off') return { on: rank > 0 && q.has('rank'), count: 0, rank: q.has('rank') ? rank : 0, distances, budget, mesh, edit }
  const n = Number(v)
  return { on: true, count: Number.isFinite(n) && n > 0 ? Math.min(24, Math.floor(n)) : small ? 5 : 8, rank, distances, budget, mesh, edit }
}

/**
 * The rank's turnover: one cab at a time pulls out of its slot and drives off, and some seconds later a new one
 * pulls in from behind. Pure: rankCycle(n, seed) gives step(dt) -> [{ along, out, hidden, phase }] per slot:
 * along (metres forward of the slot), out (metres towards the centre line, 0 at the kerb).
 */
export function rankCycle(n, seed = 3) {
  let a = seed >>> 0
  const rnd = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296)
  const slots = Array.from({ length: n }, () => ({ phase: 'parked', t: 0, along: 0, out: 0, hidden: false }))
  let wait = 25 + 20 * rnd(),
    busy = null
  const ease = (u) => u * u * (3 - 2 * u)
  function step(dt) {
    if (!(dt > 0) || !n) return slots
    dt = Math.min(dt, 0.1)
    if (!busy && (wait -= dt) <= 0) {
      busy = slots[Math.floor(rnd() * n)]
      busy.phase = 'leaving'
      busy.t = 0
    }
    if (busy) {
      const s = busy
      s.t += dt
      if (s.phase === 'leaving') {
        s.out = 2.4 * ease(Math.min(1, s.t / 3))
        s.along = 0.8 * s.t * s.t
        if (s.t > 9) Object.assign(s, { phase: 'away', t: 0, hidden: true, gone: 6 + 8 * rnd() })
      } else if (s.phase === 'away') {
        if (s.t > s.gone) Object.assign(s, { phase: 'arriving', t: 0, hidden: false })
      } else if (s.phase === 'arriving') {
        const u = Math.min(1, s.t / 10)
        // decelerating in from 45 m behind, in to the kerb over the last 40 %
        s.along = -45 * (1 - u) ** 3
        s.out = 2.4 * (1 - ease(Math.max(0, (u - 0.6) / 0.4)))
        if (u >= 1) {
          Object.assign(s, { phase: 'parked', t: 0, along: 0, out: 0 })
          busy = null
          wait = 30 + 45 * rnd()
        }
      }
    }
    return slots
  }
  return { slots, step }
}

/**
 * Add the cabs to a Moglob world. roads: decoded road lines; toLocal: frame.toLocal;
 * centre: [x, z] metres of the site; roadY(x, z): the road surface (metres); scale: world units a metre.
 * Returns { fleet, drivers, net, rank, view(camera) } or null when there is no drivable network.
 */
export function addCabs(world, { roads, toLocal, centre, roadY, scale, options }) {
  const graph = roadGraph(roads, toLocal, { near: centre, radius: 520 })
  const net = drivableNetwork(graph)
  if (net.edges.length < 4) return null
  // a rank of more than three (?rank=<n>) parks in two lanes, 6.2 m apart along the kerb
  const lanes = options.rank > 3 ? 2 : 1
  const slots = rankSlots(net, centre, { n: Math.ceil(options.rank / lanes), kerb: 2.7 })
  const rank = []
  for (let k = 0; k < options.rank && slots.length; k++) {
    const s = slots[Math.floor(k / lanes) % slots.length]
    const lane = k % lanes
    // the second lane 2.4 m further from the kerb (towards the centre line)
    rank.push({ ...s, x: s.x - Math.cos(s.yaw) * 2.4 * lane, z: s.z + Math.sin(s.yaw) * 2.4 * lane })
  }
  // traffic past the rank keeps a metre further out
  const laneShift = new Map(rank.length ? [[rank[0].edge, -1.2]] : [])
  // a stop point a Parkie sets while it blocks: { edge, s } (metres along the edge)
  let stopAt = null
  const hold = (d, N) => {
    if (!stopAt) return Infinity
    if (d.e === stopAt.edge && d.s < stopAt.s) return stopAt.s - d.s
    if (d.next === stopAt.edge) return N + stopAt.s
    return Infinity
  }
  const drivers = createDrivers(net, { count: options.count, side: 'left', seed: 11, near: centre, laneShift, hold })
  const n = drivers.drivers.length
  const max = n + rank.length
  const fleet = options.mesh
    ? createFleet({ spec: CAB, max, name: 'Cabs', distances: options.distances })
    : createSdfFleet({ doc: cab, world, max, name: 'Cabs', budget: options.budget, distances: options.distances })
  const root = new Group()
  root.name = 'Moglob cabs'
  root.scale.setScalar(scale)
  root.add(fleet.root)
  world.add('moglobCabs', root, null, 'Cabs')
  world.cleanup(() => fleet.dispose())
  // ?edit=cab: the Node editor edits the cab scene; Apply recompiles it for every cab (live and baked).
  if (options.edit && fleet.setDocument)
    world.character = {
      editKey: 'cab',
      getGraph: () => structuredClone(fleet.document),
      setGraph: (doc) => {
        fleet.setDocument(doc)
        world.revision++
      },
      get anatomy() {
        return fleet.anatomy
      },
    }
  const P = new Vector3(),
    Q = new Quaternion(),
    up = new Vector3(0, 1, 0),
    eye = new Vector3()
  const cycle = rankCycle(rank.length)
  let frameDt = 0
  world.animate((_, dt) => {
    drivers.step(dt)
    cycle.step(dt)
    frameDt += dt ?? 0
  })
  // Parkie 17 on the pavement behind the rank, facing the road (parkie.js)
  const parkie = rank.length ? rankParkie(world, { root, net, rank, roadY, drivers, scale }) : null
  function view(camera) {
    for (let i = 0; i < n; i++) {
      const d = drivers.drivers[i]
      P.set(d.x, roadY(d.x, d.z), d.z)
      Q.setFromAxisAngle(up, d.yaw)
      fleet.place(i, P, Q, { steer: d.steer, spin: d.spin })
    }
    rank.forEach((r, k) => {
      const c = cycle.slots[k] ?? { along: 0, out: 0, hidden: false }
      const x = r.x + Math.sin(r.yaw) * c.along - Math.cos(r.yaw) * c.out,
        z = r.z + Math.cos(r.yaw) * c.along + Math.sin(r.yaw) * c.out
      r.y = roadY(x, z)
      P.set(x, r.y, z)
      if (c.hidden) return fleet.place(n + k, P, Q, { hidden: true })
      Q.setFromAxisAngle(up, r.yaw)
      // waiting for a fare: side lights only, no beams
      fleet.place(n + k, P, Q, { lamps: 0.45, beam: false })
    })
    if (parkie) {
      const turn = cycle.slots.map((c, k) => ({ ...c, k }))
      parkie.view(camera, turn, frameDt, (s) => (stopAt = s))
    }
    frameDt = 0
    eye.copy(camera.position).divideScalar(scale)
    // the sun under the eye (sun-sky.js globeSky); the look's night without a sky state
    const sunUp = world.sky?.sunUp ?? (world.preset?.night ? -1 : 1)
    // the SDF fleet takes the screen (for its live budget); the triangle fleet's third argument is its distances
    const stats = options.mesh ? fleet.update(eye, sunUp) : fleet.update(eye, sunUp, { fov: camera.fov, height: globalThis.innerHeight })
    if (n) world.revision++
    return stats
  }
  return { fleet, drivers, net, rank, view, parkie, cycle }
}

/** One Parkie marshalling the rank: its senses from the cabs and the eye, its stop point for the drivers. */
function rankParkie(world, { root, net, rank, roadY, drivers, scale }) {
  const first = rank[0],
    last = rank[rank.length - 1]
  // the pavement: 3 m further from the centre line than the kerb slots, facing the road
  const side = (r, m) => [r.x + Math.cos(r.yaw) * m, r.z - Math.sin(r.yaw) * m]
  const home = side(rank[Math.min(1, rank.length - 1)], 2.6)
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
      home: { x: home[0], z: home[1], yaw: first.yaw - Math.PI / 2 },
      beat: [side(first, 2.4), side(last, 2.4)].map(([x, z], i) => [x + Math.sin(first.yaw) * (i ? 4 : -4), z + Math.cos(first.yaw) * (i ? 4 : -4)]),
    },
  ]
  const parkies = addParkies(world, { root, groundY: (x, z) => roadY(x, z), sunUp: () => world.sky?.sunUp ?? (world.preset?.night ? -1 : 1) }, units)
  const E = net.edges[first.edge],
    A = net.nodes[E.a]
  const along = (x, z) => (x - A.x) * E.dx + (z - A.z) * E.dz
  const eye = new Vector3()
  return {
    parkies,
    view(camera, turn, dt, setStop) {
      eye.copy(camera.position).divideScalar(scale)
      parkies.update(camera, (u) => {
        const s = u.mind.state
        const sp = along(s.x, s.z)
        const arrivals = turn
          .filter((c) => c.phase === 'arriving')
          .map((c) => {
            const r = rank[c.k]
            return { id: 'rank' + c.k, x: r.x + Math.sin(r.yaw) * c.along - Math.cos(r.yaw) * c.out, z: r.z + Math.cos(r.yaw) * c.along + Math.sin(r.yaw) * c.out }
          })
        const passing = drivers.drivers
          .map((d, i) => ({ d, i }))
          .filter(({ d }) => d.e === first.edge && d.s < sp - 12)
          .map(({ d, i }) => ({ id: 'cab' + i, x: d.x, z: d.z, lane: drivers.lanePoint(first.edge, sp) }))
        // the person: an eye near the ground (walking the street)
        const people = eye.y - roadY(eye.x, eye.z) < 2.6 ? [{ x: eye.x, z: eye.z }] : []
        return { arrivals, passing, people }
      }, dt)
      const hold = parkies.units[0].mind.state.hold
      setStop(hold ? { edge: first.edge, s: along(hold.x, hold.z) } : null)
    },
  }
}
