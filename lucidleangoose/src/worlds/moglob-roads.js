// Moglob road files (format cell-roads-1, one per level-11 cell of the geodetic
// quadtree; OpenStreetMap via Overture, ODbL 1.0) decoded into local metres,
// and a closed walking loop found on that network for an actor.
// Format reader as londat docklands/globe/places.js; see docs/convergence-plan-20261214.md.
import { cellOf } from '../engine/geo-frame.js'

/** Road file keys (z-x-y) of level 11 within `radius` metres of lon, lat. */
export function roadKeys(lon, lat, radius = 600) {
  const dLat = radius / 110574,
    dLon = radius / (111320 * Math.cos(lat * (Math.PI / 180)))
  const keys = new Set()
  for (const [x, y] of [
    [lon - dLon, lat - dLat],
    [lon + dLon, lat - dLat],
    [lon - dLon, lat + dLat],
    [lon + dLon, lat + dLat],
  ]) {
    const [z0, x0, y0] = cellOf(11, x, y)
    keys.add(z0 + '-' + x0 + '-' + y0)
  }
  // The four corners span at most 2 x 2 cells while radius < cell size (~6 km).
  return [...keys]
}

/** Decode one file: [{ cls, name, points: [[lon, lat], ...] }] */
export function decodeRoads(json) {
  if (json?.format !== 'cell-roads-1') throw Error('Expected cell-roads-1, got ' + json?.format)
  const q = json.q
  return json.lines.map((L) => {
    const points = []
    let x = 0,
      y = 0
    for (let i = 2; i < L.length; i += 2) {
      x += L[i]
      y += L[i + 1]
      points.push([x / q, y / q])
    }
    return { cls: json.classes[L[0]], name: L[1] >= 0 ? json.names[L[1]] : null, points }
  })
}

/**
 * Build a planar graph in local metres. Nodes are merged when their source
 * coordinates are equal (1e-5 degree grid), as Overture connectors are.
 * toLocal(lon, lat) -> [x, y, z] (x east, z south).
 */
export function roadGraph(roads, toLocal, { near, radius = Infinity, classes } = {}) {
  const nodes = new Map()
  const node = (lon, lat) => {
    const key = Math.round(lon * 1e5) + ',' + Math.round(lat * 1e5)
    let n = nodes.get(key)
    if (!n) {
      const [x, , z] = toLocal(lon, lat)
      n = { key, x, z, out: [] }
      nodes.set(key, n)
    }
    return n
  }
  for (const road of roads) {
    if (classes && !classes.includes(road.cls)) continue
    let prev = null
    for (const [lon, lat] of road.points) {
      const n = node(lon, lat)
      if (prev && prev !== n && !prev.out.some((e) => e.to === n)) {
        prev.out.push({ to: n, road })
        n.out.push({ to: prev, road })
      }
      prev = n
    }
  }
  if (near && Number.isFinite(radius))
    for (const [key, n] of nodes)
      if (Math.hypot(n.x - near[0], n.z - near[1]) > radius) {
        for (const e of n.out) e.to.out = e.to.out.filter((f) => f.to !== n)
        nodes.delete(key)
      }
  return nodes
}

const angle = (from, to) => Math.atan2(-(to.z - from.z), to.x - from.x) // east = 0, north = +

/**
 * Walk a face of the planar graph: at each node take the sharpest turn in one
 * sense. A city block is the face to the side of the starting edge. Returns
 * local [x, z] points of a closed loop, or null.
 */
export function faceLoop(start, next, { maxSteps = 400, turn = 'right' } = {}) {
  const loop = [start]
  let a = start,
    b = next
  for (let step = 0; step < maxSteps; step++) {
    if (b === start && loop.length > 2) return loop.map((n) => [n.x, n.z])
    loop.push(b)
    const back = angle(b, a)
    let best = null,
      bestTurn = Infinity
    for (const e of b.out) {
      if (e.to === a && b.out.length > 1) continue
      // Counter-clockwise angle from the reverse edge: the smallest is the
      // sharpest right turn (the face to the right of travel).
      let t = angle(b, e.to) - back
      t = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
      if (turn === 'left') t = 2 * Math.PI - t
      if (t < bestTurn) {
        bestTurn = t
        best = e.to
      }
    }
    if (!best) return null
    a = b
    b = best
  }
  return null
}

function loopLength(points) {
  let s = 0
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      q = points[(i + 1) % points.length]
    s += Math.hypot(q[0] - p[0], q[1] - p[1])
  }
  return s
}

/** Signed area (x east, z south): positive is clockwise seen from above. */
function area(points) {
  let s = 0
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      q = points[(i + 1) % points.length]
    s += p[0] * q[1] - q[0] * p[1]
  }
  return s / 2
}

/**
 * Find a closed walking loop near `centre` ([x, z] metres): try the edges at
 * the nearest nodes, keep simple block faces between minLength and
 * maxLength metres, and return the one whose start is nearest. With `cost`
 * (points -> number, lower is better; Infinity rejects), the first `choices`
 * loops are scored and the cheapest is returned: a giant that does not fit a
 * narrow street takes another block (engine/contact.js planRoute).
 */
export function walkingLoop(nodes, centre, { minLength = 250, maxLength = 1600, tries = 40, cost = null, choices = 8 } = {}) {
  const sorted = [...nodes.values()]
    .filter((n) => n.out.length)
    .sort(
      (p, q) =>
        Math.hypot(p.x - centre[0], p.z - centre[1]) - Math.hypot(q.x - centre[0], q.z - centre[1]),
    )
  let best = null,
    seen = 0
  const faces = new Set()
  for (const n of sorted.slice(0, tries))
    for (const e of n.out)
      for (const turn of ['right', 'left']) {
        const loop = faceLoop(n, e.to, { turn })
        if (!loop) continue
        const keys = new Set(loop.map((p) => p.join(',')))
        if (keys.size !== loop.length) continue // passes a node twice: not a simple block
        const length = loopLength(loop)
        if (length < minLength || length > maxLength) continue
        // The outer face of a small network also closes; a block is the one
        // traversed with the face on the turning side.
        if ((turn === 'right') !== area(loop) > 0) continue
        if (!cost) return { points: loop, length }
        // the same block found from another of its corners
        const face = [...keys].sort().join(';')
        if (faces.has(face)) continue
        faces.add(face)
        const c = cost(loop)
        if (c < (best?.cost ?? Infinity)) best = { points: loop, length, cost: c }
        if (++seen >= choices) return best
      }
  return best
}
