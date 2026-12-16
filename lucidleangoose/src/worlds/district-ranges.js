import { Box3, Sphere, Vector3 } from 'three'

/** Signed area of a decimetre ring (dm²). */
export function ringArea(ring) {
  let a = 0
  for (let i = 0, n = ring.length; i < n; i += 2) {
    const j = (i + 2) % n
    a += ring[i] * ring[j + 1] - ring[j] * ring[i + 1]
  }
  return a / 2
}

export function minorBlock(height, ring) {
  return height < 30 && Math.abs(ringArea(ring)) / 100 < 2000
}

// Keep the large buildings first, then the smaller ones. Within each group
// run along alternate rows in opposite directions to join neighbouring cells.
export function districtRanges(chunk = 500) {
  const buckets = new Map()
  function indicesAt(x, z, minor) {
    const col = Math.floor(x / chunk), row = Math.floor(z / chunk)
    const key = col + ':' + row + (minor ? ':minor' : '')
    if (!buckets.has(key)) buckets.set(key, { col, row, minor, indices: [] })
    return buckets.get(key).indices
  }
  function finish(geometry, maxRuns) {
    const order = [...buckets.values()].sort(
      (a, b) => a.minor - b.minor || a.row - b.row || (a.row & 1 ? b.col - a.col : a.col - b.col),
    )
    const indices = [], ranges = []
    for (const b of order) {
      ranges.push({ start: indices.length, count: b.indices.length, sphere: new Sphere(), minor: b.minor })
      for (const i of b.indices) indices.push(i)
    }
    buckets.clear()
    geometry.setIndex(indices)
    geometry.userData.ranges = ranges
    geometry.userData.maxRuns = maxRuns
    return ranges.length
  }
  return { indicesAt, finish }
}

export function boundDistrictRanges(geometry) {
  const { position } = geometry.attributes
  const box = new Box3(), p = new Vector3()
  for (const r of geometry.userData.ranges) {
    box.makeEmpty()
    for (let i = r.start; i < r.start + r.count; i++)
      box.expandByPoint(p.fromBufferAttribute(position, geometry.index.getX(i)))
    box.getBoundingSphere(r.sphere)
  }
}
