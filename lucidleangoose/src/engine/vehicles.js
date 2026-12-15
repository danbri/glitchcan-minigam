// Vehicles any world can use: a fleet of one model (vehicle-model.js) drawn as
// instanced meshes, one a part and level of detail (near, mid, far, then
// nothing), wheels that turn and steer, lights by the sun's elevation; and
// drivers on a path graph (a road network) that keep to their side, slow for
// corners, stop at junctions and keep a gap to the car ahead.
// Units: metres in the fleet's frame (a world scales the root, e.g. 0.1).
// Design, costs and limits: docs/vehicles-20261215.md.
import {
  AdditiveBlending,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  Color,
} from 'three'
import { CAB, buildVehicle } from './vehicle-model.js'
import { nightGlow } from './sun-sky.js'

/** Distances (metres) at which a car changes level of detail: near below the first, mid, far, none past the last. */
export const LOD_DISTANCES = Object.freeze([32, 140, 520])

/** The level of detail (0, 1, 2, or -1: not drawn) at a distance, with the distances in use. */
export function lodAt(distance, distances = LOD_DISTANCES) {
  for (let k = 0; k < distances.length; k++) if (distance < distances[k]) return k
  return -1
}

/**
 * The light of a vehicle's lamps from the sine of the sun's elevation: 0.35
 * of full by day (lenses read as lamps but do not glow), full from 6 degrees
 * below the horizon (sun-sky.js nightGlow), with the beams on the ground.
 */
export function lampLevel(sunUp) {
  const glow = nightGlow(sunUp)
  return { lens: 0.38 + 1.25 * glow, beam: glow }
}

/** The materials of a fleet: car paint with a clear coat, trim, glass, rubber, lit lamps and beams. */
export function vehicleMaterials(spec = CAB) {
  // userData.coat: the clear coat's share of a sky reflection (gpu-mesh.js coatOver); 0 for none.
  const coat = (m, k) => {
    m.userData.coat = k
    return m
  }
  const robot = spec.cabin === 'canopy'
  // the lenses are emitters (emissive.js 'vehicle-lamp': nits through the world's exposure, brighter at night)
  const lamp = new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  lamp.userData.emitter = 'vehicle-lamp'
  const beam = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })
  beam.userData.nightLit = true
  return {
    paint: coat(new MeshStandardMaterial({ vertexColors: true, roughness: robot ? 0.22 : 0.3, metalness: 0 }), robot ? 0.9 : 0.7),
    trim: coat(new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.15 }), 0.45),
    glass: coat(new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, transparent: true, opacity: robot ? 0.42 : 0.6, depthWrite: false }), 1),
    wheel: coat(new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.1 }), 0.15),
    body: coat(new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0 }), 0.6),
    lights: lamp,
    beam,
  }
}

const tmpM = new Matrix4(),
  wheelM = new Matrix4(),
  wheelWorld = new Matrix4(),
  spinQ = new Quaternion(),
  steerQ = new Quaternion(),
  flipQ = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI),
  X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  one = new Vector3(1, 1, 1),
  wp = new Vector3(),
  tint = new Color()

/**
 * A fleet of up to `max` vehicles of one spec. Each frame: place(i, ...) each
 * vehicle, then update(eye, sunUp). Returns { root, place, update, stats, dispose }.
 *   place(i, position: Vector3, quaternion: Quaternion, { steer, spin, lamps, beam, hidden })
 *     steer: front wheel angle (radians, + to the left); spin: wheel turn (radians);
 *     lamps: 0..1 scale of the lamps (parked cabs dim theirs); beam: false for no ground light.
 *   update(eye: Vector3 in the fleet frame, sunUp: sine of the sun's elevation, distances?)
 */
