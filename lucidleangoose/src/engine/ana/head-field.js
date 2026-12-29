// The head and neck of Ana as a signed distance field in place of the mesh of her face: a proof (docs/one-platform.md, "Ana becomes a signed distance field").
// On with ana.layers.set('field', 1). Bake: scripts/layers/head-sdf.mjs. Drawing: ../characters/skin-shell.js. Record: docs/people-body/body-sdf.md.
import { ANA_FILES } from './files.js'
import { headField, readHeadSdf } from '../characters/skin-shell.js'

const load = async (name) => {
  if (!ANA_FILES[name]) return null
  const r = await fetch(ANA_FILES[name]); if (!r.ok) throw Error('The distance field of the head did not load.')
  return readHeadSdf(await r.arrayBuffer())
}
// The solver has one joint between chest and head. Each neck bone, from above, takes this share of the head and the rest of the chest: a simple rule, not a measured one.
// The general model bends too much here: C5 to C7 stood 2 to 3 cm in front of T1 and filled the place of larynx and windpipe. BACK: how far each bone of the neck goes back at rest, m (docs/voice-muscles-20261229.md).
const BACK = [0, 0, 0.003, 0.007, 0.0125, 0.019, 0.024]
const SHARE = [0.93, 0.8, 0.65, 0.5, 0.36, 0.22, 0.1], CHEST = 1, HEAD = 16, OWN = 110
function neckRig(middle) {
  const out = new Float32Array(12 * (OWN + middle.length))
  return (M) => {
    out.set(M.subarray(0, 12 * OWN))
    middle.forEach((c, i) => {
      const s = SHARE[i], a = M.subarray(12 * CHEST, 12 * CHEST + 12), b = M.subarray(12 * HEAD, 12 * HEAD + 12), m = Array.from(a, (v, k) => v + s * (b[k] - v)), size = Math.hypot(a[0], a[4], a[8]), axis = (k) => [m[k], m[4 + k], m[8 + k]]
      const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l) }, x = unit(axis(0)), y0 = axis(1), d = x.reduce((q, v, k) => q + v * y0[k], 0), y = unit(y0.map((v, k) => v - d * x[k])), z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
      for (let q = 0; q < 3; q++) { const at = m[4 * q] * (c[0] - BACK[i]) + m[4 * q + 1] * c[1] + m[4 * q + 2] * c[2] + m[4 * q + 3], R = [x[q] * size, y[q] * size, z[q] * size]; out.set([...R, at - R[0] * c[0] - R[1] * c[1] - R[2] * c[2]], 12 * (OWN + i) + 4 * q) }
    })
    return out
  }
}
/** host: { device, format, asset, light }. person: person.js. joints: the rest joints. The skin is one file; the bones are another file, which can be absent. */
export async function createHeadField(host, person, joints) {
  const [skin, bones] = await Promise.all([load('ana-head-skin.bin'), load('ana-head-bones.bin')]), rest = person.face.rest
  if (!skin) throw Error('No data for the skin of the head')
  // The bricks belong to one shape of the face. After a change of the face the bake must run again.
  let far = 0; for (let i = 0; i < skin.a.base.length; i++) far = Math.max(far, Math.abs(skin.a.base[i] - rest[i]))
  if (far > 0.0005) throw Error('The distance field is of an older face (' + (1000 * far).toFixed(1) + ' mm away): run scripts/layers/head-sdf.mjs')
  bones?.bodies.forEach((b) => { if (b.name.startsWith('neck ')) b.matrix = OWN + +b.name.slice(5) - 1 })
  const data = { ...skin, bodies: [...skin.bodies, ...(bones?.bodies ?? [])] }
  const field = await headField({ ...host, person: person.surface, data }), rig = bones && neckRig(bones.neck), jaw = new Float32Array(12)
  return Object.assign(field, {
    bones: !!bones, move: field.update,
    update() {
      const m = person.surface.jaw, e = m.elements ?? m
      for (let q = 0; q < 3; q++) for (let c = 0; c < 4; c++) jaw[4 * q + c] = e[4 * c + q]
      field.move(rig ? rig(person.matrices) : person.matrices, jaw)
    },
  })
}
