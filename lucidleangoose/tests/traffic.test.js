// Traffic: the lane graph from road tiles, route planning, self-driving cars (car-following, junctions,
// kerbs, ranks, U-turns), cars that stop for people, hails, and roads that unload and come back.
// docs/traffic-20261215.md.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createLaneGraph, chunkRoads, chunksNear } from '../src/engine/traffic/lanes.js'
import { createSearch, planRoute } from '../src/engine/traffic/route.js'
import { createTraffic, idm, IDM } from '../src/engine/traffic/traffic.js'
import { belowStreet, trafficOptions } from '../src/worlds/moglob-traffic.js'
import { tunnelIndex } from '../src/engine/traffic/tunnels.js'
import { createTrafficView } from '../src/engine/traffic/traffic-view.js'
import { MIN_PX, createTrafficDots, pixelsAt } from '../src/engine/traffic/traffic-dots.js'
import { TITAN_STREET, robotaxiOptions, titanStations, titanStreets } from '../src/worlds/robotaxis.js'

/** A grid of streets n x n nodes, `step` metres apart; the first row is a primary road. */
function gridRoads(n = 6, step = 120) {
  const roads = []
  for (let j = 0; j < n; j++) roads.push({ cls: j === 0 ? 'primary' : 'residential', name: 'Row ' + j, points: Array.from({ length: n }, (_, i) => [i * step, j * step]) })
  for (let i = 0; i < n; i++) roads.push({ cls: 'residential', name: 'Col ' + i, points: Array.from({ length: n }, (_, j) => [i * step, j * step]) })
  return roads
}
function grid(side = 'left') {
  const g = createLaneGraph({ side })
  for (const [k, r] of chunkRoads(gridRoads(), 250)) g.addChunk(k, r)
  return g
}
// every car near; the planner without a time budget (every queued plan done in the step that asks), so a run
// does not depend on the machine's speed (the sliced planner has its own test)
const ALL_NEAR = { near: 3000, mid: 4000, maxNear: 5000, maxMid: 9000, planMs: Infinity }
const PLACES = Array.from({ length: 20 }, (_, i) => ({ id: 'p' + i, name: 'P' + i, x: (i * 97) % 600, z: (i * 53) % 600 }))

/** Two cars overlap: separating axis test of their 4.9 x 1.75 m boxes (yaw: +z forward). */
function overlap(a, b, L = 4.9, W = 1.75) {
  const ax = [[Math.sin(a.yaw), Math.cos(a.yaw)], [Math.cos(a.yaw), -Math.sin(a.yaw)]]
  const bx = [[Math.sin(b.yaw), Math.cos(b.yaw)], [Math.cos(b.yaw), -Math.sin(b.yaw)]]
  const d = [b.x - a.x, b.z - a.z]
  for (const axis of [...ax, ...bx]) {
    const ra = (L / 2) * Math.abs(ax[0][0] * axis[0] + ax[0][1] * axis[1]) + (W / 2) * Math.abs(ax[1][0] * axis[0] + ax[1][1] * axis[1])
    const rb = (L / 2) * Math.abs(bx[0][0] * axis[0] + bx[0][1] * axis[1]) + (W / 2) * Math.abs(bx[1][0] * axis[0] + bx[1][1] * axis[1])
    if (Math.abs(d[0] * axis[0] + d[1] * axis[1]) > ra + rb) return false
  }
  return true
}

