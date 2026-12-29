// Reuse the WebGPU model table, including mirrored SDF attachment sites.
import { writeFileSync } from 'node:fs'
import { person } from '../src/engine/characters/muscle-body/model.js'
import { articulatedPaths, createNetwork, SWEEPS } from '../src/engine/characters/muscle-body/paths.js'
import { packTable } from '../src/engine/characters/muscle-body/paths-gpu.js'
const model = person()
const network = process.env.CARGO_FEATURE_HANDS ? { paths: articulatedPaths(model) } : createNetwork(model)
const data = packTable({ model, network })
// Trunk origins stay on the ribs and sternum as the socket elevates.
// Mark the first straight section only. The other shoulder origins are
// local to the moving clavicle and scapula.
if (process.env.CARGO_FEATURE_HANDS) network.paths.forEach((path,i) => {
  if (!['ribs','sternum'].includes(path.points[0].id)) return
  const s = path.segments[0]
  if (s.first !== 3 && s.first !== 13) return
  if (s.wrap || s.guide) throw Error('Expected a straight trunk to arm section')
  data[28*i+15] = -3
})
const rows = network.paths.map((_, i) => '[' + Array.from(data.slice(i*28, i*28+28), x => x.toExponential()).join(',') + ']')
writeFileSync(process.argv[2], `pub const N: usize = ${rows.length};
const SWEEPS: usize = ${SWEEPS};
const TABLE: [[f64; 28]; N] = [${rows.join(',\n')}];\n`)
