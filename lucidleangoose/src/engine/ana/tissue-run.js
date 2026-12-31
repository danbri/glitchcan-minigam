import { slidingSupports } from '../characters/tissue-glide.js'
import { forearmFibres } from './forearm-fibres.js'
import { trunkFibres } from './trunk-fibres.js'
import { tissueChain, tissueSetup } from '../characters/tissue.js'
import { createTissueGpu } from '../characters/tissue-gpu.js'
import { createTissueLattice } from '../characters/tissue-lattice.js'
import { COUNT } from '../characters/layer-rig.js'

// The incoming wave proposal and recruitment buffers have already been
// written by their GPU producers. This interval is also replayable in tests.
export function advanceTissueBulk(solver, dt, recruitment, field) {
  const t = Math.min(.1, dt)
  const steps = Math.min(6, Math.max(1, Math.round(t * 60)))
  for (let i = 0; i < steps; i++) solver.step(t / steps, null, 2, recruitment, field, steps - i)
  return steps
}

// Both solvers must use the same rest geometry and recruitment order.
export function tissueMaterial(file, linkRest, { forearms = true } = {}) {
  const setup = tissueSetup(file, COUNT)
  if (linkRest) setup.tables = trunkFibres(file, setup.tables, linkRest)
  if (linkRest && forearms) setup.tables = forearmFibres(file, setup.tables, linkRest)
  setup.tables.glide=slidingSupports(setup.tables)
  return setup
}

// One SDF-derived volume per actor. First the elastic wave pass writes
// relative displacements into field. The bulk solve checks that proposal
// and publishes the accepted deformation before any layer samples it.
export async function createTissueRun(device, file, field, recruitment, palette, joints, setup) {
  if(recruitment.size!==4*setup.tables.muscles)throw Error('Unexpected bulk recruitment width')
  const solver = await createTissueGpu(device, setup.tables, setup.values)
  const start = await solver.starting(palette.unit, tissueChain(file, COUNT, setup.index, joints))
  const lattice = await createTissueLattice(device, file, setup.tables, solver, 0, palette.world, field)
  let stats = null
  return {
    lattice, solver, families:setup.tables.families, get stats() { return stats },
    check: () => solver.check(),
    close() { start.destroy(); lattice.destroy(); solver.destroy() },
    update(dt, first) {
      if (first) { start.reset(); stats = null }
      // Settle once per restart. Changing visibility must never change
      // the physical state. Reproject only if the palette was redrawn.
      // Submit the entire rest-to-pose continuation against one snapshot.
      // Spreading its eight submissions across live frames left a fast arm
      // seven frames ahead of its attachment at the first bulk solve.
      const advance = dt > 0
      if (advance && !stats) {
        while (!start.advance()) { /* bounded GPU submissions, no readback */ }
      }
      lattice.pose(null, !!stats || advance, advance)
      if (advance) {
        const steps = advanceTissueBulk(solver, dt, recruitment, field)
        stats = { steps, frames: (stats?.frames ?? 0) + 1 }
      }
      lattice.follow()
    },
  }
}