export function createFleet({ spec = CAB, max = 16, name = 'Vehicles', distances = LOD_DISTANCES } = {}) {
  const root = new Group()
  root.name = name
  const materials = vehicleMaterials(spec)
  const lods = [0, 1, 2].map((l) => buildVehicle(spec, l))
  const meshes = lods.map((v, l) => {
    const out = {}
    for (const [part, geometry] of Object.entries(v.parts)) {
      const n = part === 'wheel' ? 4 * max : max
      const mesh = new InstancedMesh(geometry, materials[part], n)
      mesh.name = name + ' ' + part + ' ' + l
      mesh.count = 0
      mesh.frustumCulled = false
      // instance colour: the lamp scale per vehicle (parked cabs dim theirs)
      if (part === 'lights') mesh.setColorAt(0, tint.setRGB(1, 1, 1))
      // the ground light lies on the road: not in a water mirror
      if (part === 'beam') mesh.userData.reflect = false
      out[part] = mesh
      root.add(mesh)
    }
    return out
  })
  const poses = Array.from({ length: max }, () => ({ p: new Vector3(), q: new Quaternion(), steer: 0, spin: 0, lamps: 1, beam: true, hidden: true }))
  let used = 0
  function place(i, position, quaternion, o = {}) {
    const s = poses[i]
    s.p.copy(position)
    s.q.copy(quaternion)
    s.steer = o.steer ?? 0
    s.spin = o.spin ?? 0
    s.lamps = o.lamps ?? 1
    s.beam = o.beam !== false
    s.hidden = !!o.hidden
    used = Math.max(used, i + 1)
  }
  const stats = { lod: [0, 0, 0], hidden: 0, triangles: 0, draws: 0 }
  function update(eye, sunUp, dist = distances) {
    const level = lampLevel(sunUp)
    materials.beam.color.setScalar(level.beam)
    const counts = [0, 0, 0],
      beams = [0, 0]
    for (let i = 0; i < used; i++) {
      const s = poses[i]
      const l = s.hidden ? -1 : lodAt(s.p.distanceTo(eye), dist)
      if (l < 0) continue
      const k = counts[l]++
      tmpM.compose(s.p, s.q, one)
      const m = meshes[l]
      for (const part of Object.keys(m)) {
        if (part === 'wheel' || part === 'beam') continue
        m[part].setMatrixAt(k, tmpM)
      }
      m.lights.setColorAt(k, tint.setScalar(s.lamps))
      if (m.beam && s.beam && level.beam > 0.01) m.beam.setMatrixAt(beams[l]++, tmpM)
      if (m.wheel) {
        const centres = lods[l].wheel
        for (let w = 0; w < 4; w++) {
          const [x, y, z] = centres[w]
          // spin about x, then steer the front pair about y, then the left side turned to face out
          spinQ.setFromAxisAngle(X, s.spin)
          if (z > 0) spinQ.premultiply(steerQ.setFromAxisAngle(Y, s.steer))
          if (x < 0) spinQ.multiply(flipQ)
          wheelM.compose(wp.set(x, y, z), spinQ, one)
          m.wheel.setMatrixAt(4 * k + w, wheelWorld.multiplyMatrices(tmpM, wheelM))
        }
      }
    }
    stats.triangles = 0
    stats.draws = 0
    for (let l = 0; l < 3; l++) {
      const m = meshes[l]
      for (const [part, mesh] of Object.entries(m)) {
        const n = part === 'wheel' ? 4 * counts[l] : part === 'beam' ? (level.beam > 0.01 ? beams[l] : 0) : counts[l]
        mesh.count = n
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
        if (n) {
          stats.draws++
          stats.triangles += n * (mesh.geometry.index.count / 3)
        }
      }
    }
    stats.lod = counts
    stats.hidden = used - counts[0] - counts[1] - counts[2]
    return stats
  }
  function dispose() {
    for (const m of meshes) for (const mesh of Object.values(m)) mesh.dispose()
    for (const v of lods) for (const g of Object.values(v.parts)) g.dispose()
    for (const mat of Object.values(materials)) mat.dispose()
    root.removeFromParent()
  }
  return { root, place, update, stats, dispose, spec, lods, meshes, materials }
}

// ---------------------------------------------------------------- driving on a path graph

/** Speeds (m/s) by road class: 30 mph on main roads, 20 mph on estate and side roads. */
export const ROAD_SPEED = Object.freeze({ motorway: 17, trunk: 14, primary: 13, secondary: 12, tertiary: 11, unclassified: 9, residential: 8.9, living_street: 4.5, service: 6.7 })

