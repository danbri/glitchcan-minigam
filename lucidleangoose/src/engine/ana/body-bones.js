// The bones of Ana below the neck, for actor.js: a general anatomy model fitted between the joints of the solver, not her own bones.
// Bake: scripts/layers/body-bones.mjs. Drawing: ../characters/bone-bodies.js. Movement: ../characters/layer-rig.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { LAYER_PARTS } from '../person-layers.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { boneBodies } from '../characters/bone-bodies.js'
import { breathField } from '../characters/breathing.js'
import { muscleBodies } from '../characters/muscle-bodies.js'
import { TISSUE, createTissue, tissueSetup, workOf } from '../characters/tissue.js'
import { createTissueGpu } from '../characters/tissue-gpu.js'
import { lateTrust, tissueCarrier } from '../characters/tissue-bind.js'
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
export async function createBodyMuscles(host, { muscles = true, breath = null } = {}) {
  const load = async (name) => { const r = await fetch(ANA_FILES[name]); if (!r.ok) throw Error('The muscles or the organs did not load.'); return muscleBodies({ ...host, breath, data: await readHeadSdf(await r.arrayBuffer()) }) }
  const bodies = muscles ? await load('ana-body-muscles.bin') : null, organs = HAS_ORGANS ? await load('ana-organs.bin') : null, tissue = ANA_FILES['ana-tissue.bin'] ? await createTissueRun(host.device) : null, all = [bodies, organs].filter(Boolean)
  await Promise.all([bodies?.joinSkin(), bodies?.mendCells()]); let fleshy = false
  return {
    ...(bodies ?? organs), organs, tissue, place: (bodies ?? organs).update,
    /** M: the matrices that update() of the bones gives. activation: the 62 muscles of the solver. dt: s since the last picture. figure: the matrices of the figure, for the size and for the skin that holds the muscles. air: as for the bones. on: clearOf(); muscles that nobody sees are not moved. */
    update(M, activation, dt, figure, air = 0, on = null) { fleshy = !!bodies && (!on || on.sinew > 0 || LAYER_PARTS.some((p) => p.parent === 'muscles' && on[p.id] > 0)); tissue?.update(M, activation, dt); for (const b of all) if (b !== bodies || fleshy) b.update(M, tissue?.carrier, air); if (fleshy) bodies.figure(figure, air) },
    /** Before the passes: the muscles stay under the skin of the pose, and cells that a movement turned over are put right. */
    settle(cmd) { if (fleshy) bodies.settle(cmd) },
    async paintWith(o) { await Promise.all(all.map((b) => b.paintWith(o))) },
    renderLayered(pass, on, table) { for (const b of all) b.renderLayered(pass, on, table) },
    shadow(pass, on) { for (const b of all) b.shadow(pass, on) },
  }
}
/** The tissue volume, solved in shaders: it moves muscles and organs. The shift of its nodes comes back for the points that hang on it, one or two pictures late. Record: docs/people-body/body-sdf.md, "The tissue volume". */
async function createTissueRun(device) {
  const r = await fetch(ANA_FILES['ana-tissue.bin']); if (!r.ok) throw Error('The tissue did not load.')
  const file = await readHeadSdf(await r.arrayBuffer()), carrier = tissueCarrier(file), { tables, values } = tissueSetup(file, COUNT), gpu = await createTissueGpu(device, tables, values), tissue = createTissue({ file, matrices: COUNT, tissue: TISSUE, solver: () => gpu }), shift = new Float32Array(3 * tissue.nodes)
  let jobs = null, begun = false, busy = false, owed = 0, clock = 0, sent = 0, shown = 0, trust = 1, stats = null, broken = null
  async function take(at, steps) {
    const t = performance.now(), { TELL, met } = await gpu.read('TELL'); let far = false; for (let i = 0; i < tissue.nodes; i++) for (let k = 0; k < 3; k++) { const v = (shift[3 * i + k] = TELL[4 * i + k]); if (!(Math.abs(v) < 0.4)) far = true }
    if (far) begun = false // a jump of the person, for example a new start of the task
    carrier.take(far ? null : shift); shown = at; stats = { ms: performance.now() - t, steps, refused: met[0].refused, met: met[0].nodes }; busy = false
  }
  return {
    carrier, solver: gpu, get stats() { return broken ? { error: broken.message } : stats && { ...stats, trust } },
    /** For tests: smallest cell and the share of cells that turned over. */
    check: () => gpu.check(),
    update(M, activation, dt) {
      owed = Math.min(0.1, owed + dt); clock += dt; trust = lateTrust(clock - shown, trust, dt); carrier.follow(M, trust); if (broken) return
      if (!begun) { jobs = tissue.starting(M); begun = true } // from the rest shape to her pose, some steps in each picture
      if (jobs) { for (const go of jobs.splice(0, 8)) go(); if (jobs.length) return; jobs = null; owed = Math.max(owed, 1 / 60) }
      if (busy || owed <= 0) return; busy = true; sent = clock; const t = owed, n = Math.min(3, Math.max(1, Math.round(t * 60))), work = workOf(file.volume.groups, activation); owed = 0
      for (let i = 0; i < n; i++) tissue.step(t / n, M, work); take(sent, n).catch((e) => { broken = Error('Tissue: ' + e.message) })
    },
  }
}