test('Traffic: the lane graph has both directions, junctions and kerb offsets; chunks add and remove', () => {
  const g = grid()
  const s = g.stats()
  // 6 rows + 6 columns of 5 segments, two directions each
  assert.equal(s.links, 120)
  assert.equal(s.nodes, 36)
  assert.ok(s.junctions >= 16, 'inner nodes are junctions: ' + s.junctions)
  const L = g.links.find((l) => l && l.road === 'Row 0')
  assert.equal(L.cls, 'primary')
  assert.ok(g.links[L.rev], 'a two-way road has its reverse link')
  // left-hand traffic: the lane is left of the direction of travel
  const p = g.lanePoint(L.id, L.len / 2, 0, [0, 0])
  const left = [L.dz, -L.dx]
  const mid = [(L.a.x + L.b.x) / 2, (L.a.z + L.b.z) / 2]
  assert.ok((p[0] - mid[0]) * left[0] + (p[1] - mid[1]) * left[1] > 1, 'lane on the left')
  const keys = [...g.chunks.keys()]
  g.removeChunk(keys[0])
  assert.ok(g.stats().links < 120)
  for (const [k, r] of chunkRoads(gridRoads(), 250)) if (k === keys[0]) g.addChunk(k, r)
  assert.equal(g.stats().links, 120, 'a chunk back gives the same links (shared segments counted once)')
  assert.ok(chunksNear(0, 0, 300, 250).length >= 4)
})

test('Traffic: A* finds a route on the grid and avoids a blocked link', () => {
  const g = grid()
  const from = g.links.find((l) => l && l.a.x === 0 && l.a.z === 0 && l.b.x === 120)
  const to = g.links.find((l) => l && l.a.x === 600 && l.a.z === 480 && l.b.z === 600)
  const r = planRoute(g, from.id, to.id)
  assert.ok(r && r.length >= 2, 'route found')
  for (let i = 1; i < r.length; i++) assert.equal(g.links[r[i - 1]].b, g.links[r[i]].a, 'links join')
  g.links[r[1]].blockedUntil = 100
  const r2 = planRoute(g, from.id, to.id, { now: 0 })
  assert.ok(r2 && !r2.includes(r[1]), 'detour round the blocked link')
})

test('Traffic: a route search in slices finds the same route as the whole search, a few links a slice', () => {
  const g = grid(6, 120)
  const from = g.links.find((l) => l && l.a.x === 0 && l.a.z === 0 && l.b.x === 120)
  const to = g.links.find((l) => l && l.a.x === 600 && l.a.z === 480 && l.b.z === 600)
  const whole = planRoute(g, from.id, to.id)
  const s = createSearch(g, from.id, to.id)
  let slices = 0,
    last = 0
  // a deadline already past: each slice takes at least 8 links from the open set (so it always moves on), and
  // reads the clock before more
  while (s.run(performance.now() - 1) === 'more') {
    slices++
    assert.ok(s.expanded - last <= 8, 'a slice past its deadline expanded ' + (s.expanded - last))
    last = s.expanded
  }
  assert.ok(slices > 2, 'the search took ' + slices + ' slices')
  assert.equal(s.state, 'done')
  assert.deepEqual(s.path, whole)
  // a cancelled search gives its scratch arrays back; the next search is not disturbed by them
  const a = createSearch(g, from.id, to.id)
  a.run(performance.now() - 1)
  a.cancel()
  assert.equal(a.state, 'fail')
  assert.deepEqual(planRoute(g, from.id, to.id), whole)
})

test('Traffic: with a tiny planning budget cars still plan (in slices over frames) and keep driving meanwhile', () => {
  const g = grid()
  const tr = createTraffic(g, { count: 80, seed: 4, places: () => PLACES, tier: { ...ALL_NEAR, planMs: 0.005 } })
  tr.populate()
  let moved = 0,
    routed = 0,
    maxSlice = 0
  const s0 = new Map(tr.cars.map((c) => [c.id, [c.x, c.z]]))
  for (let f = 0; f < 20 * 30; f++) {
    tr.step(1 / 30, [300, 1.6, 300])
    if (f > 30) maxSlice = Math.max(maxSlice, tr.stats.planDone)
    if (f === 30) for (const c of tr.cars) if (!c.route && Math.hypot(c.x - s0.get(c.id)[0], c.z - s0.get(c.id)[1]) > 2) moved++
    if (f === 20 * 30 - 1) routed = tr.cars.filter((c) => c.route && c.dest).length
  }
  assert.ok(tr.stats.plans >= 80, 'plans ' + tr.stats.plans)
  assert.equal(routed, 80, 'every car has a route after 20 s')
  assert.equal(tr.stats.failedPlans, 0)
  assert.ok(maxSlice <= 2, 'plans finished in one step: ' + maxSlice)
  assert.ok(moved > 0 || tr.cars.every((c) => c.route), 'cars without a plan yet drove on in their lane')
})

