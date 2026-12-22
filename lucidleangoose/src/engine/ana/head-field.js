// The head and neck of Ana as a signed distance field in place of the mesh of her face: a proof (docs/one-platform.md, "Ana becomes a signed distance field").
// On with ana.layers.set('field', 1). Bake: scripts/layers/head-sdf.mjs. Drawing: ../characters/skin-shell.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { layerRig } from '../characters/layer-rig.js'
import { headField, readHeadSdf } from '../characters/skin-shell.js'

/** host: { device, format, asset, light }. person: person.js. joints: the rest joints. */
const file = ANA_FILES['ana-head-sdf.bin']
export async function createHeadField(host, person, joints) {
  const r = await fetch(file); if (!r.ok) throw Error('The distance field of the head did not load.')
  const data = await readHeadSdf(await r.arrayBuffer()), rest = person.face.rest
  // The bricks belong to one shape of the face. After a change of the face the bake must run again.
  let far = 0; for (let i = 0; i < data.a.base.length; i++) far = Math.max(far, Math.abs(data.a.base[i] - rest[i]))
  if (far > 0.0005) throw Error('The distance field is of an older face (' + (1000 * far).toFixed(1) + ' mm away): run scripts/layers/head-sdf.mjs')
  const field = await headField({ ...host, person: person.surface, data }), rig = layerRig(data.rest, joints), jaw = new Float32Array(12)
  return {
    ...field, render: (pass) => field.render(pass), get shows() { return field.shows },
    update() {
      const m = person.surface.jaw, e = m.elements ?? m
      for (let q = 0; q < 3; q++) for (let c = 0; c < 4; c++) jaw[4 * q + c] = e[4 * c + q]
      field.update(rig(person.matrices), jaw)
    },
  }
}
