// Build-time Lucid poses in metres, +Y up, +Z forward, +X left.
import { chains } from '../src/estuary/limbs.js'
import { Vector3, MathUtils } from 'three'
import fox from '../public/wildlife/fox.json' with { type: 'json' }
import gull from '../public/wildlife/gull.json' with { type: 'json' }
import { compileField } from '../src/engine/field-program.js'
import { bakeSurface } from '../src/engine/field-material-gl.js'
import { createClaudioBody } from '../src/worlds/claudio-body.js'
import { foxPose } from '../src/worlds/fox-pose.js'
import { gullPose, gullPerchHeight } from '../src/worlds/gull-pose.js'

// Joint 0 carries the trunk. A mirrored pair uses the lower number on the left.
// Keep the head on its neck, the tail on its root and the limbs on their girdles.
const { smoothstep } = MathUtils
function claudioJoint({ id }) {
  if (/^(tail|ventral)/.test(id)) return 2
  if (/^(arm|pastern)/.test(id)) return id.endsWith('L') ? 3 : 4
  if (/^(thigh|instep)/.test(id)) return id.endsWith('L') ? 5 : 6
  if (/^(skull|blaze|bridge|nose|mask|eye|pupil|lip|fold|brow)/.test(id)) return 1
  return 0
}

function wharfJoint({ layerId, center, a }) {
  const side = (a ?? center).x > 0 ? 0 : 1
  if (/^\/(Head|Face)\//.test(layerId)) return 1
  if (/^\/(Brush|Tail)/.test(layerId)) return 2
  if (layerId.startsWith('/Foreleg')) return 3 + side
  if (/^\/(Hindleg|Feet)/.test(layerId)) return 5 + side
  if (layerId.startsWith('/Wings/')) return 7 + side
  return 0
}

const dogRig = {
  joint: claudioJoint,
  cell: 0.0105,
  neck: (y, z) => smoothstep(y + z, 0.71, 0.98),
  root: (y, z) => smoothstep(Math.max(-z, y - 0.1), 0.39, 0.47),
  limb: (y) => 1 - smoothstep(y, 0.27, 0.44),
}
const foxRig = {
  joint: wharfJoint,
  cell: 0.01,
  neck: (y, z) => smoothstep(y + z, 0.59, 0.82),
  root: (y, z) => smoothstep(-z, 0.22, 0.34),
  limb: (y) => 1 - smoothstep(y, 0.19, 0.34),
}
const gullRig = {
  joint: wharfJoint,
  cell: 0.0046,
  perch: gullPerchHeight,
  neck: (y, z) => smoothstep(y + 0.5 * z, 0.075, 0.15),
  root: (y, z) => smoothstep(-z, 0.135, 0.2),
  limb: (y) => 1 - smoothstep(y, -0.1, -0.052),
}

function influence(rig, joint, x, y, z) {
  if (joint === 0) return rig.neck(y, z)
  if (joint === 1) return 1
  if (joint === 2) return rig.root(y, z)
  if (joint <= 6) return rig.limb(y)
  return smoothstep(Math.hypot(Math.abs(x) - 0.042, z - 0.047), 0, 0.085)
}

// Lucid takes the hard union of these regions. Keep each one closed so adjacent
// moving parts can separate. Retain smooth unions intact for their paint blends.
// Each local grid resolves tiny features such as eyes and webbing independently.
function bake(program, rig, limbs) {
  const pieces = []
  let vertices = 0
  let indices = 0
  const sole = new Map()
  const perch = rig.perch ?? 0
  for (const group of program.visibleGroups) {
    const shape = group.shapes[0]
    const joint = rig.joint(shape)
    const size = group.bounds.getSize(new Vector3()).toArray()
    const cell = Math.min(rig.cell, Math.min(...size) / 5)
    const cells = Math.max(10, Math.ceil(Math.max(...size) / cell))
    const mesh = bakeSurface({ groups: [group] }, cells)
    if (!mesh) throw new Error('Empty wildlife region ' + (shape.id ?? shape.layerId))
    const { position, normal, color } = mesh.attributes
    pieces.push({ position, normal, color, index: mesh.index.array, joint })
    vertices += position.count
    indices += mesh.index.count
    if (joint >= 3 && joint <= 6) {
      mesh.computeBoundingBox()
      sole.set(joint, Math.min(sole.get(joint) ?? Infinity, mesh.boundingBox.min.y + perch))
    }
  }

  const position = new Float32Array(vertices * 3)
  const normal = new Float32Array(vertices * 3)
  const color = new Float32Array(vertices * 3)
  const index = new Uint32Array(indices)
  const joints = new Uint16Array(vertices * 4)
  const weights = new Float32Array(vertices * 4)
  let v = 0
  let i = 0
  for (const part of pieces) {
    const { joint } = part
    for (const j of part.index) index[i++] = v + j
    normal.set(part.normal.array, 3 * v)
    color.set(part.color.array, 3 * v)
    for (let j = 0; j < part.position.count; j++, v++) {
      const x = part.position.getX(j)
      const y = part.position.getY(j)
      const z = part.position.getZ(j)
      const w = influence(rig, joint, x, y, z)
      // Settle each foot on the support plane, fading the small sampling
      // correction to zero at the shoulder or hip.
      position[3 * v] = x
      position[3 * v + 1] = y + perch - (sole.get(joint) ?? 0) * w
      position[3 * v + 2] = z
      joints[4 * v] = joint || 1
      weights[4 * v] = w
      weights[4 * v + 1] = 1 - w
      if (joint >= 3 && joint <= 6) {
        // Transfer influence down the chain. All vertices on the floor
        // belong entirely to the distal bone, even on the gull's low ankle.
        const [, knee, ankle] = limbs[joint - 3]
        const h = position[3 * v + 1]
        const k = 1 - smoothstep(h, knee[1]*.81, knee[1]*1.19)
        const a = Math.min(k, 1 - smoothstep(h, ankle[1]*.8, ankle[1]*1.25))
        joints[4*v+2] = joint + 6
        joints[4*v+3] = joint + 10
        weights[4*v] = w * (1-k)
        weights[4*v+2] = w * (k-a)
        weights[4*v+3] = w * a
      }
    }
  }
  return { position, normal, color, index, joints, weights }
}

export function wildlife() {
  const dog = createClaudioBody()
  return [
    bake(compileField(dog.field).update(dog.channels()), dogRig,chains[0]),
    bake(compileField(fox).update(foxPose({ alert: 0.66 })), foxRig,chains[1]),
    bake(compileField(gull).update(gullPose({ fold: 1 })), gullRig,chains[2]),
  ]
}