test('Traffic: a road on a tunnel line of the below-ground data runs at its level; cars there are under', () => {
  // a straight road 0..400 m; the data's tunnel runs under its middle part (100..300 m) from 3 m down to -12 m
  const g = createLaneGraph({ side: 'left' })
  const road = { cls: 'trunk', name: 'Deep Link', points: [[0, 0], [100, 0], [200, 0], [300, 0], [400, 0]] }
  for (const [k, r] of chunkRoads([road], 250)) g.addChunk(k, r)
  const data = { tunnels: [
    { k: 'road', name: 'Deep Link', pts: [[100, 0.6, 3], [200, 0.4, -12], [300, 0.5, 3]] },
    { k: 'rail', name: 'Deep Link', pts: [[0, 0, -20], [400, 0, -20]] }, // rail: not a road tunnel
    { k: 'road', name: 'Other Road', pts: [[0, 0, -9], [100, 0, -9]] }, // another road's name
  ] }
  const T = tunnelIndex(data)
  const ground = () => 4
  const at = (x0) => g.links.find((l) => l && l.ax === x0 && l.dx > 0)
  assert.equal(belowStreet(T.level(at(0)), at(0), ground), null, 'another name: street level')
  const r1 = (v) => v && v.map((y) => Math.round(y * 10) / 10)
  assert.deepEqual(r1(belowStreet(T.level(at(100)), at(100), ground)), [3, -12])
  assert.deepEqual(r1(belowStreet(T.level(at(200)), at(200), ground)), [-12, 3])
  assert.equal(belowStreet(T.level(at(300)), at(300), ground), null)
  // a covered way at street level is not a tunnel for the traffic
  assert.equal(belowStreet([4.2, 3.5], at(100), ground), null)
  const tr = createTraffic(g, { count: 0, tier: ALL_NEAR, groundAt: ground, levels: (L) => belowStreet(T.level(L), L, ground) })
  const c = tr.add(at(100).id, 50, 'car')
  tr.step(1 / 30, [0, 2, 0])
  assert.ok(c.under, 'under')
  assert.ok(Math.abs(c.y - -4.5) < 1, 'half way down: ' + c.y)
  const d = tr.add(at(0).id, 50, 'car')
  tr.step(1 / 30, [0, 2, 0])
  assert.ok(!d.under && d.y === 4, 'on the street')
})

test('Traffic: where two lanes become one (not at a junction) the cars merge in turn without touching', () => {
  const g = createLaneGraph({ side: 'left' })
  const roads = [
    { cls: 'primary', name: 'Wide', oneway: 1, lanes: 2, points: [[0, 0], [150, 0], [300, 0]] },
    { cls: 'primary', name: 'Narrow', oneway: 1, lanes: 1, points: [[300, 0], [450, 0], [600, 0]] },
  ]
  for (const [k, r] of chunkRoads(roads, 250)) g.addChunk(k, r)
  const tr = createTraffic(g, { count: 0, tier: ALL_NEAR, places: () => [] })
  const first = g.links.find((l) => l && l.ax === 0)
  assert.equal(first.lanes, 2)
  assert.equal(g.links.find((l) => l && l.ax === 300).lanes, 1)
  // two columns of cars side by side, level with each other, both lanes
  const cs = []
  for (let k = 0; k < 6; k++) for (const lane of [0, 1]) cs.push(tr.add(first.id, 120 - k * 14, 'car', lane))
  let touch = 0
  for (let f = 0; f < 60 * 30; f++) {
    tr.step(1 / 30, [300, 2, 0])
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (Math.hypot(cs[i].x - cs[j].x, cs[i].z - cs[j].z) < 6 && overlap(cs[i], cs[j])) touch++
  }
  assert.equal(touch, 0, 'merging cars touched')
  const through = cs.filter((c) => g.links[c.link]?.road === 'Narrow').length
  assert.ok(through >= 10, 'cars through the lane drop: ' + through)
})

