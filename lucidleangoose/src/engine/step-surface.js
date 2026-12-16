// Fixed horizontal rectangles in local metres. Query the height of the
// bottom of a round foot at first contact, including edges and corners.
// The caller supplies the continuous ground under the raised surfaces.
const { abs, cos, floor, max, sin, sqrt } = Math

export function stepSurface(cellSize = 8) {
  if (!(cellSize > 0 && Number.isFinite(cellSize))) throw RangeError('Invalid cell size')
  const cols = new Map()
  function add(x, y, z, width, depth, yaw = 0) {
    const u = cos(yaw), v = -sin(yaw)
    const a = width * 0.5, b = depth * 0.5
    const w = abs(u) * a + abs(v) * b, d = abs(v) * a + abs(u) * b
    const panel = { x, y, z, u, v, a, b }
    const endX = floor((x + w) / cellSize), endZ = floor((z + d) / cellSize)
    for (let i = floor((x - w) / cellSize); i <= endX; i++) {
      if (!cols.has(i)) cols.set(i, new Map())
      const col = cols.get(i)
      for (let j = floor((z - d) / cellSize); j <= endZ; j++) {
        if (!col.has(j)) col.set(j, [])
        col.get(j).push(panel)
      }
    }
  }
  function heightAt(x, z, radius = 0, ground = 0) {
    if (!Number.isFinite(x + z + radius) || radius < 0) return ground
    let y = ground
    const endX = floor((x + radius) / cellSize), endZ = floor((z + radius) / cellSize)
    for (let i = floor((x - radius) / cellSize); i <= endX; i++) {
      const col = cols.get(i)
      if (!col) continue
      for (let j = floor((z - radius) / cellSize); j <= endZ; j++) {
        const list = col.get(j)
        if (!list) continue
        for (let k = 0; k < list.length; k++) {
          const p = list[k]
          if (p.y <= y) continue
          const dx = x - p.x, dz = z - p.z
          const a = max(0, abs(dx * p.u + dz * p.v) - p.a)
          const b = max(0, abs(dz * p.u - dx * p.v) - p.b)
          const d2 = a * a + b * b
          if (d2 === 0) y = p.y
          else if (d2 <= radius * radius) y = max(y, p.y - radius + sqrt(radius * radius - d2))
        }
      }
    }
    return y
  }
  return { add, heightAt }
}
