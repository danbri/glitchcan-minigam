// Autonomous traffic on a lane graph (lanes.js), shared by every world: cars
// are agents with trips, not scripts. Each car has a goal (a place, a rank, a
// fare, a parking space), plans its route with A* (route.js), re-plans when a
// road is blocked or its tile unloads, keeps its lane, follows the car ahead
// with the Intelligent Driver Model, takes turns at junctions (the major road
// first, then by arrival; nobody waits for ever), stops for people and for big
// bodies in the road (the world's obstacles hook: the contact layer), turns
// back when the road stays blocked, parks at the kerb and queues at taxi ranks.
// Taxis (cabs, robotaxis) answer hails.
// Simulation detail by distance from the eye: near cars do everything above and
// are bodies in the world's contact layer; middle cars follow lanes, cars and
// junction rules; far cars move along their routes in batches within a time
// budget a frame; past the loaded roads, cars are counts per road (ghosts) and
// come back when the road loads again.
// No three.js, no DOM: Node tests drive it. Docs: docs/traffic-20261215.md.
// Lessons: skills/traffic/SKILL.md.
import { createSearch, timesTo } from './route.js'

/** Tier settings by device (metres, counts, milliseconds a frame). */
export const TRAFFIC_TIERS = Object.freeze({
  desktop: { near: 90, mid: 420, maxNear: 40, maxMid: 500, farMs: 1.5, planMs: 1.0 },
  small: { near: 55, mid: 260, maxNear: 16, maxMid: 160, farMs: 0.6, planMs: 0.5 },
})
/** The Intelligent Driver Model of a calm city driver. */
export const IDM = Object.freeze({ accel: 1.4, brake: 2.6, headway: 1.3, gap: 2.2, delta: 4 })
export const CAR_LENGTH = 5.1
/** Links shorter than this (metres) between two junctions make one junction for reservation (OSM pieces of 1 m). */
export const SHORT_LINK = 3
/** A hail goes to the free taxi that reaches it first by driving time, if one can within this (seconds); else a
 * taxi comes into the loaded roads out of sight (from the per-road counts) that far away or less. */
export const HAIL_REACH = 150
/** Links between two junctions up to this long join them too when a car cannot wait on them clear of both boxes. */
export const HUB_LINK = 8
const MAX_BRAKE = 7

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

/** IDM acceleration for speed v, desired v0, gap to the leader (metres, bumper to bumper) and closing speed dv. */
export function idm(v, v0, gap, dv, p = IDM) {
  const free = 1 - Math.pow(Math.max(0, v) / Math.max(0.1, v0), p.delta)
  if (!(gap < 200)) return p.accel * free
  const star = p.gap + Math.max(0, v * p.headway + (v * dv) / (2 * Math.sqrt(p.accel * p.brake)))
  return p.accel * (free - (star / Math.max(0.1, gap)) ** 2)
}

// a car standing at the kerb (in these states it waits; it is not in traffic)
const KERB_STATES = new Set(['park', 'pause', 'rank', 'pickup', 'drop', 'held'])

const turnOf = (L, N) => {
  // signed turn angle from L to N: + to the left (x east, z south: left of (dx, dz) is (dz, -dx))
  const cross = L.dz * N.dx - L.dx * N.dz
  const dot = L.dx * N.dx + L.dz * N.dz
  return Math.atan2(-cross, dot)
}

/**
 * Traffic on `graph` (createLaneGraph). Options:
 *   count        cars in the loaded roads (spread over them by lane length; more come with new roads)
 *   taxis        how many of them are taxis (kind `taxi`); the rest are private cars (kind 'car')
 *   taxi         the taxi kind: 'cab' or 'robotaxi'
 *   seed, tier   'desktop' or 'small' (TRAFFIC_TIERS), or an object of those fields
 *   places()     -> [{ id, name, x, z }]: real places private cars drive between (named streets, doors)
 *   ranks        [{ id, x, z, slots, fill }]: taxi ranks (snapped to the nearest link's kerb; `fill` taxis wait
 *                there at the start, in addition to `count`)
 *   obstacles(car, range) -> metres to the nearest person or body in the car's lane ahead (near cars only)
 *   groundAt(x, z) -> metres (pose height; optional)
 *   levels(link) -> [ya, yb] | null: the heights of a link's ends when it is below the street (a tunnel; tunnels.js);
 *                a car on such a link is posed at that height and has `under` set. setLevels(fn) changes it later.
 * Returns { cars, step(dt, eye), hail, steer, find, stats, ... }.
 */
