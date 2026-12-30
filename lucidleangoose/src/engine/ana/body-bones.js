// The bones of Ana below the neck, for actor.js: a general anatomy model fitted between the joints of the solver, not her own bones.
// Bake: scripts/layers/body-bones.mjs. Drawing: ../characters/bone-bodies.js. Movement: ../characters/layer-rig.js. Record: docs/people-body/body-sdf.md.
import { createPalms } from './palm-gpu.js'
import { ANA_FILES } from './files.js'
import { LAYER_PARTS } from '../person-layers.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { boneBodies } from '../characters/bone-bodies.js'
import { breathField } from '../characters/breathing.js'
import { muscleBodies } from '../characters/muscle-bodies.js'
import { boneIndex } from '../characters/layer-rig.js'

export const HAS_BODY_BONES = !!ANA_FILES['ana-body-bones.bin']
/** host: { device, asset, light }. palette: the shared per-actor GPU rig. */
export async function createBodyBones(host, palette) {
  const r = await fetch(ANA_FILES['ana-body-bones.bin']); if (!r.ok) throw Error('The bones did not load.')
  const file = await readHeadSdf(await r.arrayBuffer()), breath = breathField(file.rest), bones = await boneBodies({ ...host, data: file, index: boneIndex, breath, palette })
  return Object.assign(bones, {breath})
}

/** Brain, lungs, heart, liver, stomach and bowel: simple closed shapes of our own (scripts/layers/organs.py). */
export const HAS_ORGANS = !!ANA_FILES['ana-organs.bin']
export const HAS_BODY_MUSCLES = !!ANA_FILES['ana-body-muscles.bin']
/** Organs, and with muscles: true also muscles, tendons and fascia; all use the same world palette. */
export async function createBodyMuscles(host, { muscles = true, breath = null, tissue, palette, handRest, copyMuscles } = {}) {
  const load = async (name) => { const r = await fetch(ANA_FILES[name]); if (!r.ok) throw Error('The muscles or the organs did not load.'); return muscleBodies({ ...host, breath, data: await readHeadSdf(await r.arrayBuffer()) }) }
  const bodies = muscles ? await load('ana-body-muscles.bin') : null, organs = HAS_ORGANS ? await load('ana-organs.bin') : null, all = [bodies, organs].filter(Boolean)
  await Promise.all([bodies?.joinSkin(), bodies?.mendCells()]); let fleshy = false
  // Keep the lattice indexing stable for the soft-body solve. Replace
  // only the old hand sheets in both render passes, including shadows.
  let palms, spread=0, selection=null
  function show(names) {
    selection=names
    if(!bodies)return
    const chosen=names ?? bodies.groups.map(g=>g.name)
    bodies.show(palms ? chosen.filter(name=>name!=='hand') : chosen)
  }
  const hands=on=>palms && on.musclehand>0 && (!selection || selection.includes('hand'))
  return {
    ...(bodies ?? organs), organs, tissue, place: (bodies ?? organs).update,
    show,
    close() { palms?.close() },
    explode(amount) { spread=amount; palms?.explode(amount); for (const b of all) b.explode(amount) },
    /** dt: s since the last picture. figure: the matrices of the figure, for the size and for the skin that holds the muscles. air: as for the bones. on: clearOf(); muscles that nobody sees are not moved. */
    update(dt, figure, air = 0, on = null, surfacePose = null) {
      fleshy = !!bodies && (!on || on.sinew > 0 || LAYER_PARTS.some((p) => p.parent === 'muscles' && on[p.id] > 0))
      const M = tissue ? null : palette.initial()
      for (const b of all) if (b !== bodies || fleshy) b.update(M, tissue?.lattice, air)
      if (fleshy) bodies.figure(figure, air, surfacePose)
    },
    /** Before the passes: the muscles stay under the skin of the pose, and cells that a movement turned over are put right. */
    settle(cmd) { if (fleshy) { bodies.settle(cmd); palms?.update(cmd) } },
    async paintWith(o) {
      const [next]=await Promise.all([
        bodies && handRest && copyMuscles && createPalms(host,palette,handRest,copyMuscles,o),
        ...all.map(b=>b.paintWith(o)),
      ])
      palms?.close()
      palms=next || null
      palms?.explode(spread)
      show(selection)
    },
    renderLayered(pass, on, table) { for (const b of all) b.renderLayered(pass, on, table); if(hands(on))palms.draw(pass,table) },
    shadow(pass, on) { for (const b of all) b.shadow(pass, on); if(hands(on))palms.shadow(pass) },
  }
}
