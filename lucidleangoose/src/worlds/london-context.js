import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  ShapeUtils,
  Vector2,
} from 'three'
import { boundDistrictRanges, districtRanges, minorBlock } from './district-ranges.js'

// A single fogged mesh for the outer district. As in london.js the batch is
// built in metres, with north along -Z. The city applies the scale once.
export function londonContext({ buildings }, minorDistance = null) {
  const corners = buildings.reduce((n, [, , ring]) => n + ring.length / 2, 0)
  // Each corner contributes one roof vertex and an independently shaded wall.
  const positions = new Float32Array(corners * 5 * 3)
  const colors = new Uint8Array(positions.length)
  const batches = minorDistance && districtRanges()
  const all = []
  const masonry = [0x78685f, 0x776b64, 0x78635c, 0x6b6869, 0x646876, 0x6b727b, 0x727174].map(
    (hex) => new Color(hex),
  )
  const slate = new Color(0x59616d),
    zinc = new Color(0x979797)
  const roof = new Color()
  let cursor = 0
  function vertex(p, y, tint, shade) {
    positions[cursor] = p.x
    positions[cursor + 1] = y
    positions[cursor + 2] = p.y
    colors[cursor] = 255 * tint.r * shade
    colors[cursor + 1] = 255 * tint.g * shade
    colors[cursor + 2] = 255 * tint.b * shade
    cursor += 3
  }
  for (const [height, floor, ring] of buildings) {
    const points = []
    for (let i = 0; i < ring.length; i += 2) points.push(new Vector2(ring[i] / 10, ring[i + 1] / 10))
    if (!ShapeUtils.isClockWise(points)) points.reverse()
    const indices = batches
      ? batches.indicesAt(points[0].x, points[0].y, minorBlock(height, ring))
      : all
    const seed = (Math.imul(ring[0], 73856093) ^ Math.imul(ring[1], 19349663)) >>> 0
    const wall = masonry[height > 33 ? 4 + (seed % 3) : seed % masonry.length]
    roof
      .copy(slate)
      .lerp(zinc, ((seed >>> 9) & 255) / 340)
      .lerp(wall, 0.28)
    const base = 3.8 + floor - (floor ? 0.1 : 0.4),
      top = 3.8 + height
    const offset = cursor / 3
    for (const p of points) vertex(p, top, roof, 1)
    for (const [a, b, c] of ShapeUtils.triangulateShape(points, []))
      indices.push(offset + a, offset + c, offset + b)

    // Bake a street-level falloff and the same NE-facing key used by the
    // towers. Separate wall vertices keep each corner crisp in distant views.
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      const dx = b.x - a.x,
        dz = b.y - a.y
      const exposure = Math.max(0, (-0.77 * dz - 0.67 * dx) / Math.hypot(dx, dz))
      const shade = 0.63 + 0.57 * exposure
      const start = cursor / 3
      vertex(a, base, wall, 0.58 * shade)
      vertex(b, base, wall, 0.58 * shade)
      vertex(b, top, wall, shade)
      vertex(a, top, wall, shade)
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 3, true))
  if (batches) {
    batches.finish(geometry, 5)
    boundDistrictRanges(geometry)
    geometry.userData.minorDistance = minorDistance
  } else geometry.setIndex(all)
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }))
  mesh.name = 'Outer Docklands'
  return mesh
}
