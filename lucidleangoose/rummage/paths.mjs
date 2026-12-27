// Reuse the WebGPU model table, including mirrored SDF attachment sites.
import { writeFileSync } from 'node:fs'
import { person } from '../src/engine/characters/muscle-body/model.js'
import { createNetwork, SWEEPS } from '../src/engine/characters/muscle-body/paths.js'
import { packPaths } from '../src/engine/characters/muscle-body/paths-gpu.js'
const model = person(), network = createNetwork(model)
const data = packPaths({ model, network })
const rows = network.paths.map((_, i) => '[' + Array.from(data.slice(i*28, i*28+28), x => x.toExponential()).join(',') + ']')
writeFileSync(process.argv[2], `const SWEEPS: usize = ${SWEEPS};
const TABLE: [[f64; 28]; N] = [${rows.join(',\n')}];\n`)
