// The lane graph of autonomous traffic: directed links between road nodes, built
// from road lines a world gives in chunks (Moglob's streamed OpenStreetMap road
// tiles, Drift City's street grid on Titan) and taken out again when a chunk
// unloads. Every world drives on the same graph; no three.js, no DOM.
// A road line: { cls, points: [[x, z], ...] (metres, x east, z south), name?, oneway? (1: along the
// points, -1: against, 0 or absent: both ways), lanes? (lanes each way; total when oneway), id? }.
// Docs: docs/traffic-20261215.md, section 2. Lessons: skills/traffic/SKILL.md.

/** Speeds (m/s) by road class: 30 mph main roads, 20 mph estate and side roads, 15 mph service roads. */
export const ROAD_SPEED = Object.freeze({ motorway: 26, trunk: 17, primary: 13, secondary: 12, tertiary: 11, unclassified: 9, residential: 8.9, living_street: 4.5, service: 6.7, street: 9 })
/** Priority at a junction by class (higher goes first; a lower class gives way). */
export const ROAD_RANK = Object.freeze({ motorway: 7, trunk: 6, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, street: 2, residential: 1, living_street: 0, service: 0 })
/** Lanes each way when the data does not say. */
export const DEFAULT_LANES = Object.freeze({ motorway: 2, trunk: 2 })
export const LANE_WIDTH = 3.4

const keyOf = (x, z) => Math.round(x * 20) + ',' + Math.round(z * 20)

/**
 * An empty lane graph. side: 'left' (Britain) or 'right' (Titan's Org drives on the right). speeds: m/s by class
 * (a class not listed is not drivable). laneWidth (m), median (m from the centre line to the inner lane's edge on
 * a two-way road: room for the columns in Drift's junctions), kerb (m from the outer lane's edge to a stopped car's
 * centre line minus half a lane: where cars stop to park). Returns the graph; addChunk/removeChunk change it; listeners hear
 * { removed: [link ids], added: [link ids] }.
 */
