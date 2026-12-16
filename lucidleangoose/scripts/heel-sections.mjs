// Draw the two heels of the second figure from the four exported fields.
// The section runs down the axis of the foot. z increases towards the toes.
// node scripts/heel-sections.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { Ray, Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { intersectField, primitiveDistance, sampleField } from '../src/engine/field-sample.js'
import { adults, landmarks } from './fields/greeting.mjs'
import { rgbPNG } from './figure-png.mjs'

const dir = 'docs/studies/05-figures/'
const [bone, muscle, fat, skin] = ['skeleton', 'muscle', 'fat', 'surface'].map(view =>
  compileField(JSON.parse(readFileSync(dir + view + '.json', 'utf8'))))
const adult = adults.find(a => a.name === 'Rest')
const density = 4, width = 240 * density, height = 160 * density
const { min, max, abs, exp, sin, cos, round } = Math
const clamp = t => max(0, min(1, t))

for (const { ankle, s, free } of landmarks(adult).limbs) {
  const leg = '/Rest_Leg' + (free ? 'R' : 'L')
  const foot = leg.replace('Leg', 'Foot')
  const local = field => ({ groups: field.groups.filter(g => [leg, foot].includes(g.shapes[0].layerId)) })
  const [bones, flesh, pads, surface] = [bone, muscle, fat, skin].map(local)
  const cord = flesh.groups.flatMap(g => g.shapes).filter(p =>
    p.type === 'taper' && p.layerId === leg && p.b.y < 0.17 && p.color.x > 0.85)
  if (cord.length !== 2) throw Error('Expected both Achilles segments')
  const point = new Vector3()
  const axis = Math.hypot(1, 0.13)
  function place(mm, y) {
    const z = mm / (1000 * axis)
    return point.set(adult.x + ankle[0] * adult.height + s * 0.13 * z, y / 1000, ankle[2] * adult.height + z)
  }
  const station = -13 * adult.height * axis
  const ray = new Ray(place(station, -100).clone(), new Vector3(0, 1, 0))
  const [upper, lower] = [bones, pads].map(field => intersectField(field, ray).point.y * 1000)
  const out = Buffer.alloc(height * (width * 3 + 1))
  let seed = 2379
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const lines = (a, b) => Math.pow(max(0, cos(a + 0.6 * sin(0.21 * b))), 9)
  const ink = [72, 37, 21], chalk = [255, 246, 209], ochre = [218, 148, 49], red = [162, 67, 42]
  for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
    const x = (col + 0.5) / density - 108, y = 143 - (row + 0.5) / density
    const p = place(x, y)
    const b = 1000 * sampleField(bones, p), m = 1000 * sampleField(flesh, p)
    const f = 1000 * sampleField(pads, p), outer = 1000 * sampleField(surface, p)
    const a = 1000 * min(primitiveDistance(cord[0], p), primitiveDistance(cord[1], p))
    const paper = (rand() - 0.5) * 17 + 2 * sin(row * 2.3) + sin(x * 0.6 + y * 0.34) * 2.5
    const pixel = [239, 215, 175].map(c => c + paper)
    const paint = (colour, coverage) => {
      const weight = clamp(coverage)
      for (let k = 0; k < 3; k++) pixel[k] += (colour[k] - pixel[k]) * weight
    }
    // The outer wash, fat, muscle, tendon and finally bone. The plates
    // share landmarks but their volumes may overlap within the cut.
    if (outer < 1) paint(red, 0.35 * clamp(1 - outer))
    if (f < 0) {
      paint(ochre, 0.69)
      paint(ink, 0.23 * lines(2 * x - 2.9 * y, x))
      paint(chalk, 0.22 * lines(1.5 * x + 2.1 * y, y))
    }
    if (m < 0) {
      paint(red, 0.84)
      paint(ink, 0.25 * lines(2.75 * x - 0.9 * y, y))
      paint(chalk, 0.16 * lines(3.1 * x - y, y))
    }
    if (a < 0) {
      paint(chalk, 0.86)
      paint(ink, 0.31 * lines(x * 3.5 - y * 0.7, y))
    }
    if (b < 0) {
      paint(chalk, 0.92)
      paint(ink, 0.10 * lines(2.2 * x - y, x) + 0.14 * lines(2.8 * y + x, y))
      paint(red, 0.34 * exp(b / 2.5))
    }
    const edge = min(abs(b), b > 0 ? min(abs(a), abs(m), abs(f)) : Infinity, abs(outer))
    paint(ink, (0.61 + rand() * 0.33) * clamp(1.4 - edge * 2.45))
    // The datum and the two heights come from rays through the calcaneus.
    paint(ink, clamp(1 - abs(y) * 2) * 0.76)
    if (x < station && x > -93) {
      const tick = min(abs(y - upper), abs(y - lower))
      paint(ink, clamp(1.1 - 3 * tick) * (x < -72 ? 0.86 : 0.58))
      if (y >= lower && y <= upper) paint(ink, clamp(1.6 - 3 * abs(x + 87)))
    }
    const offset = row * (width * 3 + 1) + 1 + col * 3
    for (let k = 0; k < 3; k++) out[offset + k] = round(clamp((pixel[k] + (rand() - 0.5) * 12) / 255) * 255)
  }
  const file = dir + (free ? 'heel-raised' : 'heel-planted') + '.png'
  writeFileSync(file, rgbPNG(out, width, height))
  console.log(file, 'bone, sole, gap in mm', ...[upper, lower, upper - lower].map(v => v.toFixed(2)))
}