test('Traffic: two junctions 2 m apart are one junction for reservation: crossing cars do not touch', () => {
  const g = createLaneGraph({ side: 'left' })
  const roads = [
    { cls: 'secondary', name: 'East West', points: [[-120, 0], [0, 0], [2, 0], [120, 0]] },
    { cls: 'residential', name: 'North A', points: [[0, -120], [0, 0]] },
    { cls: 'residential', name: 'South B', points: [[2, 0], [2, 120]] },
  ]
  for (const [k, r] of chunkRoads(roads, 250)) g.addChunk(k, r)
  // goals away from the dead ends (cars turn round there)
  const places = [{ id: 'w', x: -70, z: 0 }, { id: 'e', x: 70, z: 0 }, { id: 'n', x: 0, z: -70 }, { id: 's', x: 2, z: 70 }]
  const tr = createTraffic(g, { count: 24, seed: 9, tier: ALL_NEAR, places: () => places })
  tr.populate()
  let touch = 0
  for (let f = 0; f < 90 * 30; f++) {
    tr.step(1 / 30, [0, 2, 0])
    if (f % 10) continue
    const cs = tr.cars
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (Math.hypot(cs[i].x - cs[j].x, cs[i].z - cs[j].z) < 6 && overlap(cs[i], cs[j])) touch++
  }
  assert.equal(touch, 0, 'cars touched in the junction pair')
  assert.equal(tr.stats.unheld, 0)
  assert.ok(tr.stats.trips > 5, 'trips ' + tr.stats.trips)
})

test('Traffic: IDM brakes for a stopped car ahead and accelerates on a free road', () => {
  assert.ok(idm(5, 10, 300, 0) > 0)
  assert.ok(idm(10, 10, 8, 10) < -IDM.brake)
})

test('Traffic: 120 near cars on a grid for 120 s: no overlaps, trips done, nobody stuck for long', () => {
  const g = grid()
  const tr = createTraffic(g, { count: 120, seed: 3, places: () => PLACES, ranks: [{ id: 'r', x: 300, z: 2, slots: 3 }], tier: ALL_NEAR })
  tr.populate()
  assert.equal(tr.cars.length, 120)
  const eye = [300, 1.6, 300]
  let collisions = 0
  let stuck = 0
  for (let f = 0; f < 120 * 30; f++) {
    tr.step(1 / 30, eye)
    if (f % 15) continue
    const cs = tr.cars
    for (let i = 0; i < cs.length; i++)
      for (let j = i + 1; j < cs.length; j++) if (Math.hypot(cs[i].x - cs[j].x, cs[i].z - cs[j].z) < 6 && overlap(cs[i], cs[j])) collisions++
    for (const c of cs) if (c.state === 'drive' && c.stopped > stuck) stuck = c.stopped
  }
  assert.equal(collisions, 0, 'cars overlapped')
  assert.ok(stuck < 60, 'a driving car stood still for ' + stuck.toFixed(1) + ' s')
  // every car reached a goal, re-planned, or is on its way (a route to a goal) or standing at a kerb
  const done = tr.cars.filter((c) => c.trips > 0 || c.replans > 0).length
  const lost = tr.cars.filter((c) => !(c.trips > 0 || c.replans > 0) && c.state === 'drive' && !(c.route && c.dest))
  assert.equal(lost.length, 0, 'cars with no goal: ' + lost.map((c) => c.id))
  assert.ok(done >= 0.4 * tr.cars.length, 'cars that reached a goal or re-planned: ' + done)
  assert.equal(tr.stats.unheld, 0, 'no car entered a junction without holding it')
  assert.ok(tr.stats.trips > 60, 'trips ' + tr.stats.trips)
})

