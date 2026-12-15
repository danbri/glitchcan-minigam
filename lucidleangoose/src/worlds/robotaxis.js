// Robotaxis of Drift City (#titancity): self-driving, on the same traffic engine
// as Moglob's cars and cabs (engine/traffic/: lane graph, routes, car-following,
// junctions, ranks, hails, simulation detail by distance). The streets are the
// city's street lines under the sealed tubes (titan-city-plan.js planBlock
// tubeRuns), added to the lane graph as the stream shows their blocks in
// detail and removed when it drops them; the Org drives on the right. The
// robotaxi is the cab's SDF scene with a canopy, sensor pods, glowing stripes
// and a hover skirt (public/vehicles/robotaxi.json, engine/vehicle-sdf.js).
// The brief (drift-city/skills/drift-city/SKILL.md) puts the city's traffic in
// the tubes 11 m up, where Drift's pods run; a robotaxi is the last stretch on
// the street, from a station to a door, sealed and heated, nobody else outside.
// So every car here is a robotaxi: they cruise between the stations, answer the
// people's hails (the shared characters, titan-crowd.js) and wait at the rank
// by the station nearest where the city opens, where Parkie 04 of the Org
// (parkie.js) keeps the queue. ?traffic=<n> robotaxis, ?edit=robotaxi.
// Docs: docs/traffic-20261215.md, docs/vehicles-20261215.md.
import { Quaternion, Vector3 } from 'three'
import { addParkies } from './parkie.js'
import robotaxi from '../../public/vehicles/robotaxi.json' with { type: 'json' }
import { SMALL_BUDGET, createSdfFleet } from '../engine/vehicle-sdf.js'
import { declareSources } from '../engine/sources.js'
import { createLaneGraph } from '../engine/traffic/lanes.js'
import { createTraffic } from '../engine/traffic/traffic.js'
import { createTrafficView } from '../engine/traffic/traffic-view.js'
import { crowdHails } from '../engine/traffic/hails.js'
import { trafficFacade } from '../engine/traffic/tools.js'

/** Drift's lot (m): the street lines are every C metres (engine/titan-gen.js). */
export const LOT = 26
/**
 * Drift's streets: one lane each way 2.8 m wide, 1 m clear of the centre line (the station columns stand in the
 * junctions, 1.5 m round: a robotaxi's inner side passes 1.5 m from the line), a stopped robotaxi 0.5 m further
 * out (the pavement is 3.2 m from the line, the buildings about 4 m).
 */
export const TITAN_STREET = Object.freeze({ side: 'right', laneWidth: 2.8, median: 1.0, kerb: -0.9, speeds: Object.freeze({ street: 7 }) })

/**
 * The street lines of a planned block (planBlock tubeRuns) as roads: [{ cls: 'street', name, points: [[x, z]] }].
 * every: the robotaxis use every n-th line (2: a junction each 52 m; with one each 26 m they lock up the grid).
 */
export function titanStreets(plan, C = LOT, every = 2) {
  const roads = []
  for (const r of plan.tubeRuns ?? []) {
    if (((r.k % every) + every) % every) continue
    const points = []
    for (let b = r.b0; b <= r.b1; b++) {
      // the cross lines it keeps are its junctions; between them, one straight piece
      if (b !== r.b0 && b !== r.b1 && ((b % every) + every) % every) continue
      points.push(r.ax === 0 ? [r.k * C, b * C] : [b * C, r.k * C])
    }
    if (points.length > 1) roads.push({ cls: 'street', name: (r.ax === 0 ? 'North-south line ' : 'East-west line ') + r.k, points })
  }
  return roads
}
/** The stations of a planned block as places the robotaxis drive to. */
export function titanStations(plan) {
  return (plan.junctions ?? []).filter((j) => j.station).map((j) => ({ id: 'station:' + j.x + ',' + j.z, name: 'the station at ' + j.x + ', ' + j.z, x: j.x, z: j.z, kind: 'station' }))
}

/** Options from the route hash: { count, small, edit, slots }. ?traffic=<n> robotaxis (0: none). */
export function robotaxiOptions(hash = globalThis.location?.hash ?? '', tier = '') {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const small = /quest|phone/.test(tier) || q.has('lite')
  const raw = q.get('traffic')
  const n = raw === 'off' ? 0 : Math.floor(Number(raw))
  const count = raw == null || !Number.isFinite(n) || n < 0 ? (small ? 60 : 160) : Math.min(2000, n)
  return { count, small, edit: q.get('edit') === 'robotaxi', slots: small ? 24 : 48, tier: small ? 'small' : 'desktop' }
}

/**
 * Add the robotaxis to the city. ctx: { root (the city's 0.1 group, frame metres), at(x, z, h) -> frame metres,
 * tiltAt(x, z, q), heightAt(x, z), shown() -> plans drawn in detail, eye() -> { x, z, h } or null,
 * look() -> 'day'..., crowd (titan-crowd.js mountTitanCrowd result, or null) }.
 * Sets world.robotaxis = { fleet, traffic, graph, count(), first(), parkie() } and world.traffic (the tools).
 */
