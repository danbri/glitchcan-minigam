// Route planning for autonomous traffic: A* over the links of a lane graph
// (lanes.js), so turn rules (no U-turn except at a dead end or when asked, turn
// restrictions) are part of the search. Cost: seconds at the link's speed, a
// little more through a junction, nothing through a blocked link.
// Docs: docs/traffic-20261215.md, section 3.

/** A binary min-heap of [priority, value]. */
class Heap {
  constructor() {
    this.p = []
    this.v = []
  }
  get size() {
    return this.p.length
  }
  push(pr, val) {
    const p = this.p,
      v = this.v
    let i = p.length
    p.push(pr)
    v.push(val)
    while (i > 0) {
      const j = (i - 1) >> 1
      if (p[j] <= pr) break
      p[i] = p[j]
      v[i] = v[j]
      i = j
    }
    p[i] = pr
    v[i] = val
  }
  pop() {
    const p = this.p,
      v = this.v
    const top = v[0]
    const lp = p.pop(),
      lv = v.pop()
    if (p.length) {
      let i = 0
      const n = p.length
      for (;;) {
        let c = 2 * i + 1
        if (c >= n) break
        if (c + 1 < n && p[c + 1] < p[c]) c++
        if (p[c] >= lp) break
        p[i] = p[c]
        v[i] = v[c]
        i = c
      }
      p[i] = lp
      v[i] = lv
    }
    return top
  }
}

/**
 * The fastest route from link `from` (a car on it) to link `to`: [from, ..., to] (link ids) or null.
 * Options: now (s, for blocked links), uturn (allow turning back onto from's opposite link first), maxExpand
 * (a bound on the work: a route that needs more is not found), avoid (Set of link ids), turnBack (the way on
 * along `from` is blocked: the route must start with the U-turn), again (from === to and the goal is behind the
 * car: round and back to the same link).
 * stats (optional object) gets { expanded }.
 * The whole search at once: traffic.js uses createSearch, which is the same search cut into slices.
 */
export function planRoute(graph, from, to, opts = {}) {
  const s = createSearch(graph, from, to, opts)
  s.run(Infinity)
  if (opts.stats) opts.stats.expanded = s.expanded
  return s.path
}

/**
 * A route search that can stop and go on later (the planner of traffic.js gives it a slice of each frame).
 * Returns { run(deadline, now?), state, path, expanded }: run works until the search ends or performance.now()
 * passes `deadline` (ms; Infinity: to the end) and returns the state, 'more', 'done' (path is the route) or
 * 'fail' (path null). The open set, costs and back links stay in the object between slices. Links removed from
 * the graph between slices are skipped; the caller checks the path against the graph when it is done.
 */
// Scratch arrays for searches, per graph, reused (a Map per search made garbage that the collector paid for in
// pauses of 2 to 9 ms in the middle of a planner slice). A search holds one until it ends or is cancelled.
const pools = new WeakMap()
function takeSpace(graph) {
  let pool = pools.get(graph)
  if (!pool) pools.set(graph, (pool = []))
  const ws = pool.pop() ?? { gen: 0, stamp: new Uint32Array(0), g: new Float64Array(0), prev: new Int32Array(0), heap: new Heap(), pool }
  grow(ws, graph.links.length)
  ws.gen = (ws.gen + 1) >>> 0
  if (ws.gen === 0) {
    ws.stamp.fill(0)
    ws.gen = 1
  }
  ws.heap.p.length = 0
  ws.heap.v.length = 0
  return ws
}
function grow(ws, n) {
  if (ws.stamp.length >= n) return
  const m = Math.max(n + 1024, Math.ceil(ws.stamp.length * 1.5))
  const stamp = new Uint32Array(m),
    g = new Float64Array(m),
    prev = new Int32Array(m)
  stamp.set(ws.stamp)
  g.set(ws.g)
  prev.set(ws.prev)
  Object.assign(ws, { stamp, g, prev })
}

/**
 * A route search that can stop and go on later (the planner of traffic.js gives it a slice of each frame).
 * Returns { run(deadline), cancel(), state, path, expanded }: run works until the search ends or performance.now()
 * passes `deadline` (ms; Infinity: to the end; the clock is read every 8 links taken from the open set, and a
 * slice takes at least 8) and returns the state,
 * 'more', 'done' (path is the route) or 'fail' (path null). The open set, costs and back links stay in scratch
 * arrays between slices; cancel() gives them back when the search is dropped. Links removed from the graph
 * between slices are skipped; the caller checks the path against the graph when it is done.
 */