/**
 * A drivable network from a graph of nodes { x, z, out: [{ to, road }] } (moglob-roads.js roadGraph):
 * only the classes in `speeds`, dead ends pruned (no U-turns needed), the largest connected part kept.
 * Returns { nodes: [{ x, z, edges: [edge index] }], edges: [{ a, b, len, speed, dx, dz }] } (directed; one edge each way).
 */
export function drivableNetwork(graph, { speeds = ROAD_SPEED } = {}) {
  const ids = new Map(),
    nodes = []
  const nodeOf = (n) => {
    let k = ids.get(n)
    if (k == null) {
      k = nodes.length
      ids.set(n, k)
      nodes.push({ x: n.x, z: n.z, adj: new Map() })
    }
    return k
  }
  for (const n of graph.values ? graph.values() : graph)
    for (const e of n.out) {
      const speed = speeds[e.road?.cls]
      if (!speed) continue
      const a = nodeOf(n),
        b = nodeOf(e.to)
      if (a === b) continue
      nodes[a].adj.set(b, speed)
      nodes[b].adj.set(a, speed)
    }
  // prune dead ends until none remain
  let changed = true
  while (changed) {
    changed = false
    for (let k = 0; k < nodes.length; k++)
      if (nodes[k].adj.size === 1) {
        for (const j of nodes[k].adj.keys()) nodes[j].adj.delete(k)
        nodes[k].adj.clear()
        changed = true
      }
  }
  // the largest connected part
  const part = new Int32Array(nodes.length).fill(-1)
  let best = -1,
    bestSize = 0
  for (let k = 0, c = 0; k < nodes.length; k++) {
    if (part[k] >= 0 || !nodes[k].adj.size) continue
    let size = 0
    const stack = [k]
    part[k] = c
    while (stack.length) {
      const j = stack.pop()
      size++
      for (const i of nodes[j].adj.keys())
        if (part[i] < 0) {
          part[i] = c
          stack.push(i)
        }
    }
    if (size > bestSize) {
      bestSize = size
      best = c
    }
    c++
  }
  const keep = new Map(),
    out = { nodes: [], edges: [] }
  nodes.forEach((n, k) => {
    if (part[k] === best && best >= 0) {
      keep.set(k, out.nodes.length)
      out.nodes.push({ x: n.x, z: n.z, edges: [] })
    }
  })
  nodes.forEach((n, k) => {
    if (!keep.has(k)) return
    for (const [j, speed] of n.adj) {
      const a = keep.get(k),
        b = keep.get(j)
      const A = out.nodes[a],
        B = out.nodes[b]
      const len = Math.hypot(B.x - A.x, B.z - A.z)
      if (len < 0.01) continue
      A.edges.push(out.edges.length)
      out.edges.push({ a, b, len, speed, dx: (B.x - A.x) / len, dz: (B.z - A.z) / len })
    }
  })
  // a junction: three or more ways
  for (const n of out.nodes) n.junction = n.edges.length >= 3
  return out
}

/** A small deterministic random number generator (mulberry32). */
export function random(seed = 1) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const turnAngle = (e, f) => Math.acos(Math.max(-1, Math.min(1, e.dx * f.dx + e.dz * f.dz)))

/**
 * Drivers on a network (drivableNetwork). Options: count, seed, near ([x, z]: start there), side ('left' for
 * Britain, 'right'), lane (metres from the centre line), stop (seconds at a
 * junction), laneShift (Map edge -> metres added to lane), wheelbase, wheelR, hold (driver, metres left on its
 * edge) -> metres to a stop point ahead (a Parkie blocking, worlds/moglob-cabs.js). step(dt) moves them; pose(i) gives
 * { x, z, yaw, steer, spin, v, stopped } (yaw: radians from +z towards +x, the
 * vehicle's forward). Speeds in m/s; accelerations of a calm driver.
 */
