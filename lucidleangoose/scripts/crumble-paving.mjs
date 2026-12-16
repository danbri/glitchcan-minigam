// node scripts/crumble-paving.mjs [other lucidleangoose checkout] [--fine] [--edges]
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
  const e = m.elements
  const width = Math.hypot(e[0], e[2]), depth = Math.hypot(e[8], e[10])
  return { id, y: e[13], width, depth, inverse: m.invert() }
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

// Compare the solver's round end with a finite horizontal panel. An edge
// can lift the sphere even if the centre is outside the panel. Distances
// in local panel coordinates must be converted back to metres first.
function padSupport(x, z, roadY, radius) {
  let height = 0, centre = false
  for (const slab of slabs) {
    if (slab.y <= roadY) continue
    q.set(x, slab.y, z).applyMatrix4(slab.inverse)
    const a = Math.max(0, Math.abs(q.x) - 0.5) * slab.width
    const b = Math.max(0, Math.abs(q.z) - 0.5) * slab.depth
    const d2 = a * a + b * b
    if (d2 > radius * radius) continue
    const lift = slab.y - roadY - radius + Math.sqrt(radius * radius - d2)
    if (lift > height) {
      height = lift
      centre = d2 === 0
    }
  }
  return { height, centre }
}

function edgeWindow(sim) {
  return sim.limbs.map(l => ({ limb: l.name, radiusM: l.radius, loaded: 0, centre: 0, edge: 0,
    clear: 0, firstEdge: null, firstClear: null, minEdgeMm: null, maxEdgeMm: null }))
}

function measureEdges(actor, rows, c, s, frame) {
  for (const row of rows) {
    const l = actor.sim.limb(row.limb)
    if (!(l.force[1] > 0)) continue
    row.loaded++
    const x = actor.position.x + c * l.end[0] + s * l.end[2]
    const z = actor.position.z - s * l.end[0] + c * l.end[2]
    const { height, centre } = padSupport(x, z, actor.position.y, l.radius)
    if (centre) row.centre++
    else if (height > 0) {
      row.edge++
      row.firstEdge ??= frame
      const mm = round(height * 1000)
      row.minEdgeMm = Math.min(row.minEdgeMm ?? Infinity, mm)
      row.maxEdgeMm = Math.max(row.maxEdgeMm ?? 0, mm)
    } else {
      row.clear++
      row.firstClear ??= frame
    }
  }
}

const world = new World()
try {
  startCrumble(world, doc, undefined, { companion: false })
  const actor = world.crumble, sim = actor.sim, field = compileField(doc), channels = {}
  const hands = ['L', 'R'].map(side => ({ side, loaded: 0, hits: [], limb: sim.limb('fore' + side),
    group: field.groups.find(g => g.shapes.some(s => s.id === 'kn2' + side)) }))
  const hz = 60, seconds = 9.5
  const edges = process.argv.includes('--edges')
  const windows = []
  let rows = edges && edgeWindow(sim)
  for (let frame = 1; frame <= hz * (edges ? 60 : seconds); frame++) {
    world.step(1 / hz)
    const c = Math.cos(actor.yaw), s = Math.sin(actor.yaw)
    if (edges) {
      measureEdges(actor, rows, c, s, frame)
      if (frame === hz * seconds || frame === hz * 21 || frame === hz * 60) {
        windows.push({ throughFrame: frame, routeM: round(actor.distance), rows })
        rows = edgeWindow(sim)
      }
      continue
    }
    field.update(crumbleChannels(sim, channels, doc.physics.channels.shapes))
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
  const slabCount = slabs.length
  const report = edges ? { hz, slabCount, windows }
    : { hz, seconds, slabCount, gridM: grid.map(g => g[0]), hands: hands.map(describe) }
  console.log(JSON.stringify(report, null, 2))
} finally {
  world.dispose()
}
