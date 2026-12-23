// The bones of Ana below the neck, for actor.js: a general anatomy model fitted between the joints of the solver, not her own bones.
// Bake: scripts/layers/body-bones.mjs. Drawing: ../characters/bone-bodies.js. Movement: ../characters/layer-rig.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { boneBodies } from '../characters/bone-bodies.js'
import { muscleBodies } from '../characters/muscle-bodies.js'
import { boneIndex, handShift, layerRig } from '../characters/layer-rig.js'

export const HAS_BODY_BONES = !!ANA_FILES['ana-body-bones.bin']
/** host: { device, asset, light }. joints: the rest joints. */
export async function createBodyBones(host, joints) {
  const r = await fetch(ANA_FILES['ana-body-bones.bin']); if (!r.ok) throw Error('The bones did not load.')
  const file = await readHeadSdf(await r.arrayBuffer()), bones = await boneBodies({ ...host, data: file, index: boneIndex }), move = layerRig(file.rest, joints)
  return Object.assign(bones, {
    place: bones.update,
    /** M: the matrices of the figure. real: she has the real hands. -> the matrices of all bones. */
    update(M, real, shoes) { bones.shoes(shoes); const all = move(M); if (!real) handShift(all, joints); bones.place(all); return all },
  })
}

export const HAS_BODY_MUSCLES = !!ANA_FILES['ana-body-muscles.bin']
/** Muscles, tendons and fascia; they follow the matrices that update() of the bones gives. */
export async function createBodyMuscles(host) {
  const r = await fetch(ANA_FILES['ana-body-muscles.bin']); if (!r.ok) throw Error('The muscles did not load.')
  return muscleBodies({ ...host, data: await readHeadSdf(await r.arrayBuffer()) })
}