export function addRobotaxis(world, ctx, { hash = globalThis.location?.hash ?? '', tier = '' } = {}) {
  const opts = robotaxiOptions(hash, tier)
  const fleet = createSdfFleet({ doc: robotaxi, world, max: opts.slots, name: 'Robotaxis', ...(opts.small ? { budget: SMALL_BUDGET } : {}) })
  ctx.root.add(fleet.root)
  if (opts.edit && fleet.setDocument)
    world.character = {
      editKey: 'robotaxi',
      getGraph: () => structuredClone(fleet.document),
      setGraph: (doc) => {
        fleet.setDocument(doc)
        world.revision++
      },
      get anatomy() {
        return fleet.anatomy
      },
    }
  world.cleanup(() => fleet.dispose())
  declareSources(world, ['goose-vehicles'])

  const graph = createLaneGraph(TITAN_STREET)
  const stations = new Map() // block key -> places
  let traffic = null,
    view = null,
    hails = null,
    hailSystem = null,
    parkie
  const k = () => ctx.root.scale.x
  const P = new Vector3(),
    up = new Vector3(0, 1, 0),
    turn = new Quaternion()
  // a car's pose in the city's frame: on the ground under it, tilted with the planet, a small hover bob
  const place = (c, P2, Q2) => {
    const bob = 0.03 * Math.sin(traffic.time * 1.3 + c.n)
    P2.fromArray(ctx.at(c.x, c.z, c.y + bob))
    ctx.tiltAt(c.x, c.z, Q2).multiply(turn.setFromAxisAngle(up, c.yaw))
  }
  // the crowd's people in the traffic's frame (the crowd's district frame is offset from the city's)
  const crowdOffset = () => {
    const w = ctx.crowd?.walkers?.(0, 0, Infinity, 1)?.[0]
    return w ? [w.x - w.person.x, w.z - w.person.z] : [0, 0]
  }
  let offset = [0, 0]
  function obstacleAhead(c, range) {
    const near = ctx.crowd?.walkers?.(c.x, c.z, range, 12) ?? []
    const s = Math.sin(c.yaw),
      kz = Math.cos(c.yaw)
    let best = Infinity
    for (const p of near) {
      const dx = p.x - c.x,
        dz = p.z - c.z
      const along = dx * s + dz * kz,
        side = dx * kz - dz * s
      if (along > 0 && Math.abs(side) < 1.25) best = Math.min(best, along - 0.3)
    }
    return best
  }
  function start(eye) {
    // the rank: the station nearest the eye when the city opens
    let rank = null,
      bd = Infinity
    for (const list of stations.values())
      for (const s of list) {
        const d = eye ? Math.hypot(s.x - eye.x, s.z - eye.z) : 0
        if (d < bd) (bd = d), (rank = s)
      }
    traffic = createTraffic(graph, {
      count: opts.count,
      taxis: opts.count,
      taxi: 'robotaxi',
      seed: 23,
      tier: opts.tier,
      prefix: 'titan-',
      places: () => [...stations.values()].flat(),
      ranks: rank ? [{ id: 'rank:' + rank.id, name: 'the rank by ' + rank.name, x: rank.x + 12, z: rank.z, slots: 3, fill: 2 }] : [],
      obstacles: obstacleAhead,
      groundAt: (x, z) => ctx.heightAt(x, z),
    })
    traffic.populate()
    view = createTrafficView(traffic, {
      fleets: { robotaxi: fleet },
      slots: { robotaxi: opts.slots },
      distance: 520,
      place,
      eyeAt: (e, E) => E.fromArray(ctx.at(e[0], e[2], e[1])),
    })
    const out = {
      traffic,
      graph,
      get hails() {
        return hails
      },
      places: () => [...stations.values()].flat(),
      stats: () => ({ ...traffic.stats, graph: graph.stats(), drawn: { ...view.stats } }),
    }
    world.traffic = trafficFacade(world, out, {
      scale: k(),
      at: (c) => ctx.at(c.x, c.z, c.y + 1.2).map((v) => v * k()),
      toTraffic: (x, z) => {
        // world units to the city's metres: the eye's offset is small next to the street spacing
        const e = ctx.eye()
        const ew = e ? ctx.at(e.x, e.z, e.h).map((v) => v * k()) : [0, 0, 0]
        return e ? [e.x + (x - ew[0]) / k(), e.z + (z - ew[2]) / k()] : [x / k(), z / k()]
      },
      fromCrowd: (x, z) => [x + offset[0], z + offset[1]],
    })
  }

  let shownKey = ''
  const eyeArr = [0, 0, 0]
  world.animate((_, dt) => {
    // the streets of the blocks shown in detail: in and out of the lane graph
    const plans = ctx.shown() ?? []
    const key = plans.map((p) => p.key).join(',')
    if (key !== shownKey) {
      shownKey = key
      const want = new Set(plans.map((p) => p.key))
      for (const c of [...graph.chunks.keys()])
        if (!want.has(c)) {
          graph.removeChunk(c)
          stations.delete(c)
        }
      for (const p of plans)
        if (!graph.chunks.has(p.key)) {
          stations.set(p.key, titanStations(p))
          graph.addChunk(p.key, titanStreets(p))
        }
    }
    const eye = ctx.eye()
    if (!traffic && graph.stats().links) start(eye)
    if (!traffic) return
    if (eye) {
      eyeArr[0] = eye.x
      eyeArr[1] = eye.h
      eyeArr[2] = eye.z
    }
    traffic.step(dt ?? 0, eye ? eyeArr : null)
    // the people hail robotaxis (the crowd's system is rebuilt when the district moves: new hails with it)
    const sys = world.characterSystem?.system ?? null
    if (sys !== hailSystem) {
      hailSystem = sys
      offset = crowdOffset()
      hails = sys
        ? crowdHails(traffic, sys, {
            rand: Math.random,
            toTraffic: (x, z) => [x + offset[0], z + offset[1]],
            fromTraffic: (x, z) => [x - offset[0], z - offset[1]],
          })
        : null
    }
    hails?.step(dt ?? 0)
    if (parkie === undefined && traffic.ranks[0]?.link >= 0) parkie = dockParkie(world, ctx, traffic)
    if (parkie) parkie.step(dt ?? 0, eye)
    const look = ctx.look()
    view.update(eyeArr, look === 'night' ? -1 : look === 'dusk' ? -0.05 : 1, { height: globalThis.innerHeight })
    if (traffic.cars.length) world.revision++
  })
  world.robotaxis = {
    fleet,
    graph,
    get traffic() {
      return traffic
    },
    parkie: () => parkie ?? null,
    count: () => traffic?.cars.length ?? 0,
    /** A view of the robotaxi nearest the eye in world units: { eye, target, x, z } (null when none). */
    first: () => {
      const e = ctx.eye()
      const c = traffic && e ? traffic.near(e.x, e.z, 400, 1)[0] : traffic?.cars[0]
      if (!c) return null
      const target = ctx.at(c.x, c.z, c.y + 0.9).map((v) => v * k())
      // from the front quarter, 8 m out and 2 m up
      const a = c.yaw + 0.75,
        ex = c.x + Math.sin(a) * 8,
        ez = c.z + Math.cos(a) * 8
      const eye = ctx.at(ex, ez, ctx.heightAt(ex, ez) + 2).map((v) => v * k())
      return { eye, target, x: c.x, z: c.z }
    },
  }
  return world.robotaxis
}

