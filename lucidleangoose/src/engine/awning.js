// Stretched canvas. Unit extents along x and z, y in multiples of the cloth's relief.
// The local +z edge faces the customer. Each panel can also be an instance with its own dye.
import { BufferGeometry, Float32BufferAttribute } from 'three'

export function awningCanvas(panels = 1, divisions = 2) {
  const pos = [], tint = [], index = []
  const n = panels * divisions
  // Use separate rows for the top and hanging face so the light breaks at the fold.
  function strip(rows) {
    const start = pos.length / 3
    for (let i = 0; i <= n; i++) {
      const t = (i % divisions) / divisions
      const sag = 4 * t * (1 - t)
      for (const [z, y, drop, light] of rows) {
        pos.push(i / n - 0.5, y - drop * sag, z)
        const value = light * (t === 0 ? 0.72 : 1)
        tint.push(value, value, value)
      }
      if (i > 0) for (let j = 0; j < rows.length - 1; j++) {
        const a = start + (i - 1) * rows.length + j, b = a + rows.length
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }
  const fold = [0.5, 0, 0.28, 1]
  strip([[-0.5, 0, 0.15, 1], fold])
  strip([fold, [0.5, -0.85, 0.9, 0.96], [0.499, -1.1, 0.9, 0.36]])
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(tint, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
