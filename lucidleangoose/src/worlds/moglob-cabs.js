// Cabs in #moglob: a nod to London's Docklands standing in for a US city in
// films. Yellow cabs (engine/vehicle-model.js CAB) drive Moglob's road network
// round Canary Wharf (the roads Crumble walks; OpenStreetMap via Overture) on
// the left, at 20 to 30 mph, stopping at junctions, lit after dark; three wait
// at a rank by One Canada Square. ?cabs=0 turns them off, ?cabs=<n> sets the
// number driving. docs/vehicles-20261215.md.
import { Group, Quaternion, Vector3 } from 'three'
import { CAB } from '../engine/vehicle-model.js'
import { LOD_DISTANCES, createDrivers, createFleet, drivableNetwork, rankSlots } from '../engine/vehicles.js'
import { roadGraph } from './moglob-roads.js'

/** Quest and phone tiers: the near model to 20 m, the mid one to 90 m, the box to 360 m. */
export const SMALL_LOD = Object.freeze([20, 90, 360])

/** Options from the route hash: { on, count, rank, distances } (fewer and simpler on the quest and phone tiers). */
export function cabOptions(hash = globalThis.location?.hash ?? '', tier = '') {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const v = q.get('cabs')
  const small = /quest|phone/.test(tier) || q.has('lite')
  if (v === '0' || v === 'off') return { on: false, count: 0, rank: 0, distances: LOD_DISTANCES }
  const n = Number(v)
  return { on: true, count: Number.isFinite(n) && n > 0 ? Math.min(24, Math.floor(n)) : small ? 5 : 8, rank: 3, distances: small ? SMALL_LOD : LOD_DISTANCES }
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
  const rank = rankSlots(net, centre, { n: options.rank, kerb: 2.7 })
  // traffic past the rank keeps a metre further out
  const laneShift = new Map(rank.length ? [[rank[0].edge, -1.2]] : [])
  const drivers = createDrivers(net, { count: options.count, side: 'left', seed: 11, near: centre, laneShift })
  const n = drivers.drivers.length
  const fleet = createFleet({ spec: CAB, max: n + rank.length, name: 'Cabs', distances: options.distances })
  const root = new Group()
  root.name = 'Moglob cabs'
  root.scale.setScalar(scale)
  root.add(fleet.root)
  world.add('moglobCabs', root, null, 'Cabs')
  world.cleanup(() => fleet.dispose())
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
      P.set(r.x, roadY(r.x, r.z), r.z)
      Q.setFromAxisAngle(up, r.yaw)
      // waiting for a fare: side lights only, no beams
      fleet.place(n + k, P, Q, { lamps: 0.45, beam: false })
    })
    eye.copy(camera.position).divideScalar(scale)
    // the sun under the eye (sun-sky.js globeSky); the look's night without a sky state
    const sunUp = world.sky?.sunUp ?? (world.preset?.night ? -1 : 1)
    const stats = fleet.update(eye, sunUp)
    if (n) world.revision++
    return stats
  }
  return { fleet, drivers, net, rank, view }
}
