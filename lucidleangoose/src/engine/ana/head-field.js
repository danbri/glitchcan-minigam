// The head and neck of Ana as a signed distance field in place of the mesh of her face: a proof (docs/one-platform.md, "Ana becomes a signed distance field").
// On with ana.layers.set('field', 1). Bake: scripts/layers/head-sdf.mjs. Drawing: ../characters/skin-shell.js. Record: docs/people-body/body-sdf.md.
import { createFacialFibres } from './facial-fibres.js'
import { ANA_FILES } from './files.js'
import { headField, readHeadSdf } from '../characters/skin-shell.js'

const load = async (name) => {
  if (!ANA_FILES[name]) return null
  const r = await fetch(ANA_FILES[name]); if (!r.ok) throw Error('The distance field of the head did not load.')
  return readHeadSdf(await r.arrayBuffer())
}
// The cranial and cervical fields use the same world palette as the torso.
export async function createHeadField(host, person, palette) {
  const [skin, bones] = await Promise.all([load('ana-head-skin.bin'), load('ana-head-bones.bin')]), rest = person.face.rest
  if (!skin) throw Error('No data for the skin of the head')
  // The bricks belong to one shape of the face. After a change of the face the bake must run again.
  let far = 0; for (let i = 0; i < skin.a.base.length; i++) far = Math.max(far, Math.abs(skin.a.base[i] - rest[i]))
  if (far > 0.0005) throw Error('The distance field is of an older face (' + (1000 * far).toFixed(1) + ' mm away): run scripts/layers/head-sdf.mjs')
  const data = { ...skin, bodies: [...skin.bodies, ...(bones?.bodies ?? [])] }
  const field = await headField({ ...host, person: person.surface, data, palette })
  const {paintWith,renderLayered,close,explode}=field
  let fibres, spread=0
  return Object.assign(field, {
    bones: !!bones,
    async paintWith(table) {
      const [bands]=await Promise.all([
        createFacialFibres(host,person,palette,table),paintWith(table)
      ])
      fibres=bands
    },
    explode(value){spread=value;explode(value)},
    renderLayered(pass,on,table){
      renderLayered(pass,on,table)
      if(on.muscles)fibres?.draw(pass,table,spread)
    },
    close(){fibres?.close();close()}
  })
}
