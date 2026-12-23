// The bones of Ana below the neck, for actor.js: a general anatomy model fitted between the joints of the solver, not her own bones.
// Bake: scripts/layers/body-bones.mjs. Drawing: ../characters/bone-bodies.js. Movement: ../characters/layer-rig.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { boneBodies } from '../characters/bone-bodies.js'
import { breathClock, breathField } from '../characters/breathing.js'
import { muscleBodies } from '../characters/muscle-bodies.js'
import tissueCode from '../../../public/characters/tissue.wasm?url&no-inline'
import TissueWorker from '../characters/tissue-worker.js?worker'
import { musclesShow } from '../person-layers.js'
import { workOf } from '../characters/tissue.js'
import { lateTrust, tissueCarrier } from '../characters/tissue-bind.js'
import { COUNT, boneIndex, handShift, layerRig } from '../characters/layer-rig.js'

export const HAS_BODY_BONES = !!ANA_FILES['ana-body-bones.bin']
/** host: { device, asset, light }. joints: the rest joints. */
export async function createBodyBones(host, joints) {
  const r = await fetch(ANA_FILES['ana-body-bones.bin']); if (!r.ok) throw Error('The bones did not load.')
  const file = await readHeadSdf(await r.arrayBuffer()), breath = breathField(file.rest), bones = await boneBodies({ ...host, data: file, index: boneIndex, breath }), move = layerRig(file.rest, joints), clock = breathClock(); let air = 0, held = null
  Object.defineProperty(bones, 'air', { get: () => air }) // Object.assign would copy the number of now
  return Object.assign(bones, {
    place: bones.update,
    breath, clock,
    /** For checks: hold the breath at this amount; null: breathe. */
    hold(amount) { held = amount },
    /** M: the matrices of the figure. dt: s since the last picture. work: of her muscles, 0 quiet standing to 1 hard work. real: she has the real hands. -> the matrices of all bones. */
    update(M, real, shoes, dt = 0, work = 0) { bones.shoes(shoes); air = clock.advance(dt, work); if (held !== null) air = held; const all = move(M, breath.ribs, air); if (!real) handShift(all, joints); bones.place(all, air); return all },
  })
}

/** Brain, lungs, heart, liver, stomach and bowel: simple closed shapes of our own (scripts/layers/organs.py). */
export const HAS_ORGANS = !!ANA_FILES['ana-organs.bin']
export const HAS_BODY_MUSCLES = !!ANA_FILES['ana-body-muscles.bin']
/** Organs, and with muscles: true also muscles, tendons and fascia; they follow the matrices that update() of the bones gives. */
export async function createBodyMuscles(host, { muscles = true, breath = null } = {}) {
  const load = async (name) => { const r = await fetch(ANA_FILES[name]); if (!r.ok) throw Error('The muscles or the organs did not load.'); return muscleBodies({ ...host, breath, data: await readHeadSdf(await r.arrayBuffer()) }) }
  const bodies = muscles ? await load('ana-body-muscles.bin') : null, organs = HAS_ORGANS ? await load('ana-organs.bin') : null, tissue = ANA_FILES['ana-tissue.bin'] ? await createTissueRun() : null, all = [bodies, organs].filter(Boolean)
  // The muscles were fitted to the skin form of wip/ana-body (190fd857). With another form the join makes spikes: only with ?dev=join until that form is here.
  await bodies?.mendCells()
  if (new URLSearchParams(location.search).get('dev') === 'join') await bodies?.joinSkin()
  const drawn = (on) => all.filter((b) => b !== bodies || musclesShow(on))
  return {
    ...(bodies ?? organs), organs, tissue, place: (bodies ?? organs).update,
    /** M: the matrices that update() of the bones gives. activation: the 62 muscles of the solver. dt: s since the last picture. figure: the matrices of the figure, for the skin form. air: createBodyBones().air. */
    update(M, activation, dt, figure, air = 0) { tissue?.update(M, activation, dt); for (const b of all) b.update(M, tissue?.carrier, air); bodies?.figure(figure) },
    /** Before the passes: cells that a movement turned over are put right. */
    settle(cmd) { bodies?.settle(cmd) },
    async paintWith(o) { await Promise.all(all.map((b) => b.paintWith(o))) },
    renderLayered(pass, on, table) { for (const b of drawn(on)) b.renderLayered(pass, on, table) },
    shadow(pass, on) { for (const b of drawn(on)) b.shadow(pass, on) },
  }
}
/** The tissue volume beside the page: it moves muscles, and later fat and skin. Record: docs/people-body/body-sdf.md, "The tissue volume". */
async function createTissueRun() {
  const [file, wasm] = await Promise.all([ANA_FILES['ana-tissue.bin'], tissueCode].map(async (u) => { const r = await fetch(u); if (!r.ok) throw Error('The tissue did not load.'); return r.arrayBuffer() })), worker = new TissueWorker(), read = await readHeadSdf(file.slice(0)), carrier = tissueCarrier(read)
  let busy = true, owed = 0, clock = 0, sent = 0, shown = 0, trust = 1, stats = null, broken = null
  worker.onerror = (e) => { broken = Error('Tissue: ' + e.message) }
  worker.onmessage = ({ data }) => { busy = false; if (data.nodes) return; carrier.take(data.shift); shown = sent; stats = { ...stats, ...(data.check ?? {}), ms: data.ms, steps: data.steps } }
  worker.postMessage({ file, wasm, matrices: COUNT }, [file])
  return {
    carrier, get stats() { return broken ? { error: broken.message } : stats && { ...stats, trust } },
    update(M, activation, dt) { owed = Math.min(0.1, owed + dt); clock += dt; trust = lateTrust(clock - shown, trust, dt); carrier.follow(M, trust); if (busy || broken || owed <= 0) return; busy = true; sent = clock; const t = owed; owed = 0; worker.postMessage({ dt: t, palette: M.slice(), work: workOf(read.volume.groups, activation) }) },
  }
}
