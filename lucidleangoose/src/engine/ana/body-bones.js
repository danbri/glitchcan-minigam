// The bones of Ana below the neck, for actor.js: a general anatomy model fitted between the joints of the solver, not her own bones.
// Bake: scripts/layers/body-bones.mjs. Drawing: ../characters/bone-bodies.js. Movement: ../characters/layer-rig.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { LAYER_PARTS } from '../person-layers.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { boneBodies } from '../characters/bone-bodies.js'
import { breathField } from '../characters/breathing.js'
import { muscleBodies } from '../characters/muscle-bodies.js'
import { COUNT, boneIndex, handShift, layerRig } from '../characters/layer-rig.js'

export const HAS_BODY_BONES = !!ANA_FILES['ana-body-bones.bin']
/** host: { device, asset, light }. joints: the rest joints. */
export async function createBodyBones(host, joints) {
  const r = await fetch(ANA_FILES['ana-body-bones.bin']); if (!r.ok) throw Error('The bones did not load.')
  const file = await readHeadSdf(await r.arrayBuffer()), breath = breathField(file.rest), bones = await boneBodies({ ...host, data: file, index: boneIndex, breath }), move = layerRig(file.rest, joints)
  return Object.assign(bones, {
    place: bones.update,
    breath,
    /** M: the matrices of the figure. real: she has the real hands. air: breaths above the end of a breath out (breathing.js). -> the matrices of all bones. */
    update(M, real, shoes, air = 0) { bones.shoes(shoes); const all = move(M, breath.ribs, air); if (!real) handShift(all, joints); bones.place(all, air); return all },
  })
}

/** Brain, lungs, heart, liver, stomach and bowel: simple closed shapes of our own (scripts/layers/organs.py). */
export const HAS_ORGANS = !!ANA_FILES['ana-organs.bin']
export const HAS_BODY_MUSCLES = !!ANA_FILES['ana-body-muscles.bin']
/** Organs, and with muscles: true also muscles, tendons and fascia; they follow the matrices that update() of the bones gives. */
export async function createBodyMuscles(host, { muscles = true, breath = null, soft = null } = {}) {
  const load = async (name) => { const r = await fetch(ANA_FILES[name]); if (!r.ok) throw Error('The muscles or the organs did not load.'); return muscleBodies({ ...host, breath, data: await readHeadSdf(await r.arrayBuffer()) }) }
  const bodies = muscles ? await load('ana-body-muscles.bin') : null, organs = HAS_ORGANS ? await load('ana-organs.bin') : null, tissue = soft, all = [bodies, organs].filter(Boolean)
  await Promise.all([bodies?.joinSkin(), bodies?.mendCells()]); let fleshy = false
  return {
    ...(bodies ?? organs), organs, tissue, place: (bodies ?? organs).update,
    /** M: the matrices that update() of the bones gives. soft: soft-body.js, already moved to this picture. figure: the matrices of the figure, for the size and for the skin that holds the muscles. air: as for the bones. on: clearOf(); muscles that nobody sees are not moved. */
    update(M, figure, air = 0, on = null) { fleshy = !!bodies && (!on || on.sinew > 0 || LAYER_PARTS.some((p) => p.parent === 'muscles' && on[p.id] > 0)); for (const b of all) if (b !== bodies || fleshy) b.update(M, tissue?.carrier, air); if (fleshy) bodies.figure(figure, air) },
    /** Before the passes: the muscles stay under the skin of the pose, and cells that a movement turned over are put right. */
    settle(cmd) { if (fleshy) bodies.settle(cmd) },
    async paintWith(o) { await Promise.all(all.map((b) => b.paintWith(o))) },
    renderLayered(pass, on, table) { for (const b of all) b.renderLayered(pass, on, table) },
    shadow(pass, on) { for (const b of all) b.shadow(pass, on) },
  }
}