export function createLaneGraph({ side = 'left', speeds = ROAD_SPEED, rank = ROAD_RANK, cell = 64, laneWidth = LANE_WIDTH, median = 0, kerb = 1.0 } = {}) {
  const nodes = new Map() // key -> node
  const links = [] // id -> link or null (removed); ids are not reused
  const chunks = new Map() // key -> { links: [ids], segs: Set<seg key>, ghosts: Map<road, count> }
  const segOwners = new Map() // segment key -> refcount (a line in two tiles is one road)
  const grid = new Map() // cell -> [link ids] (for nearest-link queries)
  const listeners = []
  const sideSign = side === 'left' ? 1 : -1
  let nodeIds = 0,
    liveLinks = 0,
    laneMetres = 0

  function nodeAt(x, z) {
    const k = keyOf(x, z)
    let n = nodes.get(k)
    if (!n) {
      n = { id: nodeIds++, key: k, x, z, out: [], in: [], ways: 0, junction: false, holders: [], waiting: [], signal: null }
      nodes.set(k, n)
    }
    return n
  }
  function gridCells(L, fn) {
    const x0 = Math.min(L.ax, L.bx),
      x1 = Math.max(L.ax, L.bx),
      z0 = Math.min(L.az, L.bz),
      z1 = Math.max(L.az, L.bz)
    for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++)
      for (let j = Math.floor(z0 / cell); j <= Math.floor(z1 / cell); j++) fn(i * 73856093 + j)
  }
  function refresh(n) {
    const peers = new Set()
    for (const id of n.out) peers.add(links[id].b)
    for (const id of n.in) peers.add(links[id].a)
    n.ways = peers.size
    n.junction = peers.size >= 3
  }
  function addLink(a, b, road, chunk, lanes) {
    const len = Math.hypot(b.x - a.x, b.z - a.z)
    if (len < 0.3) return -1
    const id = links.length
    const cls = road.cls
    const L = {
      id,
      a,
      b,
      ax: a.x,
      az: a.z,
      bx: b.x,
      bz: b.z,
      len,
      dx: (b.x - a.x) / len,
      dz: (b.z - a.z) / len,
      cls,
      name: road.name ?? null,
      road: road.id ?? road.name ?? cls,
      speed: speeds[cls],
      rank: rank[cls] ?? 1,
      lanes,
      oneway: !!road.oneway,
      chunk,
      rev: -1,
      // cars on the link by lane, the leader (largest s) first (traffic.js keeps the order)
      cars: Array.from({ length: lanes }, () => []),
      blockedUntil: -Infinity,
      // turns not allowed from this link (link ids); restrictions from data when a source has them
      noTurn: null,
    }
    links[id] = L
    a.out.push(id)
    b.in.push(id)
    // the opposite link of a two-way road
    for (const o of b.out) if (links[o].b === a) (links[o].rev = id), (L.rev = o)
    gridCells(L, (k) => {
      let list = grid.get(k)
      if (!list) grid.set(k, (list = []))
      list.push(id)
    })
    liveLinks++
    laneMetres += len * lanes
    return id
  }
  function dropLink(id) {
    const L = links[id]
    if (!L) return
    L.a.out.splice(L.a.out.indexOf(id), 1)
    L.b.in.splice(L.b.in.indexOf(id), 1)
    if (L.rev >= 0 && links[L.rev]) links[L.rev].rev = -1
    gridCells(L, (k) => {
      const list = grid.get(k)
      if (!list) return
      const i = list.indexOf(id)
      if (i >= 0) list.splice(i, 1)
      if (!list.length) grid.delete(k)
    })
    links[id] = null
    liveLinks--
    laneMetres -= L.len * L.lanes
    L.removed = true
  }

  /**
   * Add a chunk of road lines (see the file head). A segment already added by another chunk is skipped (a line
   * that two tiles both carry is one road). Returns the ids of the new links.
   */
  function addChunk(key, roads) {
    if (chunks.has(key)) return []
    roads = dualCarriageways(roads)
    const chunk = { key, links: [], segs: [], ghosts: new Map(), laneMetres: 0 }
    chunks.set(key, chunk)
    const touched = new Set()
    for (const road of roads) {
      if (!speeds[road.cls]) continue
      const each = Math.max(1, Math.round(road.lanes ? (road.oneway ? road.lanes : road.lanes / 2) : DEFAULT_LANES[road.cls] ?? 1))
      const pts = road.points
      for (let i = 1; i < pts.length; i++) {
        const a = nodeAt(pts[i - 1][0], pts[i - 1][1]),
          b = nodeAt(pts[i][0], pts[i][1])
        if (a === b) continue
        const sk = a.key < b.key ? a.key + '|' + b.key : b.key + '|' + a.key
        const owners = segOwners.get(sk) ?? 0
        segOwners.set(sk, owners + 1)
        chunk.segs.push(sk)
        if (owners) continue
        const one = road.oneway === 1 || road.oneway === true ? 1 : road.oneway === -1 ? -1 : 0
        if (one >= 0) {
          const id = addLink(a, b, road, key, each)
          if (id >= 0) chunk.links.push(id)
        }
        if (one <= 0) {
          const id = addLink(b, a, road, key, each)
          if (id >= 0) chunk.links.push(id)
        }
        touched.add(a).add(b)
      }
    }
    for (const n of touched) refresh(n)
    for (const id of chunk.links) chunk.laneMetres += links[id].len * links[id].lanes
    for (const l of listeners) l({ added: chunk.links, removed: [], chunk: key })
    return chunk.links
  }
  /** Remove a chunk; listeners hear the removed link ids before they go (so cars on them can leave). */
  function removeChunk(key) {
    const chunk = chunks.get(key)
    if (!chunk) return []
    const removed = chunk.links.filter((id) => links[id])
    for (const l of listeners) l({ added: [], removed, chunk: key })
    const touched = new Set()
    for (const id of removed) {
      const L = links[id]
      touched.add(L.a).add(L.b)
      dropLink(id)
    }
    for (const sk of chunk.segs) {
      const n = (segOwners.get(sk) ?? 1) - 1
      if (n > 0) segOwners.set(sk, n)
      else segOwners.delete(sk)
    }
    for (const n of touched) {
      if (!n.out.length && !n.in.length) nodes.delete(n.key)
      else refresh(n)
    }
    chunks.delete(key)
    return removed
  }

  /** A point of lane `lane` (0: the kerb lane) at s metres along link id; shift: metres further to the kerb. */
  function lanePoint(id, s, lane = 0, out = [0, 0], shift = 0) {
    const L = links[id]
    // left of travel (x east, z south, y up) is (dz, -dx); Britain keeps left
    const lx = L.dz * sideSign,
      lz = -L.dx * sideSign
    const off = laneOffset(id, lane) + shift
    out[0] = L.ax + L.dx * s + lx * off
    out[1] = L.az + L.dz * s + lz * off
    return out
  }
  /** The kerb of a link: metres from the centre line to the parking side (outside the outer lane). */
  const kerbOffset = (id) => {
    const L = links[id]
    return (L.oneway ? L.lanes / 2 : L.lanes) * laneWidth + (L.oneway ? 0 : median) + kerb
  }
  /** Metres from the centre line to the middle of lane `lane` (0: the kerb lane) of link id. */
  function laneOffset(id, lane) {
    const L = links[id]
    const w = (L.oneway ? lane + 0.5 - L.lanes / 2 : lane + 0.5) * laneWidth
    return L.oneway ? w : L.lanes * laneWidth - w + median
  }
  /** Metres from the centre line to the outer edge of the road's lanes (one side). */
  const halfWidth = (id) => {
    const L = links[id]
    return (L.oneway ? L.lanes / 2 : L.lanes) * laneWidth + (L.oneway ? 0 : median)
  }
  /** The nearest link to (x, z) within maxD metres: { id, s, d } or null. filter(link) to choose. */
  function nearest(x, z, maxD = 80, filter = null) {
    let best = null
    const r = Math.ceil(maxD / cell)
    const ci = Math.floor(x / cell),
      cj = Math.floor(z / cell)
    const seen = new Set()
    for (let i = ci - r; i <= ci + r; i++)
      for (let j = cj - r; j <= cj + r; j++) {
        const list = grid.get(i * 73856093 + j)
        if (!list) continue
        for (const id of list) {
          if (seen.has(id)) continue
          seen.add(id)
          const L = links[id]
          if (!L || (filter && !filter(L))) continue
          const s = Math.max(0, Math.min(L.len, (x - L.ax) * L.dx + (z - L.az) * L.dz))
          const px = L.ax + L.dx * s,
            pz = L.az + L.dz * s
          // the link whose driving side faces the point wins a tie between a road's two directions
          const side = ((x - px) * L.dz - (z - pz) * L.dx) * sideSign
          const d = Math.hypot(x - px, z - pz) + (side < 0 ? 0.01 : 0)
          if (d <= maxD && (!best || d < best.d)) best = { id, s, d }
        }
      }
    return best
  }
  /** Links a car may take after `from` at its end node (no U-turn unless a dead end; no restricted turn). */
  function next(from) {
    const L = links[from]
    const out = L.b.out
    const ok = []
    for (const id of out) if (id !== L.rev && !L.noTurn?.has(id)) ok.push(id)
    if (!ok.length && L.rev >= 0 && links[L.rev]) ok.push(L.rev)
    return ok
  }

  return {
    side,
    sideSign,
    nodes,
    links,
    chunks,
    addChunk,
    removeChunk,
    lanePoint,
    kerbOffset,
    laneOffset,
    halfWidth,
    laneWidth,
    nearest,
    next,
    link: (id) => links[id] ?? null,
    on: (fn) => listeners.push(fn),
    stats: () => ({ chunks: chunks.size, nodes: nodes.size, links: liveLinks, junctions: [...nodes.values()].filter((n) => n.junction).length, lane_km: Math.round(laneMetres / 100) / 10 }),
    get laneMetres() {
      return laneMetres
    },
  }
}