/**
 * Parkie 04 on the pavement by the rank, facing the street, its beat along the kerb: waves the robotaxis in as
 * they pull up to the rank.
 */
function dockParkie(world, ctx, traffic) {
  const rank = traffic.ranks[0]
  const graph = traffic.graph
  const L = graph.links[rank.link]
  if (!L) return null
  const s0 = Math.max(0, rank.s - (rank.slots - 1) * 6.2),
    s1 = Math.min(L.len, rank.s)
  const mid = (s0 + s1) / 2
  const [hx, hz] = traffic.kerbPoint(rank.link, mid, 1.3)
  const [lx, lz] = graph.lanePoint(rank.link, mid, 0, [0, 0])
  const a = traffic.kerbPoint(rank.link, Math.max(0, s0 - 3), 1.3),
    b = traffic.kerbPoint(rank.link, Math.min(L.len, s1 + 3), 1.3)
  const up = new Vector3(0, 1, 0),
    turn = new Quaternion(),
    Q = new Quaternion(),
    P = new Vector3(),
    one = new Vector3(1, 1, 1)
  const parkies = addParkies(
    world,
    {
      root: ctx.root,
      late: true,
      groundY: (x, z) => ctx.heightAt(x, z),
      sunUp: () => (ctx.look() === 'night' ? -1 : ctx.look() === 'dusk' ? -0.05 : 1),
      matrixAt: (x, z, yaw, out) => {
        P.fromArray(ctx.at(x, z, ctx.heightAt(x, z)))
        ctx.tiltAt(x, z, Q).multiply(turn.setFromAxisAngle(up, yaw))
        return out.compose(P, Q, one)
      },
    },
    [
      {
        id: 'parkie-04',
        number: 4,
        wear: 0.3,
        dents: 1.4,
        tool: 1,
        job: 'queue',
        home: { x: hx, z: hz, yaw: Math.atan2(lx - hx, lz - hz) },
        beat: [a, b],
      },
    ],
  )
  return {
    parkies,
    step(dt, eye) {
      // robotaxis pulling up to the rank are the arrivals it waves in
      const arrivals = traffic.cars
        .filter((c) => c.rank === rank && c.state !== 'rank' && Math.hypot(c.x - hx, c.z - hz) < 40)
        .map((c) => ({ id: c.id, x: c.x, z: c.z }))
      const people = eye && eye.h - ctx.heightAt(eye.x, eye.z) < 2.6 ? [{ x: eye.x, z: eye.z }] : []
      parkies.update(globalThis.player?.camera ?? null, () => ({ arrivals, people }), dt)
    },
  }
}