export function createDrivers(net, { count = 6, seed = 7, near = null, side = 'left', lane = 1.7, laneShift = null, stop = 1.6, wheelbase = CAB.wheelbase, wheelR = CAB.wheelR, accel = 1.6, brake = 3.2, gap = 9, hold = null } = {}) {
  const rnd = random(seed)
  const sideSign = side === 'left' ? 1 : -1
  const pick = (node, from) => {
    const list = net.nodes[node].edges.filter((k) => !from || net.edges[k].b !== from.a)
    const options = list.length ? list : net.nodes[node].edges
    return options[Math.floor(rnd() * options.length)]
  }
  const drivers = []
  // starts: edges of 20 m or more, nearest `near` first (every third, so they do not queue), else the longest
  const mid = (E) => [(net.nodes[E.a].x + net.nodes[E.b].x) / 2, (net.nodes[E.a].z + net.nodes[E.b].z) / 2]
  const starts = net.edges
    .map((e, k) => k)
    .filter((k) => net.edges[k].len >= 20)
    .sort((p, q) =>
      near
        ? Math.hypot(...mid(net.edges[p]).map((v, j) => v - near[j])) - Math.hypot(...mid(net.edges[q]).map((v, j) => v - near[j]))
        : net.edges[q].len - net.edges[p].len,
    )
  if (!starts.length) starts.push(...net.edges.map((e, k) => k))
  for (let i = 0; i < Math.min(count, net.edges.length); i++) {
    const e = starts[(i * 3) % starts.length]
    const d = { e, s: net.edges[e].len * (0.2 + 0.5 * rnd()), v: 0, wait: 0, spin: 0, next: null, yaw: 0, steer: 0, stopped: false, served: false }
    d.next = pick(net.edges[e].b, net.edges[e])
    drivers.push(d)
  }
  /** Lane point at distance s along edge e (s may run past either end). */
  const lanePoint = (e, s) => {
    const E = net.edges[e],
      A = net.nodes[E.a]
    // left of travel (x east, z south, y up): (dz, -dx); laneShift moves a lane (e.g. out past parked cars)
    const lx = E.dz * sideSign,
      lz = -E.dx * sideSign
    const w = lane + (laneShift?.get(e) ?? 0)
    return [A.x + E.dx * s + lx * w, A.z + E.dz * s + lz * w]
  }
  const R = 5 // corner blend radius (metres)
  /** Position of a driver: along its edge, blended into the next one near the node (a quadratic Bezier). */
  function positionOf(d, ds = 0) {
    let e = d.e,
      s = d.s + ds,
      next = d.next
    const E = net.edges[e]
    if (s > E.len && next != null) {
      s -= E.len
      e = next
      next = null
    }
    const len = net.edges[e].len
    const r = Math.min(R, len / 2)
    if (next != null && s > len - r) {
      const rn = Math.min(R, net.edges[next].len / 2, r)
      const t = (s - (len - rn)) / (2 * rn)
      const p0 = lanePoint(e, len - rn),
        p2 = lanePoint(next, rn)
      const a = lanePoint(e, len),
        b = lanePoint(next, 0)
      const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const u = 1 - t
      return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1]]
    }
    return lanePoint(e, s)
  }
  function step(dt) {
    if (!(dt > 0)) return
    dt = Math.min(dt, 0.1)
    for (const d of drivers) {
      const E = net.edges[d.e]
      const N = E.len - d.s
      let target = E.speed
      // the corner ahead: the sharper the turn, the slower (about 4 m/s for a right angle)
      if (d.next != null) {
        const turn = turnAngle(E, net.edges[d.next])
        const corner = Math.max(3.2, E.speed * (1 - turn / 2.2))
        target = Math.min(target, Math.sqrt(corner * corner + 2 * brake * 0.6 * Math.max(0, N - 2)))
      }
      // a junction ahead: stop at the line (2.5 m short of the node), wait, go
      const B = net.nodes[E.b]
      if (B.junction && !d.served) {
        const toLine = N - 2.5
        target = Math.min(target, Math.sqrt(2 * brake * 0.7 * Math.max(0, toLine)))
        if (toLine < 0.6 && d.v < 0.4) {
          d.stopped = true
          d.wait += dt
          if (d.wait > stop) {
            d.served = true
            d.stopped = false
            d.wait = 0
          }
        }
      }
      // the car ahead on the same edge (or just over the node on the next)
      for (const o of drivers) {
        if (o === d) continue
        let ahead = Infinity
        if (o.e === d.e && o.s > d.s) ahead = o.s - d.s
        else if (o.e === d.next) ahead = N + o.s
        if (ahead < 40) target = Math.min(target, Math.max(0, (ahead - gap) * 0.9))
      }
      // something in the road ahead (hold(driver, metres left on its edge) -> metres to it, e.g. a Parkie's paddle):
      // stop 3.5 m short of it
      const block = hold?.(d, N) ?? Infinity
      if (block < 40) target = Math.min(target, Math.sqrt(2 * brake * 0.7 * Math.max(0, block - 3.5)))
      const a = target > d.v ? accel : -brake
      d.v = Math.max(0, a > 0 ? Math.min(target, d.v + a * dt) : Math.max(target, d.v + a * dt))
      const before = positionOf(d)
      d.s += d.v * dt
      while (d.s > net.edges[d.e].len) {
        d.s -= net.edges[d.e].len
        const prev = net.edges[d.e]
        d.e = d.next ?? pick(prev.b, prev)
        d.next = pick(net.edges[d.e].b, net.edges[d.e])
        d.served = false
        d.wait = 0
      }
      // heading from a point a little ahead; steering from the change of heading per metre
      const p = positionOf(d),
        q = positionOf(d, 1.5)
      const yaw = Math.atan2(q[0] - p[0], q[1] - p[1])
      const q2 = positionOf(d, 3)
      const yaw2 = Math.atan2(q2[0] - q[0], q2[1] - q[1])
      let dy = yaw2 - yaw
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      // + steer turns to the left: yaw grows towards +x, which is the car's left when +z is forward
      const steer = Math.max(-0.6, Math.min(0.6, Math.atan((wheelbase * dy) / 1.5)))
      d.steer += (steer - d.steer) * Math.min(1, dt * 6)
      d.yaw = yaw
      d.spin = (d.spin + (Math.hypot(p[0] - before[0], p[1] - before[1]) / wheelR)) % (Math.PI * 2)
      d.x = p[0]
      d.z = p[1]
    }
  }
  step(1e-6)
  return {
    drivers,
    step,
    pose: (i) => {
      const d = drivers[i]
      return { x: d.x, z: d.z, yaw: d.yaw, steer: d.steer, spin: d.spin, v: d.v, stopped: d.stopped, edge: d.e }
    },
    lanePoint,
  }
}

