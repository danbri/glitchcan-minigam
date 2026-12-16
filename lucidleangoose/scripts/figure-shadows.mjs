// Orthographic shadows on a vertical screen in parallel light. The same
// metres per pixel and floor apply to all eight independently compiled fields.
import { writeFileSync } from 'node:fs'
import { Ray, Vector3 } from 'three'
import { cast } from './fields/cast.mjs'
import { greeting } from './fields/greeting.mjs'
import { compileField } from '../src/engine/field-program.js'
import { intersectField } from '../src/engine/field-sample.js'
import { rgbPNG } from './figure-png.mjs'

const [layer = 'surface', direction = 'front', file, pixels = '600'] = process.argv.slice(2)
const angle = ({ front: 0, turn: 41, side: 90 }[direction] * Math.PI) / 180
const h = Number(pixels),
  w = Math.round(h * 0.64),
  px = h / 2.08
const width = 4 * w,
  height = 2 * h
const bytes = Buffer.alloc((width * 3 + 1) * height)
const normal = new Vector3(Math.sin(angle), 0, Math.cos(angle))
const across = new Vector3(normal.z, 0, -normal.x)
const ray = new Ray(new Vector3(), normal)
const options = { epsilon: 0.095 / px, far: 4 }
for (const [i, profile] of cast.entries()) {
  const field = compileField(greeting(layer, [profile]))
  // The skull study marks cavities with dark ink. The ink is not bone.
  if (layer === 'skeleton') field.visibleGroups = field.groups.filter((g) => !g.shapes[0].layerId.endsWith('_Features'))
  const x0 = (i % 4) * w,
    y0 = Math.floor(i / 4) * h
  let count = 0,
    edge = 0
  function shadow(x, y) {
    ray.origin
      .copy(normal)
      .multiplyScalar(-2)
      .addScaledVector(across, (x - w / 2) / px)
    ray.origin.y = (h - y) / px
    return intersectField(field, ray, options) ? 1 : 0
  }
  const mask = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const bit = shadow(x + 0.5, y + 0.5)
      mask[y * w + x] = bit
      count += bit
      if (bit && (x === 0 || x === w - 1 || y === 0)) edge++
    }
  if (!count || edge) throw Error(profile.name + ' empty or clipped on ' + direction + ' (' + edge + ')')
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x,
        bit = mask[k]
      let alpha = bit
      if (bit !== mask[k - 1] || bit !== mask[k + 1] || bit !== mask[k - w] || bit !== mask[k + w]) {
        alpha =
          (shadow(x + 0.25, y + 0.25) +
            shadow(x + 0.75, y + 0.25) +
            shadow(x + 0.25, y + 0.75) +
            shadow(x + 0.75, y + 0.75)) /
          4
      }
      const j = (y + y0) * (width * 3 + 1) + 1 + 3 * (x + x0)
      const value = Math.round(255 * (1 - alpha))
      bytes.fill(value, j, j + 3)
    }
  console.log(profile.name, layer, direction, Math.round((count / (px * px)) * 10000), 'cm²')
}
writeFileSync(
  file ?? 'docs/studies/05-figures/shadow-' + layer + '-' + direction + '.png',
  rgbPNG(bytes, width, height),
)
