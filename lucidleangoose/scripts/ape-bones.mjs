// Project the settled right side of the same field and pose as the studio.
// From lucidleangoose run node scripts/ape-bones.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { Ray, Vector3 } from 'three'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { compileField } from '../src/engine/field-program.js'
import { intersectField } from '../src/engine/field-sample.js'
import { rgbPNG } from './figure-png.mjs'

const camera = { w: 900, h: 800, px: 460, originX: 416, floor: 752 }
export function limbIndex(body) {
  const lengths = (fore) =>
    body.limbs
      .find((l) => l.fore === fore)
      .segments.slice(0, 2)
      .map((s) => s.length)
  const [upper, forearm] = lengths(true),
    [thigh, shin] = lengths(false)
  return { upper, forearm, thigh, shin, index: (100 * (upper + forearm)) / (thigh + shin) }
}

export function measureBones(doc) {
  const { anatomy, soft } = doc.physics
  const sim = createCrumbleC({ body: anatomy, soft })
  const chain = (name) => sim.limbs.find((l) => l.name === name).points.map((p) => sim.trunkPoint(p))
  const arm = chain('foreR'),
    leg = chain('hindR')
  const lengths = limbIndex(anatomy)
  const reference = 116
  // Keep the hand rigid. Its displacement equals the wrist displacement.
  const rise = (arm[0][1] - arm[2][1]) * (1 - reference / lengths.index)
  return { camera, lengths, reference, rise, arm, leg, skull: sim.headPoint([0, 0, 0]) }
}

function side(doc) {
  const field = compileField(doc)
  const { w, h, px, originX, floor } = camera
  const bytes = Buffer.alloc(h * (1 + 3 * w))
  const ray = new Ray(new Vector3(), new Vector3(1, 0, 0))
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      ray.origin.set(-1, (floor - y) / px, (x - originX) / px)
      const hit = intersectField(field, ray, { epsilon: 0.00025 })
      const offset = y * (1 + 3 * w) + 1 + x * 3
      const ink = hit ? 0.64 + 0.24 * hit.normal.y - 0.18 * hit.normal.x - 0.22 * hit.normal.z : 1
      const paper = hit ? [207, 192, 167] : [248, 243, 232]
      for (let c = 0; c < 3; c++) bytes[offset + c] = Math.round(paper[c] * ink)
    }
  return rgbPNG(bytes, w, h)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = 'docs/studies/05-figures/'
  const doc = JSON.parse(readFileSync(dir + 'ape.json', 'utf8'))
  const data = measureBones(doc)
  writeFileSync(dir + 'ape-bones.json', JSON.stringify(data, null, 2) + '\n')
  writeFileSync(dir + 'ape-bones.png', side(doc))
}