export function createTraffic(graph, options = {}) {
  const {
    count = 200,
    taxis = Math.round(count * 0.25),
    taxi = 'cab',
    seed = 7,
    places = () => [],
    ranks: rankSpecs = [],
    obstacles = null,
    groundAt = null,
    prefix = '',
    hailReach = HAIL_REACH,
  } = options
  let levels = options.levels ?? null
  const tier = typeof options.tier === 'object' ? { ...TRAFFIC_TIERS.desktop, ...options.tier } : TRAFFIC_TIERS[options.tier] ?? TRAFFIC_TIERS.desktop
  const rnd = random(seed)
  const links = graph.links
  const cars = [] // active cars
  const byId = new Map()
  const pool = [] // removed car objects for reuse
  const ghosts = new Map() // chunk key -> Map(road -> { taxi, car })
  const hails = [] // open hails
  const ranks = []
  let t = 0
  let serial = 0
  let density = 0 // cars a lane metre, from the first load
  let taxiShare = count > 0 ? taxis / count : 0
  let farCursor = 0
  let tierT = 0
  const nearR = { r: tier.near },
    midR = { r: tier.mid }
  const planQueue = [] // near and middle cars
  const lazyQueue = [] // far cars (their plans wait for spare time)
  // connected parts of the road network (a car plans only to goals in its own part)
  let compDirty = true
  let compOf = new Int32Array(0) // node id -> part (-1: none)
  let compSize = []
  let mainSize = 0 // the size a part needs to be a main part
  function components() {
    // strongly connected parts (one-way roads: a goal must be reachable, not only joined), Tarjan without recursion,
    // in typed arrays by node id (with Maps it took 9 to 12 ms on the 4,842 nodes round Canary Wharf, each time a
    // tile loaded)
    if (!compDirty) return
    compDirty = false
    const t0 = performance.now()
    let n = 0
    for (const v of graph.nodes.values()) if (v.id >= n) n = v.id + 1
    const index = new Int32Array(n).fill(-1),
      low = new Int32Array(n),
      onStack = new Uint8Array(n),
      comp = new Int32Array(n).fill(-1)
    const stack = [],
      work = [],
      workI = []
    compSize = []
    let next = 0
    for (const root of graph.nodes.values()) {
      if (index[root.id] >= 0) continue
      index[root.id] = low[root.id] = next++
      stack.push(root)
      onStack[root.id] = 1
      work.push(root)
      workI.push(0)
      while (work.length) {
        const top = work.length - 1
        const v = work[top]
        const i = workI[top]
        if (i < v.out.length) {
          workI[top]++
          const w = links[v.out[i]]?.b
          if (!w) continue
          if (index[w.id] < 0) {
            index[w.id] = low[w.id] = next++
            stack.push(w)
            onStack[w.id] = 1
            work.push(w)
            workI.push(0)
          } else if (onStack[w.id] && index[w.id] < low[v.id]) low[v.id] = index[w.id]
          continue
        }
        work.pop()
        workI.pop()
        if (work.length) {
          const u = work[work.length - 1]
          if (low[v.id] < low[u.id]) low[u.id] = low[v.id]
        }
        if (low[v.id] === index[v.id]) {
          const k = compSize.length
          let size = 0,
            w
          do {
            w = stack.pop()
            onStack[w.id] = 0
            comp[w.id] = k
            size++
          } while (w !== v)
          compSize.push(size)
        }
      }
    }
    compOf = comp
    let big = 0
    for (const z of compSize) if (z > big) big = z
    mainSize = Math.min(40, 0.2 * big)
    stats.partsMs = performance.now() - t0
  }
  /** The part of the network a link is in (both its ends in one strongly connected part), else -1 (a link between parts). */
  const partOf = (id) => {
    components()
    const L = links[id]
    if (!L) return -1
    const k = compOf[L.a.id] ?? -1
    return k === (compOf[L.b.id] ?? -1) ? k : -1
  }
  /** The part a car on link id drives into (its end node's). */
  const carPart = (id) => {
    components()
    return links[id] ? compOf[links[id].b.id] ?? -1 : -1
  }
  /** Links of the bigger parts only (a lone service road is no place to start or end a trip). */
  const mainPart = (id) => {
    const k = partOf(id)
    return k >= 0 && compSize[k] >= mainSize
  }
  const stops = [] // [{ link, s }]: stop points the world sets
  const stats = {
    cars: 0, near: 0, mid: 0, far: 0, ghosts: 0, parked: 0, ranked: 0, ms50: 0, ms95: 0, failedApart: 0,
    ms: 0, nearMs: 0, midMs: 0, farMs: 0, planMs: 0, planMax: 0, partsMs: 0, planDone: 0, planWait: 0, expanded: 0, stalePlans: 0, farDone: 0,
    plans: 0, unheld: 0, replans: 0, failedPlans: 0, uturns: 0, trips: 0, hails: 0, fares: 0, rescued: 0, maxStopped: 0,
    radii: [0, 0],
  }
  const tmp = [0, 0],
    tmp2 = [0, 0]

  // ------------------------------------------------------------------ lanes: ordered lists of cars

  function laneList(c) {
    return links[c.link]?.cars[c.lane] ?? null
  }
  /** Insert a car into its lane list, the leader (largest s) first. */
  function enter(c) {
    if (c.inLane) return
    const list = laneList(c)
    if (!list) return
    let i = list.length
    while (i > 0 && list[i - 1].s < c.s) i--
    list.splice(i, 0, c)
    c.inLane = true
  }
  function leave(c) {
    if (!c.inLane) return
    const list = laneList(c)
    if (list) {
      const i = list.indexOf(c)
      if (i >= 0) list.splice(i, 1)
    }
    c.inLane = false
  }
  /** Room on a lane at s (no car within `ahead` metres in front, `behind` metres behind). */
  function room(link, lane, s, ahead = CAR_LENGTH + 3, behind = CAR_LENGTH + 6) {
    const L = links[link]
    if (!L) return false
    for (const o of L.cars[lane]) if (o.s > s - behind && o.s < s + ahead) return false
    return true
  }

  // ------------------------------------------------------------------ cars

  function makeCar(kind, link, s, lane) {
    const c = pool.pop() ?? {}
    const n = serial++
    Object.assign(c, {
      id: prefix + (kind === 'car' ? 'car:' : kind + ':') + n,
      n,
      kind,
      taxi: kind !== 'car',
      link,
      lane,
      s,
      v: 0,
      route: null,
      ri: 0,
      dest: null,
      job: null,
      state: 'drive',
      tier: 'far',
      x: 0,
      z: 0,
      y: 0,
      yaw: 0,
      steer: 0,
      spin: 0,
      side: 0, // 0 in the lane, 1 at the kerb (pulling in or out between)
      inLane: false,
      stopped: 0,
      why: null,
      holds: null,
      trail: null,
      asks: null,
      waitUntil: 0,
      fare: null,
      lastT: t,
      prev: -1,
      planAt: 0,
      uturn: null,
      kerb: null,
      rank: null,
      agent: null,
      trips: 0,
      replans: 0,
      lastTrip: t,
      blockedFor: 0,
      lamps: 1,
      planQueued: false,
      planOpts: null,
      search: null,
    })
    cars.push(c)
    byId.set(c.id, c)
    enter(c)
    pose(c)
    return c
  }
  function removeCar(c) {
    c.search?.cancel()
    c.search = null
    leave(c)
    release(c)
    unkerb(c)
    if (c.rank) {
      const q = c.rank.queue
      q.splice(q.indexOf(c), 1)
      c.rank = null
    }
    if (c.fare) {
      c.fare.cab = null
      if (c.fare.state !== 'riding') c.fare.state = 'open'
      else c.fare.state = 'lost'
      c.fare = null
    }
    const i = cars.indexOf(c)
    if (i >= 0) cars.splice(i, 1)
    byId.delete(c.id)
    pool.push(c)
  }

  /** Spread `n` cars over the given links by lane length (taxi share as set). Returns the number placed. */
  function spawn(n, linkIds, kinds = null) {
    const live = linkIds.filter((id) => links[id] && links[id].len > 2 * setback(links[id].b) + 8 && mainPart(id))
    if (!live.length || n <= 0) return 0
    let total = 0
    const cum = live.map((id) => (total += links[id].len * links[id].lanes))
    let placed = 0
    for (let k = 0, tries = 0; k < n && tries < n * 8; tries++) {
      const u = rnd() * total
      let lo = 0,
        hi = cum.length - 1
      while (lo < hi) {
        const m = (lo + hi) >> 1
        if (cum[m] < u) lo = m + 1
        else hi = m
      }
      const id = live[lo],
        L = links[id]
      const lane = Math.floor(rnd() * L.lanes)
      // not in a junction's box (a car there has not asked for it)
      const back = setback(L.b)
      const s = back + 2 + rnd() * (L.len - 2 * back - 4)
      if (!room(id, lane, s, CAR_LENGTH + 4, CAR_LENGTH + 4)) continue
      const kind = kinds ? kinds[k] : rnd() < taxiShare ? taxi : 'car'
      const c = makeCar(kind, id, s, lane)
      c.v = L.speed * 0.6
      k++
      placed++
    }
    return placed
  }

  // ------------------------------------------------------------------ the graph changes

  graph.on(({ added, removed, chunk }) => {
    compDirty = true
    hubs = null
    for (const n of graph.nodes.values()) n.group = null
    placeSnaps.clear()
    if (removed.length) {
      const gone = new Set(removed)
      let store = ghosts.get(chunk)
      for (const c of cars.slice()) {
        if (gone.has(c.link)) {
          // a count on its road, until the road loads again
          if (!store) ghosts.set(chunk, (store = new Map()))
          const road = links[c.link].road
          const g = store.get(road) ?? { taxi: 0, car: 0 }
          g[c.taxi ? 'taxi' : 'car']++
          store.set(road, g)
          removeCar(c)
        } else if (c.route && c.route.some((id, i) => i > c.ri && gone.has(id))) {
          // the road ahead unloads: plan again (later, outside the graph's change)
          c.route = null
          c.replans++
          stats.replans++
          wantPlan(c)
        }
      }
      for (const r of ranks) if (gone.has(r.link)) r.link = -1
      for (const h of hails) if (h.at && gone.has(h.at.id)) h.at = null
      for (const n of graph.nodes.values()) {
        n.holders = n.holders.filter((h) => !gone.has(h.in) && !h.path.some((id) => gone.has(id)))
        n.waiting = n.waiting.filter((w) => !gone.has(w.in))
      }
    }
    if (added.length) {
      const store = ghosts.get(chunk)
      if (store) {
        // the cars that were here come back on their roads
        ghosts.delete(chunk)
        for (const [road, g] of store) {
          const on = added.filter((id) => links[id]?.road === road)
          const kinds = [...Array(g.taxi).fill(taxi), ...Array(g.car).fill('car')]
          spawn(kinds.length, on.length ? on : added, kinds)
        }
      } else if (density > 0) {
        let lm = 0
        for (const id of added) lm += links[id].len * links[id].lanes
        spawn(Math.round(lm * density), added)
      }
      for (const r of ranks) if (r.link < 0) snapRank(r)
    }
    // the parts now, with the tile's own cost (1 to 3 ms), not later inside the planner's budget
    components()
  })

  /** Fill the loaded roads: the first call sets the density that later roads get. */
  function populate() {
    const ids = []
    for (const L of links) if (L) ids.push(L.id)
    if (!ids.length) return 0
    for (const r of ranks) if (r.link < 0) snapRank(r)
    const n = spawn(count, ids)
    density = count / Math.max(1, graph.laneMetres)
    // ranks with `fill`: that many taxis already waiting in their slots (more than `count`)
    let filled = 0
    for (const r of ranks)
      for (let k = 0; r.link >= 0 && k < Math.min(r.fill, r.slots); k++) {
        const c = makeCar(taxi, r.link, slotS(r, k), 0)
        if (kerbClear(r.link)) leave(c)
        takeKerb(c, c.s)
        c.rank = r
        c.job = 'rank'
        r.queue.push(c)
        c.state = 'rank'
        c.side = 1
        c.since = t
        pose(c)
        filled++
      }
    return n + filled
  }

  // ------------------------------------------------------------------ ranks and kerbs

  function snapRank(r) {
    const hit = graph.nearest(r.x, r.z, 120, (L) => L.len > 8 + r.slots * 6.2)
    if (!hit) return
    r.link = hit.id
    const L = links[hit.id]
    // the front slot ahead of the point, the queue behind it along the kerb
    r.s = Math.max(6 + (r.slots - 1) * 6.2, Math.min(L.len - 6, hit.s + ((r.slots - 1) * 6.2) / 2))
    L.rankZone = [slotS(r, r.slots - 1) - 3, r.s + 3]
    // a rank in the lane (a narrow street): no through traffic on that link
    if (!kerbClear(L.id)) L.noThrough = true
  }
  for (const spec of rankSpecs) {
    const r = { id: spec.id ?? 'rank:' + ranks.length, name: spec.name ?? null, x: spec.x, z: spec.z, slots: spec.slots ?? 3, fill: spec.fill ?? 0, link: -1, s: 0, queue: [] }
    ranks.push(r)
  }
  const slotS = (r, k) => r.s - k * 6.2

  /** Kerb places taken on a link: [{ s, car }]. */
  function kerbFree(L, s) {
    if (L.rankZone && s > L.rankZone[0] - 4 && s < L.rankZone[1] + 4) return false
    if (!L.kerb) return true
    for (const k of L.kerb) if (Math.abs(k.s - s) < 6.4) return false
    return true
  }
  function takeKerb(c, s) {
    unkerb(c)
    const L = links[c.link]
    if (!L.kerb) L.kerb = []
    c.kerb = { s, link: L.id }
    L.kerb.push({ s, car: c })
  }
  function unkerb(c) {
    if (!c.kerb) return
    const L = links[c.kerb.link]
    const i = L?.kerb ? L.kerb.findIndex((k) => k.car === c) : -1
    if (i >= 0) L.kerb.splice(i, 1)
    c.kerb = null
  }

  // ------------------------------------------------------------------ trips and plans

  function snap(x, z, filter = null) {
    return graph.nearest(x, z, 150, (L) => L.len > 14 && (!filter || filter(L)))
  }
  // the road by each place, kept until the roads change (a search of the link grid 150 m round costs up to 2 ms,
  // and a trip tries up to six places)
  const placeSnaps = new Map()
  function snapPlace(p) {
    const k = p.id ?? p.x + ',' + p.z
    let hit = placeSnaps.get(k)
    if (hit === undefined) {
      hit = snap(p.x, p.z)
      placeSnaps.set(k, hit)
    }
    return hit && links[hit.id] ? hit : null
  }
  /** A goal on a road the car can reach (its own part of the network). */
  const reach2 = (c) => {
    const k = carPart(c.link)
    return (L) => partOf(L.id) === k
  }
  /** Choose the next goal of a car with none. */
  function chooseTrip(c) {
    if (c.taxi && !c.fare && !c.agent) {
      // a free taxi goes to the nearest rank with room, else cruises to a place
      let best = null,
        bd = Infinity
      for (const r of ranks) {
        if (r.link < 0 || r.queue.length >= r.slots || partOf(r.link) !== carPart(c.link)) continue
        const d = Math.hypot(r.x - c.x, r.z - c.z)
        if (d < bd) (bd = d), (best = r)
      }
      if (best && bd < 1500) {
        best.queue.push(c)
        c.rank = best
        c.job = 'rank'
        c.dest = { id: best.link, s: slotS(best, best.queue.length - 1), name: best.name ?? best.id, kerb: true, rank: best }
        return
      }
    }
    const list = places()
    let dest = null
    for (let k = 0; k < 6 && list.length; k++) {
      const p = list[Math.floor(rnd() * list.length)]
      // a trip of 120 m to 1.6 km (a longer one is many short ones: the plan stays cheap)
      const d = Math.hypot(p.x - c.x, p.z - c.z)
      if (d < 120 || d > 1600) continue
      const hit = snapPlace(p)
      if (hit && partOf(hit.id) === carPart(c.link)) {
        dest = { id: hit.id, s: Math.max(6, Math.min(links[hit.id].len - 6, hit.s)), name: p.name ?? p.id, place: p.id, kerb: true }
        break
      }
    }
    if (!dest) {
      // no place: a random link far enough away
      for (let k = 0; k < 6; k++) {
        const L = links[Math.floor(rnd() * links.length)]
        const d = L ? Math.hypot(L.ax - c.x, L.az - c.z) : 0
        if (L && L.len > 20 && d > 150 && d < 1600 && partOf(L.id) === carPart(c.link)) {
          dest = { id: L.id, s: L.len / 2, name: L.name, kerb: true }
          break
        }
      }
    }
    c.job = c.taxi ? 'cruise' : 'trip'
    c.dest = dest
  }
  function wantPlan(c) {
    if (c.planQueued) return
    plan(c)
  }
  /**
   * Ask for a route (the planner in step() runs the search in slices within tier.planMs, so no frame pays for a
   * whole A*). Until it is done the car keeps its old route or follows its lane. opts: uturn, turnBack (try the
   * U-turn first, then without it), urgent (to the front: a hail), then(ok) when done. A new request replaces a
   * search under way (the goal may have changed).
   */
  function plan(c, uturn = false, turnBack = false, opts = null) {
    c.search?.cancel()
    c.search = null
    c.planOpts = { uturn, turnBack, then: opts?.then ?? null, tries: 0 }
    if (!c.planQueued) {
      c.planQueued = true
      const q = c.tier === 'far' && !opts?.urgent ? lazyQueue : planQueue
      if (opts?.urgent) q.unshift(c)
      else q.push(c)
    }
    stats.planWait = planQueue.length + lazyQueue.length
  }
  /** Start the search of a queued car: false when there is nothing to search (no goal, no road). */
  function beginPlan(c) {
    const o = c.planOpts ?? (c.planOpts = { uturn: false, turnBack: false, then: null, tries: 0 })
    if (links[c.link] && (!c.dest || !links[c.dest.id])) chooseTrip(c)
    if (!links[c.link] || !c.dest) {
      // nothing to plan for now (no goal found): the car follows its lane and asks again later
      c.planQueued = false
      c.planOpts = null
      c.planAt = t
      o.then?.(false)
      return false
    }
    stats.plans++
    if (partOf(c.dest.id) !== carPart(c.link)) {
      stats.failedApart++
      return endPlan(c, null)
    }
    c.search = createSearch(graph, c.link, c.dest.id, {
      now: t,
      uturn: o.uturn,
      turnBack: o.turnBack,
      again: c.dest.id === c.link && c.dest.s < c.s - 0.5,
      maxExpand: c.tier === 'far' ? 3000 : 6000,
    })
    return true
  }
  /** A search ended: take its route from where the car is now, or give up the goal. */
  function endPlan(c, path) {
    const o = c.planOpts
    c.search = null
    c.planQueued = false
    c.planOpts = null
    c.planAt = t
    if (path) {
      // the car drove on while the search ran: start the route at its link; a link gone or the car off the
      // route: search again from here (a few times, then the car follows its lane and asks later)
      const i = path.indexOf(c.link)
      if (i >= 0 && path.every((id) => links[id])) {
        c.route = i ? path.slice(i) : path
        c.ri = 0
        o?.then?.(true)
        return true
      }
      if (o && o.tries < 3) {
        stats.stalePlans++
        plan(c, false, false, { then: o.then })
        c.planOpts.tries = o.tries + 1
        return false
      }
      c.route = null
      o?.then?.(false)
      return false
    }
    // a U-turn first was not possible: without it
    if (o?.turnBack) {
      plan(c, true, false, { then: o.then, urgent: true })
      return false
    }
    stats.failedPlans++
    // unreachable (a one-way maze, a road not loaded): another goal next time
    if (c.rank) {
      const q = c.rank.queue
      q.splice(q.indexOf(c), 1)
      c.rank = null
    }
    if (c.fare) {
      c.fare.state = 'open'
      c.fare.cab = null
      c.fare = null
      c.job = null
    }
    c.dest = null
    c.route = null
    o?.then?.(false)
    return false
  }
  /** The planner: searches in slices until the frame's budget is spent; the queue's head keeps its search. */
  function runPlanner(budget) {
    const t0 = performance.now()
    const deadline = t0 + budget
    let n = 0,
      skips = 0
    while (performance.now() < deadline) {
      const q = planQueue.length ? planQueue : lazyQueue
      if (!q.length || skips >= q.length) break
      const c = q.shift()
      if (byId.get(c.id) !== c || !c.planQueued) {
        if (byId.get(c.id) !== c) c.planQueued = false
        continue
      }
      // a car turning round plans when the turn is done
      if (c.uturn) {
        q.push(c)
        skips++
        continue
      }
      if (!c.search && !beginPlan(c)) continue
      const r = c.search.run(deadline)
      if (r === 'more') {
        q.unshift(c) // the same search goes on next frame
        break
      }
      stats.expanded += c.search.expanded
      n++
      endPlan(c, r === 'done' ? c.search.path : null)
    }
    const ms = performance.now() - t0
    stats.planMs = ms
    stats.planDone = n
    stats.planWait = planQueue.length + lazyQueue.length
    if (ms > stats.planMax) stats.planMax = ms
  }
  /** The link after the current one: the route's, else a random allowed one (cars between plans). */
  function nextLink(c) {
    // a junction held for one way out is crossed that way (a new plan takes effect after it), through the short
    // links of a junction made of several nodes
    const h = c.holds
    if (h && links[c.link] && hub(links[c.link].b) === h.node) {
      const i = c.link === h.in ? 0 : h.path.indexOf(c.link) + 1
      if (i > 0 || c.link === h.in) if (i < h.path.length && links[h.path[i]]) return h.path[i]
    }
    if (c.route && c.ri + 1 < c.route.length) return c.route[c.ri + 1]
    if (c.route && c.ri + 1 >= c.route.length && c.dest) return -1 // the last link: stop at the goal
    let opts = graph.next(c.link)
    if (!opts.length) return -1
    // not into a link closed to through traffic (a rank in the lane) while there is another way
    const open = opts.filter((id) => !links[id]?.noThrough)
    if (open.length) opts = open
    if (c.wander == null || c.wander.from !== c.link) c.wander = { from: c.link, to: opts[Math.floor(rnd() * opts.length)] }
    return opts.includes(c.wander.to) ? c.wander.to : opts[0]
  }
  function arrive(c) {
    c.trips++
    c.lastTrip = t
    stats.trips++
  }

  // ------------------------------------------------------------------ junctions

  function holdsAt(node, c) {
    return node.holders.some((h) => h.car === c)
  }
  // Junctions joined by links shorter than SHORT_LINK (or up to HUB_LINK when no car can wait on them clear of
  // both boxes) are one junction for reservation, its hub; a car holds the hub from the stop line, through its
  // short links, until its tail is clear of the last node (OpenStreetMap pieces of 1 m at Wade's Place).
  let hubs = null
  function hub(node) {
    if (!node.junction) return node
    if (!hubs) hubs = new Map()
    let h = hubs.get(node.id)
    if (h) return h
    // the group: junctions reached over short links (either way)
    const group = [node]
    for (let i = 0; i < group.length && group.length < 8; i++) {
      const n = group[i]
      for (const id of [...n.out, ...n.in]) {
        const L = links[id]
        if (!L || !hubLink(L)) continue
        const m = L.a === n ? L.b : L.a
        if (m.junction && !group.includes(m)) group.push(m)
      }
    }
    // the hub: the group's lowest node id (the same whichever node asks first)
    for (const n of group) if (n.id < h?.id || !h) h = n
    for (const n of group) hubs.set(n.id, h)
    h.group = group
    return h
  }
  /** A link between two junctions too short for a car to wait on clear of both boxes. */
  function hubLink(L) {
    if (L.len < SHORT_LINK) return true
    if (!L.a.junction || !L.b.junction) return false
    let w = 0
    for (const id of L.a.out) if (links[id]) w = Math.max(w, graph.halfWidth(id))
    return L.len < Math.min(HUB_LINK, setback(L.b) + CAR_LENGTH / 2 + w)
  }
  /** The way through a hub: the next link, then the short links on (the route's, else the only way) to the first link out. */
  function hubPath(c, out, node) {
    const path = []
    let id = out
    for (let k = 0; id >= 0 && links[id] && k < 8; k++) {
      path.push(id)
      const N = links[id]
      if (!hubLink(N) || hub(N.b) !== node || !N.b.junction) break
      const r = c.route ? c.route.indexOf(id, c.ri) : -1
      if (r >= 0 && r + 1 < c.route.length) id = c.route[r + 1]
      else {
        const o = graph.next(id)
        id = o.length === 1 ? o[0] : o.length ? o[0] : -1
      }
    }
    return path
  }
  /** Give up the reservations (the junction ahead, the one behind and the request). */
  function release(c) {
    for (const h of [c.holds, c.trail]) if (h) h.node.holders = h.node.holders.filter((x) => x !== h)
    c.holds = null
    c.trail = null
    releaseAsk(c)
  }
  function releaseAsk(c) {
    if (c.asks) {
      const n = c.asks.node
      n.waiting = n.waiting.filter((w) => w.car !== c)
      c.asks = null
    }
  }
  /** A reservation is given back once the car's tail is clear: past the hub's last node by a car length and 4 m. */
  function clearHolds(c) {
    const b = links[c.link]?.b
    for (const key of ['trail', 'holds']) {
      const h = c[key]
      if (!h || !h.left) continue
      if (b && hub(b) === h.node && c.link !== h.path[h.path.length - 1]) continue
      if (h.past + c.s > CAR_LENGTH + 4) {
        h.node.holders = h.node.holders.filter((x) => x !== h)
        c[key] = null
      }
    }
  }
  function roomPast(w) {
    const L = links[w.out]
    if (!L) return true
    const lane = Math.min(w.car.lane, L.lanes - 1)
    const list = L.cars[lane]
    const tail = list[list.length - 1]
    return !(tail && tail !== w.car && tail.s < CAR_LENGTH * 1.5 + 4)
  }
  // Two movements through a junction conflict when their paths cross or they merge into the same link; a car
  // behind another from the same approach follows it. Paths: the lane from the in-link's end to the out-link's
  // start through the corner (posAt's curve), as four straight pieces. Cached by the pair of links.
  const pathCache = new Map()
  const PATH_N = 8
  function movePath(inId, path, lane) {
    const k = inId * 4 + lane + ':' + path.join(',')
    let p = pathCache.get(k)
    if (p) return p
    const A = links[inId]
    const seq = [inId, ...path]
    const back = hubSetback(A.b)
    let through = 0
    for (let i = 0; i < path.length - 1; i++) through += links[path[i]].len
    // the path posAt draws: the stop line, the corners (r either side of each node), to where the junction is let go
    const d0 = -Math.min(A.len, back),
      d1 = through + Math.min(links[path[path.length - 1]].len, CAR_LENGTH + 4.5)
    p = []
    for (let i = 0; i <= PATH_N; i++) {
      const q = [0, 0]
      seqPoint(seq, d0 + ((d1 - d0) * i) / PATH_N, lane, q)
      p.push(q)
    }
    if (pathCache.size > 20000) pathCache.clear()
    pathCache.set(k, p)
    return p
  }
  /** A point d metres past the end of seq[0] along the links of seq, with posAt's corners at each node. */
  function seqPoint(seq, d, lane, out) {
    let i = 0,
      s = links[seq[0]].len + d
    while (i + 1 < seq.length && s > links[seq[i]].len) s -= links[seq[i++]].len
    const id = seq[i],
      L = links[id]
    const la = Math.min(lane, L.lanes - 1)
    if (i + 1 < seq.length && seq[i + 1] !== L.rev) {
      const r = cornerR(id, seq[i + 1])
      if (s > L.len - r) return corner(id, seq[i + 1], s - L.len, r, lane, out)
    }
    if (i > 0 && seq[i - 1] !== L.rev) {
      const r = cornerR(seq[i - 1], id)
      if (s < r) return corner(seq[i - 1], id, s, r, lane, out)
    }
    return graph.lanePoint(id, Math.max(0, Math.min(L.len, s)), la, out)
  }
  const cross2 = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
  function segHit(p, q, r, s2) {
    const d1 = cross2(r[0], r[1], s2[0], s2[1], p[0], p[1]),
      d2 = cross2(r[0], r[1], s2[0], s2[1], q[0], q[1]),
      d3 = cross2(p[0], p[1], q[0], q[1], r[0], r[1]),
      d4 = cross2(p[0], p[1], q[0], q[1], s2[0], s2[1])
    return d1 * d2 < 0 && d3 * d4 < 0
  }
  function compatible(a, b) {
    // one behind the other in a lane: it follows
    if (a.in === b.in && a.car.lane === b.car.lane) return true
    if (!links[a.in] || !links[b.in] || !links[a.out] || !links[b.out] || a.path.some((id) => !links[id]) || b.path.some((id) => !links[id])) return a.in === b.in
    // into one lane of the same link (a lane drop at a junction): one at a time, in turn (a zipper)
    if (a.out === b.out) {
      const n = links[a.out].lanes
      if (a.in !== b.in || Math.min(a.car.lane, n - 1) === Math.min(b.car.lane, n - 1)) return false
    }
    const P = movePath(a.in, a.path, a.car.lane),
      Q = movePath(b.in, b.path, b.car.lane)
    for (let i = 0; i < PATH_N; i++) for (let j = 0; j < PATH_N; j++) if (segHit(P[i], P[i + 1], Q[j], Q[j + 1])) return false
    // two bodies 1.9 m wide, at an angle on a turn: paths closer than 3.2 m touch (two lanes side by side are 3.4)
    for (let i = 0; i <= PATH_N; i++) for (let j = 0; j <= PATH_N; j++) if (Math.hypot(P[i][0] - Q[j][0], P[i][1] - Q[j][1]) < 3.2) return false
    return true
  }
  /** May car c (on link L, going to link out) enter node now? Registers it as waiting; grants when its turn. */
  function junctionGo(c, L, out) {
    const node = hub(L.b)
    if (c.holds?.node === node) return true
    let w = c.asks?.node === node ? c.asks : null
    const turn = out >= 0 && links[out] ? turnOf(L, links[out]) : 0
    if (!w) {
      releaseAsk(c)
      w = { car: c, node, in: L.id, out, path: [out], rank: L.rank, since: t, turn }
      node.waiting.push(w)
      c.asks = w
    }
    w.path = hubPath(c, out, node)
    w.out = w.path[w.path.length - 1] ?? out
    w.turn = turn
    // room past the junction (do not block the box)
    if (!roomPast(w)) return false
    // holders that do not let this car through
    for (const h of node.holders) {
      if (t - h.since > 25) {
        // a holder that stalls does not hold the junction for ever
        if (h.car.holds === h) h.car.holds = null
        if (h.car.trail === h) h.car.trail = null
        node.holders = node.holders.filter((x) => x !== h)
        continue
      }
      if (!compatible(h, w)) return false
    }
    if (node.holders.length >= 4) return false
    // the best of the waiting: the longest wait past 7 s, else the major road, else the first to arrive
    let best = null
    for (const o of node.waiting) {
      if (o.car.tier === 'far' || node.holders.some((h) => !compatible(h, o)) || !roomPast(o)) continue
      // only the cars near the line take part (a car 40 m back does not hold the junction)
      if (o !== w && links[o.in] && links[o.in].len - o.car.s > 30) continue
      if (!best) best = o
      else {
        const ow = t - o.since > 7,
          bw = t - best.since > 7
        if (ow !== bw ? ow : o.rank !== best.rank ? o.rank > best.rank : o.since < best.since) best = o
      }
    }
    if (best && best !== w && !compatible(best, w)) return false
    node.waiting = node.waiting.filter((x) => x !== w)
    c.asks = null
    // the junction behind, if its box is not yet clear, stays held until it is
    if (c.holds) {
      if (c.trail) c.trail.node.holders = c.trail.node.holders.filter((x) => x !== c.trail)
      c.trail = c.holds
    }
    const h = { car: c, node, in: L.id, out: w.out, path: w.path, since: t, turn, left: false, past: 0 }
    node.holders.push(h)
    c.holds = h
    return true
  }

  // ------------------------------------------------------------------ pose

  const R = 6
  /** Position at s + ds along the car's link, blended round the corner into the next link (quadratic Bezier). */
  function posAt(c, ds, out) {
    let id = c.link,
      s = c.s + ds,
      nx = c.tier === 'far' ? -1 : nextLink(c),
      pv = c.prev
    const L = links[id]
    if (s > L.len && nx >= 0 && links[nx]) {
      s -= L.len
      pv = id
      id = nx
      nx = -1
    }
    const len = links[id].len
    const lane = Math.min(c.lane, links[id].lanes - 1)
    const shift = c.side * (graph.kerbOffset(id) - laneOffset(id, lane))
    // the corner into the next link, or out of the last one (the same curve both sides of the node)
    if (nx >= 0 && links[nx] && nx !== links[id].rev) {
      const r = cornerR(id, nx)
      if (s > len - r) return corner(id, nx, s - len, r, lane, out, shift)
    }
    if (pv >= 0 && links[pv] && links[pv].b === links[id].a && pv !== links[id].rev && c.side === 0) {
      const r = cornerR(pv, id)
      if (s < r) return corner(pv, id, s, r, Math.min(c.lane, links[pv].lanes - 1), out, 0)
    }
    return graph.lanePoint(id, Math.max(0, Math.min(len, s)), lane, out, shift)
  }
  const cornerR = (a, b) => Math.min(R, links[a].len / 2, links[b].len / 2)
  /** A point of the corner from link a into link b, d metres from the node (negative before it), radius r. */
  function corner(a, b, d, r, lane, out, shift = 0) {
    const u = (d + r) / (2 * r)
    const nl = Math.min(lane, links[b].lanes - 1),
      la = Math.min(lane, links[a].lanes - 1)
    const p0 = graph.lanePoint(a, links[a].len - r, la, tmp, shift)
    const ax = p0[0],
      az = p0[1]
    const p2 = graph.lanePoint(b, r, nl, tmp2)
    const bx = p2[0],
      bz = p2[1]
    // the control point: where the two lanes' lines meet (a turn keeps to its lanes, the inside one tight and the
    // outside one wide); between their ends when the roads run nearly straight on
    const e = graph.lanePoint(a, links[a].len, la, tmp)
    const ex = e[0],
      ez = e[1]
    const f = graph.lanePoint(b, 0, nl, tmp2)
    const A = links[a],
      B = links[b]
    const den = A.dx * B.dz - A.dz * B.dx
    let cx = (ex + f[0]) / 2,
      cz = (ez + f[1]) / 2
    if (Math.abs(den) > 0.3) {
      const k = ((f[0] - ex) * B.dz - (f[1] - ez) * B.dx) / den
      cx = ex + A.dx * k
      cz = ez + A.dz * k
    }
    const v = 1 - u
    out[0] = v * v * ax + 2 * v * u * cx + u * u * bx
    out[1] = v * v * az + 2 * v * u * cz + u * u * bz
    return out
  }
  const laneOffset = graph.laneOffset
  // a car stopped at this link's kerb is clear of the lane (a wide street), else it stays in the lane's order and
  // the cars behind wait or turn round (Drift's narrow streets)
  const kerbClear = (id) => graph.kerbOffset(id) - laneOffset(id, 0) >= 2.2
  const pA = [0, 0],
    pB = [0, 0],
    pC = [0, 0]
  function pose(c, dt = 0) {
    if (!links[c.link]) return
    if (c.uturn) return uturnPose(c)
    const px = c.x,
      pz = c.z
    if (c.tier === 'far' || c.side > 0) {
      const L = links[c.link]
      graph.lanePoint(c.link, c.s, Math.min(c.lane, L.lanes - 1), pA, c.side * (graph.kerbOffset(c.link) - laneOffset(c.link, Math.min(c.lane, L.lanes - 1))))
      c.x = pA[0]
      c.z = pA[1]
      c.yaw = Math.atan2(L.dx, L.dz) + (c.pull ? c.pull * 0.18 * graph.sideSign : 0)
      c.steer = c.pull ? 0.3 * Math.sign(c.pull) * graph.sideSign : 0
    } else {
      posAt(c, 0, pA)
      posAt(c, 1.5, pB)
      posAt(c, 3, pC)
      c.x = pA[0]
      c.z = pA[1]
      const yaw = Math.atan2(pB[0] - pA[0], pB[1] - pA[1])
      const yaw2 = Math.atan2(pC[0] - pB[0], pC[1] - pB[1])
      let dy = yaw2 - yaw
      dy = Math.atan2(Math.sin(dy), Math.cos(dy))
      // a kinematic bicycle: the front wheels' angle from the change of heading per metre and the wheelbase
      const steer = Math.max(-0.6, Math.min(0.6, Math.atan((2.98 * dy) / 1.5)))
      c.steer += (steer - c.steer) * Math.min(1, dt * 6)
      // pulling in or out: the body turns a little towards the kerb
      c.yaw = yaw + (c.pull ? c.pull * 0.18 * graph.sideSign : 0)
    }
    if (dt > 0) c.spin = (c.spin + Math.hypot(c.x - px, c.z - pz) / 0.345) % (Math.PI * 2)
    height(c)
  }
  /** The car's height: its tunnel's level along the link, else the ground's. */
  function height(c) {
    const L = links[c.link]
    if (levels && L) {
      if (L.level === undefined) L.level = levels(L) ?? null
      if (L.level) {
        const f = Math.max(0, Math.min(1, c.s / L.len))
        c.y = L.level[0] + (L.level[1] - L.level[0]) * f
        c.under = true
        return
      }
    }
    c.under = false
    if (groundAt) c.y = groundAt(c.x, c.z)
  }

  // ------------------------------------------------------------------ U-turns

  function startUturn(c) {
    const L = links[c.link]
    const r = links[L.rev]
    if (!r) return false
    const s2 = Math.max(1, r.len - c.s)
    const lane = Math.min(c.lane, r.lanes - 1)
    if (!room(r.id, lane, s2, 14, 10)) return false
    // the loop swings the nose forward: room ahead in its own lane
    if (c.inLane) {
      const list = L.cars[c.lane]
      const i = list.indexOf(c)
      if (i > 0 && list[i - 1].s - c.s < 9.5) return false
    }
    leave(c)
    release(c)
    graph.lanePoint(c.link, c.s, Math.min(c.lane, L.lanes - 1), pA)
    graph.lanePoint(r.id, s2, lane, pB)
    c.uturn = { t0: t, dur: 5, ax: pA[0], az: pA[1], bx: pB[0], bz: pB[1], fx: L.dx, fz: L.dz, to: r.id, s: s2, lane }
    c.v = 0
    stats.uturns++
    return true
  }
  function uturnPose(c) {
    const u = c.uturn
    const k = Math.min(1, (t - u.t0) / u.dur)
    const a = Math.PI * k
    // a half loop: across from lane to lane, bulging 4 m forward (a turn in the road, not a spin on the spot)
    const mx = (u.ax + u.bx) / 2,
      mz = (u.az + u.bz) / 2
    const hx = (u.ax - u.bx) / 2,
      hz = (u.az - u.bz) / 2
    c.x = mx + hx * Math.cos(a) + u.fx * 4 * Math.sin(a)
    c.z = mz + hz * Math.cos(a) + u.fz * 4 * Math.sin(a)
    // heading: the tangent of the loop
    const tx = -hx * Math.sin(a) + u.fx * 4 * Math.cos(a),
      tz = -hz * Math.sin(a) + u.fz * 4 * Math.cos(a)
    c.yaw = Math.atan2(tx, tz)
    c.steer = 0.55 * Math.sign(graph.sideSign) * (k < 1 ? 1 : 0)
    height(c)
  }
  function finishUturn(c) {
    const u = c.uturn
    c.uturn = null
    c.prev = -1
    c.link = u.to
    c.s = u.s
    c.lane = u.lane
    if (!links[c.link]) return
    enter(c)
    if (c.route && c.route[c.ri + 1] === u.to) c.ri++
    else wantPlan(c)
  }

  // ------------------------------------------------------------------ one car, near or middle

  function drive(c, dt, near) {
    const L = links[c.link]
    if (!L) return
    // standing at the kerb: parked, at a rank, picking up or setting down
    if (c.state !== 'drive') return kerbside(c, dt)
    if (!c.route && !c.planQueued && t - c.planAt > 2) wantPlan(c)
    const N = L.len - c.s
    const next = nextLink(c)

    let v0 = L.speed
    let gap = Infinity,
      dv = 0
    c.why = null
    let tailRoom = Infinity // metres the car may move before it touches the last car on the links ahead
    // the car ahead in the lane, or the last one on the next link
    const list = L.cars[c.lane]
    const i = list.indexOf(c)
    const lead = i > 0 ? list[i - 1] : null
    if (lead) {
      gap = lead.s - c.s - CAR_LENGTH
      // a car standing at the kerb in the lane: stop well back (room to turn round)
      if (KERB_STATES.has(lead.state)) gap -= 3
      dv = c.v - lead.v
      c.why = 'car'
    } else if (next >= 0 && links[next]) {
      // the last car on the links ahead (OpenStreetMap lines are cut into short pieces: look up to 60 m on)
      let id = next,
        lane = c.lane,
        ahead = N,
        k = 0
      while (id >= 0 && links[id] && ahead < 60 && k++ < 8) {
        const NL = links[id]
        lane = Math.min(lane, NL.lanes - 1)
        const nlist = NL.cars[lane]
        const tail = nlist[nlist.length - 1]
        if (tail && tail !== c) {
          gap = ahead + tail.s - CAR_LENGTH
          tailRoom = gap - 0.3
          dv = c.v - tail.v
          c.why = 'car'
          break
        }
        ahead += NL.len
        if (k === 1 && !tail) {
          // a car just over the node on any way out (the one ahead that turned another way) still blocks it
          for (const o of L.b.out) {
            if (o === id || o === L.rev || !links[o]) continue
            const O = links[o]
            if (O.dx * NL.dx + O.dz * NL.dz < 0.8) continue
            for (const list of O.cars) {
              const t2 = list[list.length - 1]
              if (t2 && t2 !== c && t2.s < CAR_LENGTH + 1 && N + t2.s - CAR_LENGTH < gap) {
                gap = N + t2.s - CAR_LENGTH
                tailRoom = gap - 0.3
                dv = c.v - t2.v
                c.why = 'car'
              }
            }
          }
          if (c.why === 'car') break
        }
        // further on: the route's next link, or the only way on
        const r = c.route ? c.route.indexOf(id, c.ri) : -1
        const after = r >= 0 && r + 1 < c.route.length ? c.route[r + 1] : graph.next(id)
        id = Array.isArray(after) ? (after.length === 1 ? after[0] : -1) : after
      }
    }
    // a lane that ends at the next node (not a junction: there the reservation takes turns): the cars of the
    // lanes that become one go in turn, whoever is ahead first (a zipper); the lane that ends gives way on a tie
    let mergeStop = Infinity
    if (next >= 0 && links[next] && links[next].lanes < L.lanes && !L.b.junction && N < 45) {
      const nl = links[next].lanes
      const into = Math.min(c.lane, nl - 1)
      const key = (q) => q.s - (q.lane >= nl ? 0.6 : 0) - 0.01 * q.lane
      const me = key(c)
      for (let l = 0; l < L.lanes; l++) {
        if (l === c.lane || Math.min(l, nl - 1) !== into) continue
        const other = L.cars[l]
        let o = null
        for (let k = other.length - 1; k >= 0; k--)
          if (key(other[k]) > me) {
            o = other[k]
            break
          }
        if (!o) continue
        const g = o.s - c.s - CAR_LENGTH
        if (g < gap) {
          gap = Math.max(0.1, g)
          dv = c.v - o.v
          c.why = 'merge'
        }
        // side by side: wait short of where the lanes close in (the corner, r before the node)
        if (g < 0.5) mergeStop = Math.min(mergeStop, N - cornerR(c.link, next) - CAR_LENGTH / 2 - 0.5)
        else mergeStop = Math.min(mergeStop, g - 0.3)
      }
    }
    // the corner: slower for a sharper turn
    if (next >= 0 && links[next]) {
      const turn = Math.abs(turnOf(L, links[next]))
      const corner = Math.max(3.2, L.speed * (1 - turn / 2.2))
      v0 = Math.min(v0, Math.sqrt(corner * corner + 2 * IDM.brake * 0.6 * Math.max(0, N - 3)))
    }
    // a stop: the goal on this link, the end of a road with nowhere to go, a junction not yet ours
    // d: metres from the car's centre to where it must stand
    let hard = Infinity
    const stopAt = (d, why) => {
      if (d + IDM.gap - 0.3 < gap) {
        gap = d + IDM.gap - 0.3
        dv = c.v
        c.why = why
      }
      if (d < hard) hard = d
    }
    if (tailRoom < hard) hard = tailRoom
    if (mergeStop < Infinity) stopAt(mergeStop, 'merge')
    const lastLeg = c.route && c.ri === c.route.length - 1 && c.dest && c.dest.id === c.link
    if (lastLeg) stopAt(c.dest.s - c.s, 'goal')
    else if (next < 0) stopAt(N - 1, 'end')
    const line = hubSetback(L.b)
    // only the first car in its lane asks for the junction (a car behind cannot cross before it)
    if (L.b.junction && next >= 0 && !lead && N < Math.max(22, (c.v * c.v) / (2 * IDM.brake) + 12) + line) {
      if (!junctionGo(c, L, next)) stopAt(N - line, 'junction')
      else if (c.holds && L.rank < maxRankIn(L.b)) v0 = Math.min(v0, Math.max(4, Math.sqrt(16 + 2 * IDM.brake * Math.max(0, N - 2))))
    }
    // people and bodies in the lane (near cars: the world's contact layer and its people)
    if (near && obstacles) {
      const d = obstacles(c, 30)
      // the obstacle's distance from the car's centre; the nose stands 2 m short of it
      if (d < 30) stopAt(d - CAR_LENGTH / 2 - 2, 'obstacle')
    }
    // stop points the world sets (a Parkie's paddle across the lane): near and middle cars
    for (const p of stops) if (p.link === c.link && p.s > c.s - 1) stopAt(p.s - c.s - CAR_LENGTH / 2 - 1.5, 'stop')
    let a = idm(c.v, v0, gap, dv)
    a = Math.max(-MAX_BRAKE, a)
    c.v = Math.max(0, c.v + a * dt)
    let ds = c.v * dt
    // never into the car ahead
    if (lead) ds = Math.max(0, Math.min(ds, lead.s - CAR_LENGTH - 0.3 - c.s))
    ds = Math.min(ds, Math.max(0, hard))
    c.s += ds
    if (ds < 0.01 * dt + 1e-9 && c.v < 0.1) c.v = 0
    // stopped: how long, and why
    if (c.v < 0.3) c.stopped += dt
    else c.stopped = 0
    if (c.why === 'obstacle' && c.stopped > 6) blocked(c)
    // behind a car standing at the kerb in the lane (a narrow street): turn round or go another way
    else if (c.why === 'car' && c.stopped > 8 && lead && KERB_STATES.has(lead.state)) blocked(c, true)
    else if (c.why === 'car' && c.stopped > 10 && L.blockedUntil > t) blocked(c)
    // the goal reached
    if (lastLeg && c.s >= c.dest.s - 1.2 && c.v < 0.5) return reach(c)
    // over the node
    if (c.s > L.len) {
      if (next < 0 || !links[next]) {
        c.s = L.len
        c.v = 0
      } else if (L.b.junction && c.holds?.node !== hub(L.b) && !junctionGo(c, L, next)) {
        // never over a junction without holding it
        stats.unheld++
        c.s = L.len
        c.v = 0
      } else cross(c, next)
    }
    // the junctions left behind: given back once the car's tail is clear of them
    if (c.holds || c.trail) clearHolds(c)
  }
  /** Where cars wait short of a junction: clear of the widest road crossing it, metres from the node to the car's centre. */
  function setback(node) {
    if (node.setbackOf === node.out.length + node.in.length * 1000) return node.setback
    let w = 0
    for (const id of node.out) {
      const L = links[id]
      if (L) w = Math.max(w, graph.halfWidth(id))
    }
    // roads that meet at a small angle (a slip road joining) are side by side well before the node: wait where
    // they part (their half widths over the sine of the angle), at most 30 m back
    let merge = 0
    const ins = node.in.filter((id) => links[id])
    for (let i = 0; i < ins.length; i++)
      for (let j = i + 1; j < ins.length; j++) {
        const A = links[ins[i]],
          B = links[ins[j]]
        if (A.rev === B.id) continue
        const sin = Math.abs(A.dx * B.dz - A.dz * B.dx)
        if (A.dx * B.dx + A.dz * B.dz > 0 && sin < 0.85) merge = Math.max(merge, Math.min(30, (graph.halfWidth(A.id) + graph.halfWidth(B.id) + 1.8) / Math.max(0.1, sin)))
      }
    node.setback = Math.max(w + CAR_LENGTH / 2 + 0.8, merge)
    node.setbackOf = node.out.length + node.in.length * 1000
    return node.setback
  }
  /** The stop line before a junction that is part of a hub: clear of the widest road at any of its nodes. */
  function hubSetback(node) {
    const g = hub(node).group
    if (!g || g.length < 2) return setback(node)
    let m = 0
    for (const n of g) m = Math.max(m, setback(n) + (n === node ? 0 : Math.hypot(n.x - node.x, n.z - node.z)))
    return Math.min(m, 30)
  }
  function maxRankIn(node) {
    let m = 0
    for (const id of node.in) if (links[id] && links[id].rank > m) m = links[id].rank
    return m
  }
  function cross(c, next) {
    const L = links[c.link]
    // metres past each held junction (its box is let go when the tail is clear)
    for (const h of [c.holds, c.trail])
      if (h) {
        if (h.left) h.past += L.len
        else if (c.link === h.in) h.left = true
      }
    leave(c)
    c.s -= L.len
    c.prev = c.link
    c.link = next
    c.lane = Math.min(c.lane, links[next].lanes - 1)
    if (c.route && c.route[c.ri + 1] === next) c.ri++
    else if (c.route) {
      c.route = null
      wantPlan(c)
    }
    if (c.asks) releaseAsk(c)
    enter(c)
  }
  /** The lane ahead stays blocked: mark the road and turn back, or plan round it. */
  function blocked(c, shut = false) {
    const L = links[c.link]
    if (!(L.blockedUntil > t)) L.blockedUntil = t + 40
    if (c.uturn) return
    c.replans++
    stats.replans++
    // the way on is shut: turn back (an obstacle on this link), else round by another road
    const long = c.stopped > 20
    const rev = L.rev
    plan(c, true, shut || c.why === 'obstacle', {
      urgent: true,
      then(ok) {
        if (ok && c.route.length > 1 && c.route[1] === rev && c.link === L.id) {
          if (startUturn(c)) return
        }
        // nowhere to go from here: wait, then try the U-turn anyway
        if (!ok && long && c.link === L.id) startUturn(c)
      },
    })
    c.stopped = 0
  }

  // ------------------------------------------------------------------ at the kerb

  function reach(c) {
    const d = c.dest
    c.route = null
    if (d?.rank) {
      c.state = 'pull'
      c.next = 'rank'
    } else if (c.fare && c.job === 'pickup') {
      c.state = 'pull'
      c.next = 'pickup'
    } else if (c.fare && c.job === 'fare') {
      c.state = 'pull'
      c.next = 'drop'
    } else {
      c.state = 'pull'
      c.next = c.agent?.cmd === 'stop' ? 'held' : c.taxi ? 'pause' : 'park'
    }
    const L = links[c.link]
    // a free taxi in a narrow street (a stop would shut the lane): on to the next trip without stopping
    if (!d?.rank && !c.fare && !c.agent && c.taxi && !kerbClear(c.link)) {
      c.state = 'drive'
      c.dest = null
      arrive(c)
      wantPlan(c)
      return
    }
    // a kerb place: here, or a little further on or back; none free: drive on and look again
    let s = c.s
    if (!d?.rank) {
      s = -1
      for (const k of [0, 1, 2, 3, 4, 5]) {
        const q = c.s + k * 6.5
        if (q > 4 && q < L.len - 4 && kerbFree(L, q)) {
          s = q
          break
        }
      }
      if (s < 0) {
        c.state = 'drive'
        c.dest = c.fare || c.agent ? { ...d, s: Math.min(L.len - 6, d.s + 13) } : null
        if (c.dest) c.route = [c.link]
        else wantPlan(c)
        c.ri = 0
        return
      }
    }
    takeKerb(c, s)
    c.pullT = 0
    arrive(c)
  }
  function kerbside(c, dt) {
    const L = links[c.link]
    c.stopped = 0
    // a fare for a cab at the kerb: out to fetch it
    if (c.fare && c.fare.state === 'assigned' && (c.state === 'rank' || c.state === 'park' || c.state === 'pause')) return pullOut(c, true)
    if (c.state === 'pull') {
      // along the lane to the kerb place (at most 3 m/s, behind the car ahead), then in over 2.5 s
      if (c.kerb.s - c.s > 0.8 && c.pullT === 0) {
        let s2 = Math.min(L.len, c.s + 3 * dt, c.kerb.s)
        if (c.inLane) {
          const list = L.cars[c.lane]
          const i = list.indexOf(c)
          if (i > 0) s2 = Math.min(s2, list[i - 1].s - CAR_LENGTH - 0.5)
        }
        c.v = Math.max(0, (s2 - c.s) / dt)
        c.s = Math.max(c.s, s2)
        return
      }
      c.pullT += dt
      c.side = Math.min(1, c.pullT / 2.5)
      c.pull = Math.sin(Math.PI * c.side)
      c.v = 0.8 * (1 - c.side)
      if (c.side > 0.6 && c.inLane && kerbClear(c.link)) leave(c)
      if (c.side >= 1) {
        c.pull = 0
        c.v = 0
        c.state = c.next
        c.since = t
        if (c.state === 'park') c.waitUntil = t + 20 + 160 * rnd()
        else if (c.state === 'pause') c.waitUntil = t + 4 + 10 * rnd()
        else if (c.state === 'pickup') {
          c.fare.state = 'waiting'
          c.waitUntil = t + 75
        } else if (c.state === 'drop') c.waitUntil = t + 3
      }
      return
    }
    if (c.state === 'leave') {
      c.pullT += dt
      c.side = Math.max(0, 1 - c.pullT / 2.5)
      c.pull = -Math.sin(Math.PI * c.side)
      c.v = Math.min(L.speed, c.v + 1.2 * dt)
      const list = L.cars[c.lane]
      const i = list.indexOf(c)
      const lead = i > 0 ? list[i - 1] : null
      if (lead && lead.s - c.s - CAR_LENGTH < 4) c.v = Math.max(0, Math.min(c.v, (lead.s - c.s - CAR_LENGTH - 1) / 2))
      c.s += c.v * dt
      if (c.s > L.len - 0.5) c.s = L.len - 0.5
      if (c.side <= 0) {
        c.pull = 0
        c.state = 'drive'
      }
      return
    }
    if (c.state === 'rank') {
      // the queue moves up: roll along the kerb to this cab's slot
      const r = c.rank
      if (!r || r.link !== c.link) return pullOut(c, true)
      const k = r.queue.indexOf(c)
      const want = slotS(r, Math.max(0, k))
      if (want > c.s + 0.05) {
        const s0 = c.s
        c.s = Math.min(want, c.s + 2 * dt)
        c.spin = (c.spin + (c.s - s0) / 0.345) % (Math.PI * 2)
        if (c.kerb) c.kerb.s = c.s
        const kb = links[c.link].kerb?.find((x) => x.car === c)
        if (kb) kb.s = c.s
        pose(c)
      }
      return
    }
    if (c.state === 'pickup') {
      const f = c.fare
      if (!f) return pullOut(c, true)
      if (f.state === 'waiting' && (f.ready ? f.ready(c) : t - c.since > 2)) {
        f.state = 'boarding'
        f.boardAt = t
        f.onBoard?.(c)
      }
      if (f.state === 'boarding' && t - f.boardAt > 2.5) {
        f.state = 'riding'
        c.job = 'fare'
        const hit = snap(f.to.x, f.to.z, reach2(c))
        c.dest = hit ? { id: hit.id, s: Math.max(6, Math.min(links[hit.id].len - 6, hit.s)), name: f.to.name ?? 'the fare', kerb: true } : null
        c.lamps = 1
        return pullOut(c)
      }
      if (t > c.waitUntil && f.state === 'waiting') {
        // nobody came: the hail lapses
        f.state = 'lapsed'
        hails.splice(hails.indexOf(f), 1)
        c.fare = null
        c.job = null
        c.dest = null
        return pullOut(c)
      }
      return
    }
    if (c.state === 'drop') {
      if (t < c.waitUntil) return
      const f = c.fare
      if (f) {
        f.state = 'done'
        f.onAlight?.(c, c.x, c.z)
        hails.splice(hails.indexOf(f), 1)
        stats.fares++
        c.fare = null
      }
      c.job = null
      c.dest = null
      return pullOut(c)
    }
    if (c.state === 'park' || c.state === 'pause' || c.state === 'held') {
      if (c.state === 'held' || t < c.waitUntil) return
      c.dest = null
      c.job = null
      return pullOut(c)
    }
  }
  /** Back into the lane when there is room (a new goal first). */
  function pullOut(c, now = false) {
    const L = links[c.link]
    if (!now && !room(c.link, c.lane, c.s, CAR_LENGTH + 4, 18)) return
    if (now && !room(c.link, c.lane, c.s, CAR_LENGTH + 2, 8)) return
    // a car standing at the kerb just ahead: the nose would swing into it
    if (L.kerb) for (const k of L.kerb) if (k.car !== c && k.s > c.s && k.s - c.s < 7) return
    if (c.rank) {
      const q = c.rank.queue
      q.splice(q.indexOf(c), 1)
      c.rank = null
    }
    unkerb(c)
    c.state = 'leave'
    c.pullT = 0
    c.v = 0
    if (!c.dest) chooseTrip(c)
    plan(c)
    enter(c)
    c.s = Math.min(c.s, L.len - 0.5)
  }

  // ------------------------------------------------------------------ far cars

  function farStep(c, dt) {
    const L = links[c.link]
    if (!L) return
    if (c.state !== 'drive') {
      // far at the kerb: the same rules without the animation
      if (c.state === 'pull' || c.state === 'leave') {
        c.pullT = 10
        if (c.state === 'pull' && c.kerb && !c.inLane) c.s = c.kerb.s
        else if (c.state === 'pull' && c.kerb) {
          leave(c)
          c.s = c.kerb.s
          if (!kerbClear(c.link)) enter(c)
        }
      }
      kerbside(c, dt)
      pose(c)
      return
    }
    if (!c.route && !c.planQueued && t - c.planAt > 4) wantPlan(c)
    const list = L.cars[c.lane]
    const i = list.indexOf(c)
    const lead = i > 0 ? list[i - 1] : null
    const v = L.speed * 0.8
    let s = c.s + v * dt
    if (lead) s = Math.min(s, lead.s - CAR_LENGTH - 3)
    const lastLeg = c.route && c.ri === c.route.length - 1 && c.dest && c.dest.id === c.link
    if (lastLeg && s >= c.dest.s - 1) {
      c.s = Math.max(c.s, Math.min(s, c.dest.s))
      c.v = 0
      reach(c)
      c.pullT = 10
      return
    }
    c.v = Math.max(0, (s - c.s) / Math.max(1e-3, dt))
    c.s = Math.max(c.s, s)
    if (c.v < 0.3) c.stopped += dt
    else c.stopped = 0
    while (c.s > links[c.link].len) {
      const next = nextLink(c)
      if (next < 0 || !links[next]) {
        c.s = links[c.link].len
        break
      }
      // room on the next link (its tail)
      const nl = Math.min(c.lane, links[next].lanes - 1)
      const nlist = links[next].cars[nl]
      const tail = nlist[nlist.length - 1]
      if (tail && tail.s < c.s - links[c.link].len + CAR_LENGTH + 2) {
        c.s = links[c.link].len
        break
      }
      cross(c, next)
    }
    // a far car that cannot move for long is put back on a free road (out of sight: nobody sees it jump)
    if (c.stopped > 90) {
      let id = -1
      for (let k = 0; k < 24 && id < 0; k++) {
        const l = links[Math.floor(rnd() * links.length)]
        if (l && l.len > 30 && !l.cars[0].length && mainPart(l.id)) id = l.id
      }
      if (id >= 0) {
        leave(c)
        release(c)
        c.link = id
        c.prev = -1
        c.lane = 0
        c.s = links[id].len / 2
        c.route = null
        c.dest = null
        if (c.rank) {
          const q = c.rank.queue
          q.splice(q.indexOf(c), 1)
          c.rank = null
        }
        enter(c)
        stats.rescued++
      }
      c.stopped = 0
    }
    pose(c)
  }

  // ------------------------------------------------------------------ hails (taxis)

  /**
   * A hail: a person at (x, z) wants a taxi to `to` ({ x, z, name }). ready(cab) -> true when the person is at
   * the cab (default: 2 s after it stops); onBoard(cab), onAlight(cab, x, z). Returns the hail record
   * ({ state: open, assigned, waiting, boarding, riding, done, lapsed }).
   */
  function hail({ id = 'hail:' + serial++, x, z, to, ready = null, onBoard = null, onAlight = null, who = null } = {}) {
    const h = { id, x, z, to, ready, onBoard, onAlight, who, state: 'open', cab: null, t, at: null }
    hails.push(h)
    stats.hails++
    dispatch()
    return h
  }
  let lastEye = null
  function dispatch() {
    for (const h of hails) {
      if (h.state !== 'open') continue
      // the kerb on a road of the main network (a dead-end piece the cabs cannot reach would keep the hail open)
      const hit = h.at && links[h.at.id] ? h.at : snap(h.x, h.z, (L) => mainPart(L.id))
      if (!hit) continue
      h.at = hit
      const L = links[hit.id]
      const s = Math.max(6, Math.min(L.len - 6, hit.s))
      // driving times to the person (a search backwards from the kerb), again each 10 s while no taxi comes
      if (!h.times || t - h.timesAt > 10) {
        h.times = timesTo(graph, hit.id, s, { now: t, maxSeconds: hailReach + 60 })
        h.timesAt = t
      }
      let best = null,
        bt = Infinity
      for (const c of cars) {
        if (!c.taxi || c.fare || c.agent || c.uturn || !['drive', 'rank', 'park', 'pause'].includes(c.state)) continue
        const T0 = h.times.get(c.link)
        if (T0 == null || T0 > hailReach + 10) continue
        // from where the car is on its link; on the person's link already past them: round the block (not counted)
        let time = T0 - c.s / links[c.link].speed
        if (time < 0) continue
        // a taxi at a rank is ready to go; one at the kerb pulls out first
        time += c.state === 'rank' ? -10 : c.state === 'drive' ? 0 : 5
        if (time < bt) (bt = time), (best = c)
      }
      if (!best) best = taxiFromCounts(h)
      if (!best) continue
      h.state = 'assigned'
      h.cab = best.id
      h.eta = Math.round(bt < Infinity ? bt : h.times.get(best.link) ?? 0)
      best.fare = h
      best.job = 'pickup'
      best.lamps = 0.6
      best.dest = { id: hit.id, s, name: 'a hail', kerb: true }
      if (best.rank && best.state === 'drive') {
        const q = best.rank.queue
        q.splice(q.indexOf(best), 1)
        best.rank = null
      }
      // driving: a new route now; at the kerb: kerbside() pulls out when there is room
      if (best.state === 'drive') plan(best, false, false, { urgent: true })
    }
  }
  /**
   * No free taxi within hailReach of a hail: one comes into the loaded roads out of sight, on a road the search
   * reached (30 s or more away, past the near ring from the eye), taken from the per-road counts of the roads that
   * are not loaded when there are any, else a free cab out of sight and out of reach moves there (the number of
   * cars stays the same either way).
   */
  function taxiFromCounts(h) {
    let pick = -1,
      pd = -Infinity
    const ex = lastEye ? lastEye[0] : h.x,
      ez = lastEye ? lastEye[2] : h.z
    for (const [id, time] of h.times) {
      const L = links[id]
      if (!L || time < 30 || L.len < 2 * setback(L.b) + 10 || !mainPart(id)) continue
      const d = Math.hypot((L.ax + L.bx) / 2 - ex, (L.az + L.bz) / 2 - ez)
      if (d < nearR.r + 40 || !room(id, 0, L.len / 2)) continue
      // the nearest such road by time (the taxi comes soon), out of sight
      const score = -time
      if (score > pd) (pd = score), (pick = id)
    }
    if (pick < 0) return null
    for (const store of ghosts.values())
      for (const g of store.values())
        if (g.taxi > 0) {
          g.taxi--
          return arrival(pick)
        }
    // no count to take: a free cab out of sight and out of reach leaves (the number of cabs stays the same; the
    // crowd hails all the time, and one more cab a hail filled the roads)
    let far = null,
      fd = (nearR.r + 40) ** 2
    for (const c of cars) {
      if (!c.taxi || c.fare || c.agent || c.uturn || c.state === 'rank' || (h.times.get(c.link) ?? Infinity) <= hailReach) continue
      const d = (c.x - ex) ** 2 + (c.z - ez) ** 2
      if (d > fd) (fd = d), (far = c)
    }
    if (!far) return null
    removeCar(far)
    stats.hailMoves = (stats.hailMoves ?? 0) + 1
    return arrival(pick, false)
  }
  function arrival(id, more = true) {
    const c = makeCar(taxi, id, links[id].len / 2, 0)
    if (more) stats.hailSpawns = (stats.hailSpawns ?? 0) + 1
    return c
  }

  // ------------------------------------------------------------------ the step

  /** Step by dt seconds with the eye at [x, y, z] (metres), or null (everything middle). */
  function step(dt, eye = null) {
    if (!(dt > 0)) return stats
    dt = Math.min(dt, 0.1)
    const t0 = performance.now()
    lastEye = eye
    t += dt
    // tiers, four times a second; rings shrink when too many cars are in them (as the crowd's)
    // a full pass every quarter second (at least 1/8 of the cars a frame)
    tierT += dt
    classify(eye, Math.max(64, Math.ceil(cars.length * Math.max(0.125, tierT / 0.25))))
    tierT = 0
    // the plans: searches in slices within the budget
    runPlanner(tier.planMs)
    if (hails.some((h) => h.state === 'open') && Math.floor(t * 2) !== Math.floor((t - dt) * 2)) dispatch()
    // near and middle cars, every frame, leaders first (each lane's order is kept)
    const tn = performance.now()
    let nMs = 0
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]
      if (c.tier === 'far') continue
      const a = performance.now()
      if (c.uturn) {
        uturnPose(c)
        if (t - c.uturn.t0 >= c.uturn.dur) finishUturn(c)
        continue
      }
      // catch up time spent far
      const d = Math.min(1, t - c.lastT)
      c.lastT = t
      drive(c, Math.max(dt, Math.min(d, 0.1)), c.tier === 'near')
      if (byId.get(c.id) === c) pose(c, dt)
      if (c.tier === 'near') nMs += performance.now() - a
      if (c.stopped > stats.maxStopped && c.state === 'drive' && c.why !== 'junction') stats.maxStopped = c.stopped
    }
    stats.nearMs = nMs
    stats.midMs = performance.now() - tn - nMs
    // far cars: round robin within the budget, each by the time since its last turn
    const tf = performance.now()
    let done = 0
    const n = cars.length
    for (let k = 0; k < n && performance.now() - tf < tier.farMs; k++) {
      if (farCursor >= cars.length) farCursor = 0
      const c = cars[farCursor++]
      if (!c || c.tier !== 'far') continue
      const d = Math.min(2, t - c.lastT)
      c.lastT = t
      farStep(c, d)
      done++
    }
    stats.farDone = done
    stats.farMs = performance.now() - tf
    stats.ms = performance.now() - t0
    // the median and the 95th percentile of the last 128 steps (refreshed every 32 steps)
    ring[ringAt++ & 127] = stats.ms
    if ((ringAt & 31) === 0) {
      const q = ring.slice(0, Math.min(128, ringAt)).sort((x, y) => x - y)
      stats.ms50 = q[q.length >> 1]
      stats.ms95 = q[Math.min(q.length - 1, Math.floor(q.length * 0.95))]
    }
    return stats
  }
  const ring = new Float32Array(128)
  let ringAt = 0
  // The tiers: a slice of the cars a frame (all of them every quarter second at 30 frames a second and more), so
  // no frame pays for all; the counts and the rings move when the slice wraps.
  let classCursor = 0
  const acc = { near: 0, mid: 0, parked: 0, ranked: 0 }
  function classify(eye, slice) {
    const ex = eye ? eye[0] : 0,
      ez = eye ? eye[2] : 0
    const ey = eye ? eye[1] : 0
    const nr2 = nearR.r * nearR.r,
      mr2 = midR.r * midR.r
    const end = Math.min(cars.length, classCursor + slice)
    for (let i = classCursor; i < end; i++) {
      const c = cars[i]
      const d2 = (c.x - ex) ** 2 + (c.z - ez) ** 2 + (eye ? Math.max(0, ey - c.y - 2) ** 2 : 0)
      const was = c.tier
      c.tier = !eye ? 'mid' : d2 < nr2 ? 'near' : d2 < mr2 ? 'mid' : 'far'
      if (c.tier === 'near') acc.near++
      else if (c.tier === 'mid') acc.mid++
      if (c.state === 'park') acc.parked++
      else if (c.state === 'rank') acc.ranked++
      if (was === 'far' && c.tier !== 'far') {
        c.lastT = t
        if (!c.route && c.state === 'drive') wantPlan(c)
      }
    }
    classCursor = end
    if (classCursor < cars.length) return
    classCursor = 0
    const nn = acc.near,
      nm = acc.mid
    // the rings follow the counts (a crowded view gets smaller rings)
    if (nn > tier.maxNear) nearR.r = Math.max(15, nearR.r * 0.9)
    else if (nn < tier.maxNear * 0.7) nearR.r = Math.min(tier.near, nearR.r * 1.05)
    if (nm + nn > tier.maxMid) midR.r = Math.max(nearR.r + 10, midR.r * 0.9)
    else if (nm + nn < tier.maxMid * 0.7) midR.r = Math.min(tier.mid, midR.r * 1.05)
    let g = 0
    for (const store of ghosts.values()) for (const v of store.values()) g += v.taxi + v.car
    Object.assign(stats, { cars: cars.length, near: nn, mid: nm, far: cars.length - nn - nm, ghosts: g, parked: acc.parked, ranked: acc.ranked, radii: [Math.round(nearR.r), Math.round(midR.r)] })
    acc.near = acc.mid = acc.parked = acc.ranked = 0
  }

  // ------------------------------------------------------------------ agents' control

  /**
   * Send a car somewhere ({ x, z, name }), park it ('park'), back to its rank ('rank'), hold it at the kerb
   * ('stop'), or back to its own goals ('release').
   */
  function steer(id, cmd) {
    const c = typeof id === 'object' ? id : byId.get(id)
    if (!c) throw new Error('Unknown vehicle ' + JSON.stringify(id) + '.')
    if (cmd === 'release') {
      c.agent = null
      if (c.state === 'held') {
        c.waitUntil = t
        c.state = 'park'
      }
      return describe(c)
    }
    if (c.fare && c.fare.state === 'riding') throw new Error(c.id + ' has a fare on board; it takes them first.')
    if (c.fare) {
      c.fare.state = 'open'
      c.fare.cab = null
      c.fare = null
    }
    if (c.rank && cmd !== 'rank') {
      const q = c.rank.queue
      q.splice(q.indexOf(c), 1)
      c.rank = null
    }
    if (cmd === 'stop') {
      c.agent = { cmd }
      if (c.state === 'drive') {
        const hit = { id: c.link, s: Math.min(links[c.link].len - 2, c.s + Math.max(8, (c.v * c.v) / 3)) }
        c.dest = { ...hit, name: 'held by an agent', kerb: true }
        c.route = [c.link]
        c.ri = 0
        c.next = 'held'
      } else c.state = 'held'
      return describe(c)
    }
    if (cmd === 'rank') {
      c.agent = null
      // already there, or on its way: nothing to change
      if (c.rank && (c.state === 'rank' || c.dest?.rank === c.rank)) return describe(c)
      c.dest = null
      if (c.state !== 'drive') pullOut(c, true)
      else plan(c)
      return describe(c)
    }
    const hit = snap(cmd.x, cmd.z, reach2(c))
    if (!hit) throw new Error('No road near that point (within 150 m of a loaded road).')
    c.agent = { cmd: 'go', name: cmd.name ?? null }
    c.job = 'agent'
    c.dest = { id: hit.id, s: Math.max(6, Math.min(links[hit.id].len - 6, hit.s)), name: cmd.name ?? 'a point', kerb: true }
    if (c.state === 'drive') plan(c)
    else pullOut(c, true)
    return describe(c)
  }
  function describe(c) {
    const L = links[c.link]
    return {
      id: c.id,
      kind: 'vehicle',
      vehicle: c.kind,
      state: c.uturn ? 'turning back' : c.state === 'drive' ? (c.v < 0.3 ? 'stopped' + (c.why ? ' (' + c.why + ')' : '') : 'driving') : c.state,
      job: c.job,
      tier: c.tier,
      road: L?.name ?? L?.cls ?? null,
      speed_mps: Math.round(c.v * 10) / 10,
      goal: c.dest ? c.dest.name ?? null : null,
      fare: c.fare ? { id: c.fare.id, who: c.fare.who, state: c.fare.state, to: c.fare.to?.name ?? null } : null,
      trips: c.trips,
      metres: [Math.round(c.x * 10) / 10, Math.round(c.y * 10) / 10, Math.round(c.z * 10) / 10],
    }
  }

  return {
    graph,
    cars,
    ranks,
    hails,
    stats,
    tier,
    get time() {
      return t
    },
    populate,
    spawn,
    /** One car of `kind` on link id at s metres (tests, agents). */
    add(id, s, kind = 'car', lane = 0) {
      const c = makeCar(kind, id, s, lane)
      c.tier = 'near'
      return c
    },
    step,
    hail,
    steer,
    describe,
    find: (id) => byId.get(String(id)) ?? null,
    /** Cars within r metres of (x, z), nearest first, at most n. */
    near(x, z, r = 200, n = 12) {
      const out = []
      for (const c of cars) {
        const d = Math.hypot(c.x - x, c.z - z)
        if (d < r) out.push([d, c])
      }
      return out.sort((a, b) => a[0] - b[0]).slice(0, n).map((p) => p[1])
    },
    ghosts,
    stops,
    /** A point on the pavement side of link id at s: the kerb, `extra` metres further out. */
    kerbPoint(id, s, extra = 0) {
      return graph.lanePoint(id, s, 0, [0, 0], graph.kerbOffset(id) - laneOffset(id, 0) + extra)
    },
    /** The tunnel levels (see options.levels): every link asks again. */
    setLevels(fn) {
      levels = fn
      for (const L of links) if (L) L.level = undefined
    },
    /** Set the taxi share for cars spawned from now on. */
    setTaxiShare: (k) => (taxiShare = k),
  }
}