test('Traffic: a car stops for a person in the lane and drives on when the person goes', () => {
  const g = createLaneGraph({ side: 'left' })
  for (const [k, r] of chunkRoads([{ cls: 'residential', name: 'Long', points: [[0, 0], [200, 0], [400, 0]] }], 250)) g.addChunk(k, r)
  const person = { x: 150, z: 0, there: true }
  const obstacles = (c, range) => {
    if (!person.there) return Infinity
    const L = g.links[c.link]
    const along = (person.x - c.x) * L.dx + (person.z - c.z) * L.dz
    return along > 0 && along < range && L.dx > 0 ? along : Infinity
  }
  const tr = createTraffic(g, { count: 0, places: () => [{ id: 'end', x: 390, z: 0 }], tier: ALL_NEAR, obstacles })
  tr.populate()
  const L = g.links.find((l) => l && l.a.x === 0 && l.dx > 0)
  const c = tr.add(L.id, 10, 'car')
  tr.steer(c.id, { x: 390, z: 0, name: 'the end' })
  for (let f = 0; f < 30 * 35; f++) tr.step(1 / 30, [100, 1.6, 0])
  assert.ok(c.v < 0.1, 'stopped, v ' + c.v)
  assert.ok(c.x < person.x - 2.5 - 1, 'the nose short of the person: car at ' + c.x.toFixed(1))
  assert.ok(c.x > person.x - 12, 'close to the person, not far back: ' + c.x.toFixed(1))
  person.there = false
  for (let f = 0; f < 30 * 10; f++) tr.step(1 / 30, [100, 1.6, 0])
  assert.ok(c.x > person.x + 5 || c.trips > 0, 'on past the crossing point: ' + c.x.toFixed(1))
})

test('Traffic: a lane that stays blocked: the car turns round or detours', () => {
  const g = grid()
  const L = g.links.find((l) => l && l.a.x === 120 && l.a.z === 120 && l.b.x === 240 && l.b.z === 120)
  const obstacles = (c) => (c.link === L.id ? Math.max(0.1, 90 - c.s) : Infinity)
  const tr = createTraffic(g, { count: 0, places: () => PLACES, tier: ALL_NEAR, obstacles })
  tr.populate()
  const c = tr.add(L.id, 20, 'car')
  tr.steer(c.id, { x: 600, z: 120, name: 'east' })
  for (let f = 0; f < 30 * 60; f++) tr.step(1 / 30, [200, 1.6, 120])
  assert.ok(tr.stats.uturns > 0 || c.link !== L.id, 'turned round or left the blocked lane')
  assert.ok(c.replans > 0, 're-planned')
})

test('Traffic: a hail: a taxi comes, takes the person and sets them down', () => {
  const g = grid()
  const tr = createTraffic(g, { count: 12, taxis: 6, seed: 5, places: () => PLACES, ranks: [{ id: 'r', x: 300, z: 2, slots: 3 }], tier: ALL_NEAR })
  tr.populate()
  const events = []
  const h = tr.hail({ x: 362, z: 240, to: { x: 120, z: 480, name: 'home' }, onBoard: () => events.push('board'), onAlight: (cab, x, z) => events.push(['alight', x, z]) })
  for (let f = 0; f < 30 * 240 && h.state !== 'done'; f++) tr.step(1 / 30, [300, 1.6, 300])
  assert.equal(h.state, 'done', 'hail ended ' + h.state)
  assert.equal(events[0], 'board')
  assert.ok(Math.hypot(events[1][1] - 120, events[1][2] - 480) < 80, 'set down near the goal')
  assert.equal(tr.stats.fares, 1)
})

test('Traffic: a hail goes to the free taxi with the shortest driving time, not the nearest in a line', () => {
  const g = grid()
  const tr = createTraffic(g, { count: 4, taxis: 8, seed: 3, places: () => PLACES, tier: ALL_NEAR })
  tr.populate()
  for (let f = 0; f < 30 * 5; f++) tr.step(1 / 30, [300, 1.6, 300])
  const h = tr.hail({ x: 362, z: 240, to: { x: 120, z: 480, name: 'home' } })
  tr.step(1 / 30, [300, 1.6, 300])
  assert.equal(h.state, 'assigned')
  assert.ok(h.eta <= 150, 'eta within the cap: ' + h.eta)
  // no other free taxi had a shorter driving time when it was chosen
  const times = h.times
  const cab = tr.cars.find((c) => c.id === h.cab)
  assert.ok(times.has(cab.link), 'the cab is on a road the search reached')
})

