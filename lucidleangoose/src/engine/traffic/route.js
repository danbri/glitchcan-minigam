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
 */
export function planRoute(graph, from, to, { now = 0, uturn = false, turnBack = false, again = false, maxExpand = 6000, avoid = null, stats = null, weight = 1.4 } = {}) {
  const links = graph.links
  const T = links[to]
  if (!links[from] || !T) return null
  if (from === to && !turnBack && !again) return [from]
  const loop = from === to
  // weighted A*: the straight distance at 13 m/s (city speeds), times `weight` (routes at most that factor slower
  // than the fastest, found with far fewer expansions)
  const h = (id) => {
    const L = links[id]
    return (weight * Math.hypot(L.bx - T.ax, L.bz - T.az)) / 13
  }
  const g = new Map()
  const prev = new Map()
  const open = new Heap()
  g.set(from, 0)
  open.push(h(from), from)
  // turning back first (a U-turn where the car is), when asked
  if (uturn || turnBack) {
    const r = links[from].rev
    if (r >= 0 && links[r] && !(links[r].blockedUntil > now) && !avoid?.has(r)) {
      g.set(r, 6)
      prev.set(r, from)
      open.push(6 + h(r), r)
    }
  }
  let expanded = 0
  let first = true
  while (open.size) {
    const id = open.pop()
    // round to the link it started on: the start itself is not the goal
    if (id === to && !(loop && first)) break
    first = false
    if (++expanded > maxExpand) {
      if (stats) stats.expanded = expanded
      return null
    }
    if (turnBack && id === from) continue
    const base = g.get(id)
    const L = links[id]
    const nexts = graph.next(id)
    // turning back at a junction: allowed, at a price (one-way carriageways are often left no other way)
    if (L.rev >= 0 && links[L.rev] && !nexts.includes(L.rev)) nexts.push(L.rev)
    for (const n of nexts) {
      const N = links[n]
      if (!N || ((N.blockedUntil > now || N.noThrough) && n !== to) || avoid?.has(n)) continue
      // the time on the next link, a junction's wait, a dead end's U-turn
      const cost = base + N.len / N.speed + (L.b.junction ? 2 : 0) + (n === L.rev ? (L.b.out.length > 1 ? 30 : 8) : 0)
      if (cost < (g.get(n) ?? Infinity) || (loop && n === to && !prev.has(to))) {
        g.set(n, cost)
        prev.set(n, id)
        open.push(cost + h(n), n)
      }
    }
  }
  if (stats) stats.expanded = expanded
  if (!prev.has(to)) return null
  const path = [to]
  let c = to
  do {
    c = prev.get(c)
    path.push(c)
  } while (c !== from)
  return path.reverse()
}
