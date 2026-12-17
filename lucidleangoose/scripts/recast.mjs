import { writeFileSync } from 'node:fs'
import { Ray, Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { intersectField } from '../src/engine/field-sample.js'
import { rgbPNG } from './figure-png.mjs'
import { recastField, recastMoment, recastProfiles } from './fields/recast.mjs'

const height = Number(process.argv[2] ?? 512)
if (!Number.isInteger(height) || height < 128 || height > 1024) {
  throw new RangeError('Choose a plate height from 128 to 1024 pixels')
}

const out = (name) => new URL('../docs/studies/05-figures/recast-' + name, import.meta.url)
const cell = Math.round(height * 0.6),
  width = 2 * cell,
  row = 1 + 3 * width
const scale = height / 2.15,
  floor = Math.round(height * 0.93)
const moments = ['A', 'B'].map((lead) => ({
  lead,
  figures: recastMoment(lead).map((sitter) => ({
    name: sitter.name,
    field: compileField(recastField(sitter)),
  })),
}))

function draw(moment, degrees) {
  const a = (degrees * Math.PI) / 180
  const toward = new Vector3(Math.sin(a), 0, Math.cos(a))
  const across = new Vector3(Math.cos(a), 0, -Math.sin(a))
  const ray = new Ray(new Vector3(), toward.clone().negate())
  const light = new Vector3(-0.5, 0.8, 0.65).normalize()
  const options = { epsilon: 0.11 / scale, far: 3 }
  const bytes = Buffer.alloc(row * height)

  for (const [column, { name, field }] of moment.figures.entries()) {
    function shade(x, y) {
      ray.origin
        .copy(toward)
        .multiplyScalar(1.5)
        .addScaledVector(across, (x - cell / 2) / scale)
      ray.origin.y = (floor - y) / scale
      const hit = intersectField(field, ray, options)
      if (!hit) return -1
      const hair = hit.group.shapes[0].layerId.includes('_Hair')
      const pigment = hair ? 0.72 : 1
      return pigment * (0.24 + 0.76 * Math.max(0, light.dot(hit.normal)))
    }

    const values = new Float32Array(cell * height)
    let occupied = 0,
      side = 0
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < cell; x++) {
        const v = shade(x + 0.5, y + 0.5)
        values[y * cell + x] = v
        if (v < 0) continue
        occupied++
        if (x === 0 || x === cell - 1 || y === 0 || y === height - 1) side++
      }
    }
    if (!occupied || side) throw new Error(`${name} empty or cropped at ${degrees} degrees`)

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < cell; x++) {
        const i = y * cell + x
        const fill = values[i] >= 0
        const background = y === floor ? [211, 200, 180] : [249, 244, 233]
        const edge =
          x > 0 &&
          x < cell - 1 &&
          y > 0 &&
          y < height - 1 &&
          [i - 1, i + 1, i - cell, i + cell].some((j) => values[j] >= 0 !== fill)
        let coverage = Number(fill),
          tone = fill ? values[i] : 0
        if (edge) {
          const hits = [
            shade(x + 0.25, y + 0.25),
            shade(x + 0.75, y + 0.25),
            shade(x + 0.25, y + 0.75),
            shade(x + 0.75, y + 0.75),
          ].filter((v) => v >= 0)
          coverage = hits.length / 4
          tone = hits.reduce((sum, v) => sum + v, 0) / Math.max(1, hits.length)
        }
        const noise =
          ((Math.imul(x + column * cell + 1, 1274126177) ^ Math.imul(y + 1, 1431374977)) >>> 27) / 8 - 2
        const ink = [35 + tone * 91, 31 + tone * 59, 29 + tone * 36]
        const dest = y * row + 1 + (x + column * cell) * 3
        for (let k = 0; k < 3; k++)
          bytes[dest + k] = Math.round(background[k] * (1 - coverage) + ink[k] * coverage + noise)
      }
    }
  }
  return rgbPNG(bytes, width, height)
}

const views = { front: 0, oblique: 55 }
for (const [view, angle] of Object.entries(views)) {
  for (const [i, moment] of moments.entries()) {
    const name = `${view}-${i + 1}.png`
    writeFileSync(out(name), draw(moment, angle))
    console.log('recast-' + name)
  }
}

const record = {
  width,
  height,
  floorRow: floor,
  pixelsPerMetre: scale,
  views,
  profiles: recastProfiles.map(({ name, height, frame, tissue, profile }) => ({
    name,
    statureMetres: height,
    frame,
    tissue,
    headScale: profile.headScale,
  })),
  roles: moments.map(({ lead }) => ({ raised: lead, resting: lead === 'A' ? 'B' : 'A' })),
}
writeFileSync(out('plates.json'), JSON.stringify(record, null, 2) + '\n')