export function createSearch(graph, from, to, { now = 0, uturn = false, turnBack = false, again = false, maxExpand = 6000, avoid = null, weight = 1.4 } = {}) {
  const links = graph.links
  const T = links[to]
  const out = { state: 'more', path: null, expanded: 0, from, to, run, cancel }
  if (!links[from] || !T) {
    out.state = 'fail'
    return out
  }
  if (from === to && !turnBack && !again) {
    out.state = 'done'
    out.path = [from]
    return out
  }
  let ws = takeSpace(graph)
  const gen = ws.gen
  const loop = from === to
  const tx = T.ax,
    tz = T.az
  // weighted A*: the straight distance at 13 m/s (city speeds), times `weight` (routes at most that factor slower
  // than the fastest, found with far fewer expansions)
  const h = (L) => (weight * Math.hypot(L.bx - tx, L.bz - tz)) / 13
  const has = (id) => id < ws.stamp.length && ws.stamp[id] === gen
  const gOf = (id) => (has(id) ? ws.g[id] : Infinity)
  const set = (id, cost, p) => {
    if (id >= ws.stamp.length) grow(ws, links.length)
    ws.stamp[id] = gen
    ws.g[id] = cost
    ws.prev[id] = p
  }
  set(from, 0, -1)
  ws.heap.push(h(links[from]), from)
  let toReached = false // `to` has a back link (in a loop, `from` is `to` and has none)
  // turning back first (a U-turn where the car is), when asked
  if (uturn || turnBack) {
    const r = links[from].rev
    if (r >= 0 && links[r] && !(links[r].blockedUntil > now) && !avoid?.has(r)) {
      set(r, 6, from)
      if (r === to) toReached = true
      ws.heap.push(6 + h(links[r]), r)
    }
  }
  let first = true
  function release() {
    if (ws) ws.pool.push(ws)
    ws = null
  }
  function cancel() {
    if (out.state === 'more') out.state = 'fail'
    release()
  }
  function finish(ok) {
    out.state = ok ? 'done' : 'fail'
    if (ok) {
      const path = [to]
      let c = to
      do {
        c = ws.prev[c]
        path.push(c)
      } while (c !== from)
      out.path = path.reverse()
    }
    release()
    return out.state
  }
  function run(deadline = Infinity) {
    if (out.state !== 'more') return out.state
    const timed = deadline !== Infinity
    const open = ws.heap
    let k = 0 // pops in this slice: at least 8 (a slice always moves the search on)
    while (open.size) {
      if (timed && ++k > 8 && (k & 7) === 1 && performance.now() >= deadline) return 'more'
      const id = open.pop()
      // round to the link it started on: the start itself is not the goal
      if (id === to && !(loop && first)) return finish(true)
      first = false
      if (++out.expanded > maxExpand) return finish(false)
      if (turnBack && id === from) continue
      const L = links[id]
      if (!L) continue // unloaded between slices
      const base = ws.g[id]
      // the next links: graph.next()'s rule (no restricted turn), and turning back at a junction at a price
      // (one-way carriageways are often left no other way)
      const outs = L.b.out
      let revSeen = false
      for (let k = 0; k <= outs.length; k++) {
        let n
        if (k < outs.length) {
          n = outs[k]
          if (n === L.rev) revSeen = true
          else if (L.noTurn?.has(n)) continue
        } else {
          if (revSeen || L.rev < 0) break
          n = L.rev
        }
        const N = links[n]
        if (!N || ((N.blockedUntil > now || N.noThrough) && n !== to) || avoid?.has(n)) continue
        // the time on the next link, a junction's wait, a dead end's U-turn
        const cost = base + N.len / N.speed + (L.b.junction ? 2 : 0) + (n === L.rev ? (outs.length > 1 ? 30 : 8) : 0)
        const loopTo = loop && n === to && !toReached
        if (cost < gOf(n) || loopTo) {
          set(n, cost, id)
          if (n === to) toReached = true
          open.push(cost + h(N), n)
        }
      }
    }
    return finish(toReached)
  }
  return out
}

/**
 * Seconds from the start of each link to the point s metres along link `to`, for the links within `maxSeconds`
 * (a search backwards from the goal: the nearest taxi by driving time, not by straight distance). Returns a Map
 * link id -> seconds. Turning back costs as in the route search; blocked links are not used.
 */
export function timesTo(graph, to, s = 0, { now = 0, maxSeconds = 150, maxExpand = 6000 } = {}) {
  const links = graph.links
  const T = links[to]
  const out = new Map()
  if (!T) return out
  const open = new Heap()
  out.set(to, Math.min(s, T.len) / T.speed)
  open.push(out.get(to), to)
  let n = 0
  while (open.size && n++ < maxExpand) {
    const id = open.pop()
    const X = links[id]
    const base = out.get(id)
    if (!X || base > maxSeconds) break
    for (const p of X.a.in) {
      const P = links[p]
      if (!P || P.blockedUntil > now || P.noThrough) continue
      // P then X: P's time, a junction's wait, a U-turn's price
      const cost = base + P.len / P.speed + (P.b.junction ? 2 : 0) + (p === X.rev ? (P.b.out.length > 1 ? 30 : 8) : 0)
      if (cost < (out.get(p) ?? Infinity)) {
        out.set(p, cost)
        open.push(cost, p)
      }
    }
  }
  return out
}
