// The head and neck of Ana as a signed distance field in place of the mesh of her face: a proof (docs/one-platform.md, "Ana becomes a signed distance field").
// On with ana.layers.set('field', 1). Bake: scripts/layers/head-sdf.mjs. Drawing: ../characters/skin-shell.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { layerRig } from '../characters/layer-rig.js'
import { headField, readHeadSdf } from '../characters/skin-shell.js'

const load = async (name) => {
  if (!ANA_FILES[name]) return null
  const r = await fetch(ANA_FILES[name]); if (!r.ok) throw Error('The distance field of the head did not load.')
  return readHeadSdf(await r.arrayBuffer())
}
/** host: { device, format, asset, light }. person: person.js. joints: the rest joints. The skin is one file; the bones are another file, which can be absent. */
export async function createHeadField(host, person, joints) {
  const [skin, bones] = await Promise.all([load('ana-head-skin.bin'), load('ana-head-bones.bin')]), rest = person.face.rest
  if (!skin) throw Error('No data for the skin of the head')
  // The bricks belong to one shape of the face. After a change of the face the bake must run again.
  let far = 0; for (let i = 0; i < skin.a.base.length; i++) far = Math.max(far, Math.abs(skin.a.base[i] - rest[i]))
  if (far > 0.0005) throw Error('The distance field is of an older face (' + (1000 * far).toFixed(1) + ' mm away): run scripts/layers/head-sdf.mjs')
  const data = { ...skin, bodies: [...skin.bodies, ...(bones?.bodies ?? [])] }
  const field = await headField({ ...host, person: person.surface, data }), rig = bones && layerRig(bones.rest, joints), jaw = new Float32Array(12)
  return Object.assign(field, {
    bones: !!bones, move: field.update,
    update() {
      const m = person.surface.jaw, e = m.elements ?? m
      for (let q = 0; q < 3; q++) for (let c = 0; c < 4; c++) jaw[4 * q + c] = e[4 * c + q]
      field.move(rig ? rig(person.matrices) : person.matrices, jaw)
    },
  })
}