/** Cut road lines into chunks of a square grid of `size` metres by segment midpoint: Map<chunk key, roads>. */
export function chunkRoads(roads, size = 250) {
  const out = new Map()
  for (const road of roads) {
    const pts = road.points
    let cur = null,
      curKey = null
    for (let i = 1; i < pts.length; i++) {
      const mx = (pts[i - 1][0] + pts[i][0]) / 2,
        mz = (pts[i - 1][1] + pts[i][1]) / 2
      const k = Math.floor(mx / size) + ':' + Math.floor(mz / size)
      if (k !== curKey) {
        cur = { ...road, points: [pts[i - 1]] }
        curKey = k
        let list = out.get(k)
        if (!list) out.set(k, (list = []))
        list.push(cur)
      }
      cur.points.push(pts[i])
    }
  }
  return out
}

/** The chunk keys of a square grid of `size` metres within `radius` of (x, z). */
export function chunksNear(x, z, radius, size = 250) {
  const out = []
  const r = Math.ceil(radius / size)
  const ci = Math.floor(x / size),
    cj = Math.floor(z / size)
  for (let i = ci - r; i <= ci + r; i++)
    for (let j = cj - r; j <= cj + r; j++) {
      // the nearest point of the cell
      const nx = Math.max(i * size, Math.min(x, (i + 1) * size)),
        nz = Math.max(j * size, Math.min(z, (j + 1) * size))
      if (Math.hypot(nx - x, nz - z) <= radius) out.push(i + ':' + j)
    }
  return out
}

const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary'])
/**
 * Dual carriageways in data with no oneway tags (Moglob's road tiles carry class, name and points only): two lines
 * of a main road with the same name, running opposite ways 4 to 35 m apart, are its two carriageways, each one way
 * along its points (OpenStreetMap draws a carriageway in its direction of travel). Without this each carriageway
 * got lanes both ways and the cars of the two overlapped. Returns the roads (copies where changed).
 */
export function dualCarriageways(roads) {
  const cand = []
  for (let i = 0; i < roads.length; i++) {
    const r = roads[i]
    if (r.oneway != null || !r.name || !MAJOR.has(r.cls) || r.points.length < 2) continue
    const a = r.points[0],
      b = r.points[r.points.length - 1]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 20) continue
    cand.push({ i, name: r.name, dx: (b[0] - a[0]) / len, dz: (b[1] - a[1]) / len, pts: r.points })
  }
  if (cand.length < 2) return roads
  const near = (p, pts) => {
    let best = Infinity
    for (const q of pts) best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1]))
    return best
  }
  const one = new Set()
  for (let x = 0; x < cand.length; x++)
    for (let y = x + 1; y < cand.length; y++) {
      const A = cand[x],
        B = cand[y]
      if (A.name !== B.name || A.dx * B.dx + A.dz * B.dz > -0.6) continue
      const mid = A.pts[A.pts.length >> 1]
      const d = near(mid, B.pts)
      if (d >= 4 && d <= 35) one.add(A.i).add(B.i)
    }
  if (!one.size) return roads
  return roads.map((r, i) => (one.has(i) ? { ...r, oneway: 1 } : r))
}
