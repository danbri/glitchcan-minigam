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
// docs/vehicles-20261215.md.
import { Group, Quaternion, Vector3 } from 'three'
import cab from '../../public/vehicles/cab.json' with { type: 'json' }
import { CAB } from '../engine/vehicle-model.js'
import { LOD_DISTANCES, createDrivers, createFleet, drivableNetwork, rankSlots } from '../engine/vehicles.js'
import { LIVE_BUDGET, SMALL_BUDGET, createSdfFleet } from '../engine/vehicle-sdf.js'
import { roadGraph } from './moglob-roads.js'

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
  const drivers = createDrivers(net, { count: options.count, side: 'left', seed: 11, near: centre, laneShift })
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
  world.animate((_, dt) => drivers.step(dt))
  function view(camera) {
    for (let i = 0; i < n; i++) {
      const d = drivers.drivers[i]
      P.set(d.x, roadY(d.x, d.z), d.z)
      Q.setFromAxisAngle(up, d.yaw)
      fleet.place(i, P, Q, { steer: d.steer, spin: d.spin })
    }
    rank.forEach((r, k) => {
      r.y = roadY(r.x, r.z)
      P.set(r.x, r.y, r.z)
      Q.setFromAxisAngle(up, r.yaw)
      // waiting for a fare: side lights only, no beams
      fleet.place(n + k, P, Q, { lamps: 0.45, beam: false })
    })
    eye.copy(camera.position).divideScalar(scale)
    // the sun under the eye (sun-sky.js globeSky); the look's night without a sky state
    const sunUp = world.sky?.sunUp ?? (world.preset?.night ? -1 : 1)
    // the SDF fleet takes the screen (for its live budget); the triangle fleet's third argument is its distances
    const stats = options.mesh ? fleet.update(eye, sunUp) : fleet.update(eye, sunUp, { fov: camera.fov, height: globalThis.innerHeight })
    if (n) world.revision++
    return stats
  }
  return { fleet, drivers, net, rank, view }
}
