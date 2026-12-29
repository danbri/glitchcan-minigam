// The bones of Ana below the neck, for actor.js: a general anatomy model fitted between the joints of the solver, not her own bones.
// Bake: scripts/layers/body-bones.mjs. Drawing: ../characters/bone-bodies.js. Movement: ../characters/layer-rig.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { LAYER_PARTS } from '../person-layers.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { boneBodies } from '../characters/bone-bodies.js'
import { breathField } from '../characters/breathing.js'
import { muscleBodies } from '../characters/muscle-bodies.js'
import { createTissue, tissueSetup } from '../characters/tissue.js'
import { createTissueGpu } from '../characters/tissue-gpu.js'
import { createTissueLattice } from '../characters/tissue-lattice.js'
import { COUNT, boneIndex, layerRig } from '../characters/layer-rig.js'

export const HAS_BODY_BONES = !!ANA_FILES['ana-body-bones.bin']
/** host: { device, asset, light }. joints: the rest joints. */
export async function createBodyBones(host, joints) {
  const r = await fetch(ANA_FILES['ana-body-bones.bin']); if (!r.ok) throw Error('The bones did not load.')
  const file = await readHeadSdf(await r.arrayBuffer()), breath = breathField(file.rest), bones = await boneBodies({ ...host, data: file, index: boneIndex, breath })
  let move = layerRig(file.rest, joints)
  return Object.assign(bones, {
    place: bones.update,
    breath,
    /** M: the matrices of the figure. closedHands: the outer hand surface is opaque. air: breaths above the end of a breath out (breathing.js). -> the matrices of all bones. */
    // The supplied matrices already include the palm and finger registration from figure.js.
    update(M, closedHands, shoes, air = 0, rest = joints) {
      if (rest !== joints) { joints = rest; move = layerRig(file.rest, rest) }
      bones.shoes(shoes); bones.coverHands(closedHands)
      const all = move(M, breath.ribs, air)
      bones.place(all, air)
      return all
    },
  })
}

/** Brain, lungs, heart, liver, stomach and bowel: simple closed shapes of our own (scripts/layers/organs.py). */
export const HAS_ORGANS = !!ANA_FILES['ana-organs.bin']
export const HAS_BODY_MUSCLES = !!ANA_FILES['ana-body-muscles.bin']
/** Organs, and with muscles: true also muscles, tendons and fascia; they follow the matrices that update() of the bones gives. */
export async function createBodyMuscles(host, { muscles = true, breath = null, drive } = {}) {
  const load = async (name) => { const r = await fetch(ANA_FILES[name]); if (!r.ok) throw Error('The muscles or the organs did not load.'); return muscleBodies({ ...host, breath, data: await readHeadSdf(await r.arrayBuffer()) }) }
  const bodies = muscles ? await load('ana-body-muscles.bin') : null, organs = HAS_ORGANS ? await load('ana-organs.bin') : null, tissue = ANA_FILES['ana-tissue.bin'] ? await createTissueRun(host.device, drive) : null, all = [bodies, organs].filter(Boolean)
  await Promise.all([bodies?.joinSkin(), bodies?.mendCells()]); let fleshy = false
  return {
    ...(bodies ?? organs), organs, tissue, place: (bodies ?? organs).update,
    explode(amount) { for (const b of all) b.explode(amount) },
    /** M: the matrices that update() of the bones gives. dt: s since the last picture. figure: the matrices of the figure, for the size and for the skin that holds the muscles. air: as for the bones. on: clearOf(); muscles that nobody sees are not moved. */
    update(M, dt, figure, air = 0, on = null) {
      fleshy = !!bodies && (!on || on.sinew > 0 || LAYER_PARTS.some((p) => p.parent === 'muscles' && on[p.id] > 0))
      tissue?.update(M, dt)
      for (const b of all) if (b !== bodies || fleshy) b.update(M, tissue?.lattice, air)
      if (fleshy) bodies.figure(figure, air)
    },
    /** Before the passes: the muscles stay under the skin of the pose, and cells that a movement turned over are put right. */
    settle(cmd) { if (fleshy) bodies.settle(cmd) },
    async paintWith(o) { await Promise.all(all.map((b) => b.paintWith(o))) },
    renderLayered(pass, on, table) { for (const b of all) b.renderLayered(pass, on, table) },
    shadow(pass, on) { for (const b of all) b.shadow(pass, on) },
  }
}
/** The internal solver and the two SDF lattices share GPU state. No frame
 * waits for a readback. Only an explicit diagnostic check maps the solver. */
async function createTissueRun(device, drive) {
  const r = await fetch(ANA_FILES['ana-tissue.bin'])
  if (!r.ok) throw Error('The tissue did not load.')
  const file = await readHeadSdf(await r.arrayBuffer())
  const setup = tissueSetup(file, COUNT)
  const gpu = await createTissueGpu(device, setup.tables, setup.values)
  const tissue = createTissue({ file, matrices: COUNT, setup, solver: () => gpu })
  const recruitment = await drive.bind(file.volume.groups)
  const lattice = await createTissueLattice(device, file, setup.tables, gpu)
  let jobs = null, stats = null
  return {
    lattice, solver: gpu, get stats() { return stats },
    check: () => gpu.check(),
    close() { lattice.destroy(); gpu.destroy() },
    reset() { jobs = null; stats = null },
    update(M, dt) {
      // Never advance while paused, including during Explode.
      // Warm from the current pose after a restart or a hidden movement.
      if (dt > 0 && !stats) {
        jobs ??= tissue.starting(M)
        for (const go of jobs.splice(0, 8)) go()
        if (!jobs.length) jobs = null
      }
      const advance = dt > 0 && !jobs
      lattice.pose(M, !!stats || advance, advance)
      if (advance) {
        const t = Math.min(.1, dt)
        const steps = Math.min(3, Math.max(1, Math.round(t * 60)))
        // The lattice has written the scaled pose into the solver. All
        // substeps share it, including their own GPU pose history.
        for (let i = 0; i < steps; i++) gpu.step(t / steps, null, 2, recruitment)
        stats = { steps, frames: (stats?.frames ?? 0) + 1 }
      }
      lattice.follow()
    },
  }
}
