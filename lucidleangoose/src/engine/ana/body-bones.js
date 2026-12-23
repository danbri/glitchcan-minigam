// The bones of Ana below the neck, for actor.js: a general anatomy model fitted between the joints of the solver, not her own bones.
// Bake: scripts/layers/body-bones.mjs. Drawing: ../characters/bone-bodies.js. Movement: ../characters/layer-rig.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { boneBodies } from '../characters/bone-bodies.js'
import { boneIndex, COUNT, layerRig } from '../characters/layer-rig.js'

export const HAS_BODY_BONES = !!ANA_FILES['ana-body-bones.bin']
const FINGERS = 45, PALM = 4, SHIFT = 0.008, KNUCKLE = 0.0815 // hands of figure.js: without real hands the right hand of the picture stands 8 mm behind the wrist (SHIFT there). KNUCKLE: from the wrist to the middle knuckle, m (hand-frames.json)
/** host: { device, asset, light }. joints: the rest joints. */
export async function createBodyBones(host, joints) {
  const r = await fetch(ANA_FILES['ana-body-bones.bin']); if (!r.ok) throw Error('The bones did not load.')
  const file = await readHeadSdf(await r.arrayBuffer()), bones = await boneBodies({ ...host, data: file, index: boneIndex }), move = layerRig(file.rest, joints), all = new Float32Array(12 * COUNT)
  const wrist = joints[PALM], angle = -SHIFT / KNUCKLE, c = Math.cos(angle), s = Math.sin(angle)
  return Object.assign(bones, {
    place: bones.update,
    /** M: the matrices of the figure. real: she has the real hands. */
    update(M, real) {
      all.set(move(M))
      if (!real) for (let q = 0; q < 3; q++) {
        for (let f = 1; f < 16; f++) { const o = 12 * (FINGERS + f) + 4 * q; all[o + 3] -= SHIFT * all[o] }
        // the palm turns a little about the wrist, so that its long bones meet the fingers
        const o = 12 * FINGERS + 4 * q, [a, b, , d] = [all[o], all[o + 1], 0, all[o + 3]]; all[o] = a * c + b * s; all[o + 1] = -a * s + b * c; all[o + 3] = d + (a - all[o]) * wrist[0] + (b - all[o + 1]) * wrist[1]
      }
      bones.place(all)
    },
  })
}