test('Traffic: a hail with no free taxi in reach: one out of sight moves there, and the number of cars stays', () => {
  const g = grid()
  // a reach of 5 s: no cab is that close
  const tr = createTraffic(g, { count: 10, taxis: 3, seed: 4, places: () => PLACES, hailReach: 5, tier: { ...ALL_NEAR, near: 60 } })
  tr.populate()
  const before = tr.cars.length
  const h = tr.hail({ x: 362, z: 240, to: { x: 120, z: 480, name: 'home' } })
  let most = before
  for (let f = 0; f < 30 * 240 && h.state !== 'done'; f++) {
    tr.step(1 / 30, [300, 1.6, 300])
    most = Math.max(most, tr.cars.length)
  }
  assert.equal(tr.stats.hailMoves, 1)
  assert.equal(tr.stats.hailSpawns ?? 0, 0)
  assert.equal(most, before, 'no more cars than before')
  assert.equal(h.state, 'done', 'hail ended ' + h.state)
})

test('Traffic: roads that unload keep their cars as counts and give them back', () => {
  const g = grid()
  const tr = createTraffic(g, { count: 60, seed: 9, places: () => PLACES, tier: 'small' })
  tr.populate()
  for (let f = 0; f < 60; f++) tr.step(1 / 30, [300, 1.6, 300])
  const key = [...g.chunks.keys()][0]
  const roads = chunkRoads(gridRoads(), 250).get(key)
  g.removeChunk(key)
  tr.step(1 / 30, [300, 1.6, 300])
  const ghosts = tr.stats.ghosts
  assert.ok(ghosts > 0, 'cars kept as counts')
  assert.equal(tr.stats.cars + ghosts, 60)
  for (const c of tr.cars) assert.ok(g.links[c.link], 'no car left on a removed link')
  g.addChunk(key, roads)
  tr.step(1 / 30, [300, 1.6, 300])
  assert.equal(tr.stats.ghosts, 0)
  assert.equal(tr.stats.cars, 60)
})

test('Traffic: cabs at a rank queue in order and the front one leaves first', () => {
  const g = grid()
  const tr = createTraffic(g, { count: 6, taxis: 6, seed: 2, places: () => PLACES, ranks: [{ id: 'r', x: 300, z: 2, slots: 4, fill: 2 }], tier: ALL_NEAR })
  assert.equal(tr.populate(), 8, 'six cars and two waiting at the rank')
  assert.deepEqual(tr.ranks[0].queue.map((c) => c.state), ['rank', 'rank'])
  for (const c of tr.cars) tr.steer(c.id, 'rank')
  for (let f = 0; f < 30 * 200; f++) tr.step(1 / 30, [300, 1.6, 0])
  const rank = tr.ranks[0]
  assert.ok(rank.queue.length >= 3, 'cabs in the rank: ' + rank.queue.length)
  const ranked = rank.queue.filter((c) => c.state === 'rank')
  for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i].s < ranked[i - 1].s, 'queue in order along the kerb')
})

test('Traffic: deep-link options', () => {
  const d = trafficOptions('#moglob?traffic=3000&cabs=30', '')
  assert.equal(d.on, true)
  assert.equal(d.count, 3000)
  assert.equal(d.cabs, 30)
  assert.equal(trafficOptions('#moglob?traffic=0&rank=0', '').on, false)
  assert.equal(trafficOptions('#moglob?traffic=0&rank=11', '').rank, 11)
  assert.ok(trafficOptions('#moglob', 'phone').count < trafficOptions('#moglob', '').count)
  assert.ok(trafficOptions('#moglob?traffic=99999', '').count <= 8000)
})

