// One actor per atlas, 7 by 7 poses. The same parallel light, world scale
// and ground line for all eight. The playback clock chooses the pose.
import { readFileSync, writeFileSync } from 'node:fs'
import { Ray, Vector3 } from 'three'
import { cast } from './fields/cast.mjs'
import { movingField } from './cast-motion.mjs'
import { intersectField } from '../src/engine/field-sample.js'
import { rgbPNG } from './figure-png.mjs'

const directory = new URL('../docs/studies/05-figures/', import.meta.url)
const fits = JSON.parse(readFileSync(new URL('cast-motion.json', directory)))
const id = process.argv[2]
const actor = cast.find((p) => p.name === id)
if (!actor || !fits.some((r) => r.actor === id)) throw Error('Expected a fitted actor from I to VIII')
const { field, pose } = movingField(actor, 'surface', fits.find((r) => r.actor === id).angles)
// A right hand sweeps much farther to camera left than the other arm.
const w = 288,
  h = 400,
  px = h / 2.16
const width = 7 * w,
  height = 7 * h
const bytes = Buffer.alloc((width * 3 + 1) * height)
const angle = (26 * Math.PI) / 180
const normal = new Vector3(Math.sin(angle), 0, Math.cos(angle))
const across = new Vector3(normal.z, 0, -normal.x)
const ray = new Ray(new Vector3(), normal)
const options = { epsilon: 0.095 / px, far: 4 }
function shadow(x, y) {
  ray.origin
    .copy(normal)
    .multiplyScalar(-2)
    .addScaledVector(across, (x - 192) / px)
  ray.origin.y = (h - y) / px
  return intersectField(field, ray, options) ? 1 : 0
}
const mask = new Uint8Array(w * h)
const pixels = new Uint8Array(w * h)
for (let i = 0; i < 49; i++) {
  pose(i / 48)
  const x0 = (i % 7) * w,
    y0 = Math.floor(i / 7) * h
  let count = 0,
    edge = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = shadow(x + 0.5, y + 0.5)
      mask[y * w + x] = v
      count += v
      if (v && (x === 0 || x === w - 1 || y === 0)) edge++
    }
  if (!count || edge) throw Error('Empty or cropped pose ' + id + '/' + i)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const j = y * w + x,
        bit = mask[j]
      let alpha = bit
      if (bit !== mask[j - 1] || bit !== mask[j + 1] || bit !== mask[j - w] || bit !== mask[j + w]) {
        alpha =
          (shadow(x + 0.25, y + 0.25) +
            shadow(x + 0.75, y + 0.25) +
            shadow(x + 0.25, y + 0.75) +
            shadow(x + 0.75, y + 0.75)) /
          4
      }
      const out = (y0 + y) * (width * 3 + 1) + (x0 + x) * 3 + 1
      const grey = Math.round(255 * (1 - alpha))
      if (i && y > h * 0.79 && pixels[j] !== grey) throw Error('Feet moved at pose ' + i)
      pixels[j] = grey
      bytes.fill(grey, out, out + 3)
    }
  if (i % 12 === 0) console.log(id, i, Math.round(performance.now()), count)
}
writeFileSync(new URL('reply-' + id + '.png', directory), rgbPNG(bytes, width, height))
