// Diagnostic on all 72 Turn and follow cases. No game settings change.
// node scripts/ape-transfer.mjs > docs/studies/05-figures/ape-transfer.json
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { hull, minJerk, polygonCentre } from '../src/engine/characters/whole-body.js'
import { aims } from './ape-grip.mjs'
import { bodyFor, choices } from './ape-swing.mjs'
import { stopTrial } from './ape-stop.mjs'

// A temporary lean offsets the jump in the balance target when a reach
// removes one hand from the planned support. Keep the ordinary reach gate.
function blend(wb, name, seconds) {
  const mid = holds => polygonCentre(hull(holds.map(h => [h[0],h[2]])))
  const holds = wb.goals.holds
  const from = mid(Object.values(holds))
  const to = mid(Object.keys(holds).filter(n => n !== name).map(n => holds[n]))
  const advance = wb.step
  let n = 0
  wb.step = (dt,options) => {
    const lean = wb.goals.lean, x = lean[0], z = lean[1]
    const remaining = 1 - minJerk(++n * dt / seconds)
    lean[0] += (from[0] - to[0] - x) * remaining
    lean[1] += (from[1] - to[1] - z) * remaining
    const state = advance(dt,options)
    lean[0] = x
    lean[1] = z
    return state
  }
}

export function transfer({ top, phase, side, hz }, seconds = 0) {
  const name = side > 0 ? 'foreL' : 'foreR'
  const other = side > 0 ? 'foreR' : 'foreL'
  let step = 0, go = null, free = null, both = null, doubleLoss = 0
  const result = stopTrial({ top, phase, side, hz, method:'short', base:bodyFor('ease'), lead:choices.ease.lead,
    aim:aims.track,
    beforeReach({ wb }) { if (seconds > 0) blend(wb, name, seconds) },
    observe({ sim, wb, loaded }, part) {
      if (part !== 'reach') return
      if (wb.state.going[name]) go ??= step
      if (!loaded(sim.limb(name))) {
        free ??= step
        if (!loaded(sim.limb(other))) {
          both ??= step
          doubleLoss++
        }
      }
      step++
    }
  })
  const { transfer, trial, ok } = result
  return { go, free, both, doubleLoss, bad:trial.phases.reach.bad, low:transfer.low, held:trial.held, ok }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const rows = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-grip.json',import.meta.url)))
  const results = rows.filter(r => r.id === 'track').map(r => {
    const { top, phase, side, hz } = r
    const start = transfer(r), ramp = transfer(r, .30)
    if (start.ok !== r.ok || start.bad !== r.bad[0] || start.low !== r.low || start.held !== r.held ||
      ramp.low !== start.low) throw Error('Changed control or braking transfer')
    return { top, phase, side, hz, start, ramp }
  })
  console.log(JSON.stringify(results))
}
