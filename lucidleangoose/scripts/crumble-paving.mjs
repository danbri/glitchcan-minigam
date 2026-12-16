// node scripts/crumble-paving.mjs [other lucidleangoose checkout] [--fine]
// A street check independent of the controller's idea of where the ground is.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { surface, grid } from './crumble-contact.mjs'

const other = process.argv.slice(2).find(a => !a.startsWith('--'))
const root = other ? pathToFileURL(resolve(other) + '/') : new URL('../', import.meta.url)
const load = path => import(new URL(path, root))
const data = path => import(new URL(path, root), { with: { type: 'json' } }).then(m => m.default)
const { World } = await load('src/engine/world.js')
const { startCrumble } = await load('src/worlds/crumble.js')
const { crumbleChannels } = await load('src/worlds/crumble-c-body.js')
const { compileField } = await load('src/engine/field-program.js')
const { wharfDetail } = await load('src/worlds/wharf-detail.js')
const doc = await data('public/wildlife/crumble.json')
const district = wharfDetail(await data('public/london/map.json'))
const mesh = district.getObjectByName('Granite paving')
if (!mesh?.isInstancedMesh) throw Error('Expected instanced granite in the street scene')

// Both the instance transforms and actor positions are in metres, before
// London's common view scale. The mesh is a horizontal unit square.
mesh.updateWorldMatrix(true, false)
const slabs = Array.from({ length: mesh.count }, (_, id) => {
  const m = mesh.matrix.clone()
  mesh.getMatrixAt(id, m)
  m.premultiply(mesh.matrixWorld)
  return { id, y: m.elements[13], inverse: m.invert() }
})
const q = mesh.position.clone()
function granite(x, z) {
  let top
  for (const slab of slabs) {
    q.set(x, slab.y, z).applyMatrix4(slab.inverse)
    if (Math.abs(q.x) <= 0.5 && Math.abs(q.z) <= 0.5 && (!top || slab.y > top.y)) top = slab
  }
  return top
}

const round = n => +n.toFixed(3)
function describe({ side, loaded, hits }) {
  if (!hits.length) throw Error('No loaded hand over granite on side ' + side)
  const sorted = hits.sort((a, b) => a.gapMm - b.gapMm)
  const example = ({ frame, id, x, z, y, gapMm }) =>
    ({ frame, slab: id, x: round(x), z: round(z), pavingY: round(y), gapMm: round(gapMm) })
  return { side, loaded, overGranite: hits.length, slabs: new Set(hits.map(h => h.id)).size,
    meanAbsMm: round(hits.reduce((s, h) => s + Math.abs(h.gapMm), 0) / hits.length),
    lowest: example(sorted[0]), highest: example(sorted.at(-1)) }
}

const world = new World()
try {
  startCrumble(world, doc, undefined, { companion: false })
  const actor = world.crumble, sim = actor.sim, field = compileField(doc), channels = {}
  const hands = ['L', 'R'].map(side => ({ side, loaded: 0, hits: [], limb: sim.limb('fore' + side),
    group: field.groups.find(g => g.shapes.some(s => s.id === 'kn2' + side)) }))
  const hz = 60, seconds = 9.5
  for (let frame = 1; frame <= hz * seconds; frame++) {
    world.step(1 / hz)
    field.update(crumbleChannels(sim, channels, doc.physics.channels.shapes))
    const c = Math.cos(actor.yaw), s = Math.sin(actor.yaw)
    for (const h of hands) {
      if (!(h.limb.force[1] > 0)) continue
      h.loaded++
      const p = surface(h.group, h.limb)
      const x = actor.position.x + c * p.x + s * p.z
      const z = actor.position.z - s * p.x + c * p.z
      const slab = granite(x, z)
      // A miss tells us nothing about other surfaces (kerb, bed or asphalt).
      if (!slab) continue
      const gapMm = 1000 * (actor.position.y + h.limb.support + p.gap - slab.y)
      h.hits.push({ frame, x, z, id: slab.id, y: slab.y, gapMm })
    }
  }
  console.log(JSON.stringify({ hz, seconds, slabCount: slabs.length, gridM: grid.map(g => g[0]),
    hands: hands.map(describe) }, null, 2))
} finally {
  world.dispose()
}