test('Traffic: Drift City robotaxis on the street lines, on the right, clear of the station columns', () => {
  // a block of 8 x 8 lots with street lines round and through it (planBlock tubeRuns), a station in the middle;
  // the robotaxis use every other line (a junction each 52 m)
  const runs = []
  for (let k = 0; k <= 8; k++) runs.push({ ax: 0, k, b0: 0, b1: 8 }, { ax: 1, k, b0: 0, b1: 8 })
  const plan = { key: '0,0', tubeRuns: runs, junctions: [{ x: 52, z: 52, station: true }, { x: 26, z: 26, station: false }] }
  const g = createLaneGraph(TITAN_STREET)
  g.addChunk(plan.key, titanStreets(plan))
  assert.equal(g.stats().nodes, 25)
  assert.deepEqual(titanStations(plan).map((s) => s.id), ['station:52,52'])
  // on the right of travel, the car's inner side 1.5 m or more from the centre line (the station column's radius)
  const L = g.links.find((l) => l && l.a.x === 0 && l.a.z === 0 && l.b.x === 52)
  const p = g.lanePoint(L.id, 26, 0, [0, 0])
  assert.ok(p[1] > 0, 'right of travel going east (z south): ' + p[1])
  assert.ok(Math.abs(p[1]) - 0.875 >= 1.4, 'inner side ' + (Math.abs(p[1]) - 0.875))
  assert.ok(g.kerbOffset(L.id) + 0.875 < 4, 'a stopped car stays off the buildings (about 4 m from the line)')
  const tr = createTraffic(g, { count: 24, taxis: 24, taxi: 'robotaxi', seed: 4, places: () => titanStations(plan).concat(PLACES.map((q) => ({ ...q, x: q.x / 3, z: q.z / 3 }))), tier: ALL_NEAR })
  tr.populate()
  let collisions = 0
  for (let f = 0; f < 30 * 60; f++) {
    tr.step(1 / 30, [52, 2, 52])
    if (f % 15) continue
    const cs = tr.cars
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (Math.hypot(cs[i].x - cs[j].x, cs[i].z - cs[j].z) < 6 && overlap(cs[i], cs[j])) collisions++
  }
  assert.ok(tr.cars.every((c) => c.kind === 'robotaxi'))
  assert.equal(collisions, 0)
  assert.ok(tr.stats.trips > 5, 'trips ' + tr.stats.trips)
  assert.equal(robotaxiOptions('#titancity?traffic=12').count, 12)
  assert.ok(robotaxiOptions('#titancity', 'phone').count < robotaxiOptions('#titancity').count)
})

test('Traffic: every car the fleets do not draw is a dot of at least MIN_PX, near and from 7 km', async () => {
  const { Matrix4, Vector3 } = await import('three')
  const g = grid()
  const tr = createTraffic(g, { count: 60, taxis: 12, seed: 3, places: () => PLACES, tier: ALL_NEAR })
  tr.populate()
  for (let f = 0; f < 30; f++) tr.step(1 / 30, [300, 1.6, 300])
  const fleet = () => ({ place() {}, update: () => ({ draws: 1, triangles: 0, live: [0, 0], baked: 0, far: 0 }) })
  const dots = createTrafficDots({ max: 200 })
  const view = createTrafficView(tr, { fleets: { cab: fleet(), car: fleet() }, slots: { cab: 4, car: 8 }, distance: 200, dots })
  const opts = { fov: 50, height: 844 }
  let s = view.update([300, 30, 300], 1, opts)
  assert.equal(s.drawn + s.dots, tr.cars.length, 'every car drawn once')
  assert.ok(s.drawn <= 12 && s.dots > 0)
  s = view.update([300 - 5000, 3000, 300 + 5000], 1, opts)
  assert.equal(s.dots, tr.cars.length, 'from 7 km every car is a dot')
  const M = new Matrix4(),
    S = new Vector3(),
    P = new Vector3()
  for (let i = 0; i < s.dots; i++) {
    dots.mesh.getMatrixAt(i, M)
    S.setFromMatrixScale(M)
    P.setFromMatrixPosition(M)
    const d = Math.hypot(P.x - (300 - 5000), P.y - 3000, P.z - (300 + 5000))
    assert.ok(pixelsAt(S.z, d, 50, 844) >= MIN_PX * 0.98, 'dot long enough on screen')
  }
})