/**
 * Parked places along the kerb nearest a point: `n` slots spaced `spacing`
 * metres on the edge whose middle is nearest (x, z), `kerb` metres to the
 * driving side of the centre line. Returns [{ x, z, yaw, edge }] (edge: the index of the edge they stand on).
 */
export function rankSlots(net, [x, z], { n = 3, spacing = 6.2, kerb = 3.4, side = 'left', minLength = 24 } = {}) {
  let best = null,
    bestD = Infinity
  for (const [k, E] of net.edges.entries()) {
    if (E.len < minLength) continue
    const A = net.nodes[E.a]
    const t = Math.max(0, Math.min(E.len, (x - A.x) * E.dx + (z - A.z) * E.dz))
    const d = Math.hypot(A.x + E.dx * t - x, A.z + E.dz * t - z)
    if (d < bestD) {
      bestD = d
      best = { E, t, k }
    }
  }
  if (!best) return []
  const { E } = best
  const A = net.nodes[E.a]
  const sideSign = side === 'left' ? 1 : -1
  const lx = E.dz * sideSign,
    lz = -E.dx * sideSign
  const start = Math.max(4, Math.min(E.len - 4 - spacing * (n - 1), best.t - (spacing * (n - 1)) / 2))
  const yaw = Math.atan2(E.dx, E.dz)
  return Array.from({ length: n }, (_, k) => {
    const s = start + k * spacing
    return { x: A.x + E.dx * s + lx * kerb, z: A.z + E.dz * s + lz * kerb, yaw, distance: bestD, edge: best.k }
  })
}
