// From a stopped belt to a lift. Run from lucidleangoose.
// node scripts/ape-handover.mjs > docs/studies/05-figures/ape-handover.json
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { stopTrial } from './ape-stop.mjs'
import { bodyFor, choices } from './ape-swing.mjs'
import { aims } from './ape-grip.mjs'
import { crumbleChannels } from '../src/worlds/crumble-c-body.js'

const root = new URL('../docs/studies/05-figures/', import.meta.url)
export const variants = {
  original: {},
  still: { quiet: .1 },
  ease: { ramp: .16 },
  both: { quiet: .1, ramp: .16 },
  zero: { quiet: .1, ramp: .16, exact: true }
}

export function handover(id, { top, phase, side, hz }, capture = false) {
  if (!Object.hasOwn(variants, id)) throw Error('Unknown handover')
  const trace = capture ? { poses: [], force: [] } : undefined
  const shapes = capture && JSON.parse(readFileSync(new URL('ape.json', root))).physics.channels.shapes
  let min = Infinity, minimumTick = 0, go = null, free = null, doubleLoss = 0, step = 0
  // Crumb's actual channels go to the same field as the live solver.
  // The weight is suspended until the first loaded tick. Its force and
  // centre are sampled just after the parcel integrator runs.
  function pose(sim, event, tick, parcel) {
    trace.poses.push({ event, tick, channels:crumbleChannels(sim, {}, shapes),
      pads:sim.limbs.map(l => ({ name:l.name, x:l.end[0], z:l.end[2], n:l.force[1] })),
      parcel:parcel ? { centre:parcel.position.slice(), state:parcel.state, force:parcel.forceN } : null })
  }
  const r = stopTrial({ top, phase, side, hz, method:'short', base:bodyFor('ease'), lead:choices.ease.lead,
    aim:aims.track, ...variants[id],
    onTransfer({sim}, tick, bw) {
      if (bw < min) { min = bw; minimumTick = tick }
      if (!trace) return
      if (tick < 216) trace.force.push(sim.limbs.map(l => Math.round(l.force[1])))
      if (tick === 0 || tick === 71) pose(sim, 'stop', tick)
    },
    observe({ sim, name, loaded, wb, parcel }) {
      if (wb.state.going[name]) go ??= step
      if (!loaded(sim.limb(name))) {
        free ??= step
        if (step < 2160 && !loaded(sim.limb(side > 0 ? 'foreR' : 'foreL'))) doubleLoss++
      }
      if (trace && (step === 180 || step === 2160 || step === 3960 || step === 4752)) pose(sim, 'reach', step, parcel)
      step++
    }
  })
  const { actualPhase, delay, ready, transfer, ok, trial } = r
  const { held, initialPad, peakPad, peak, limited, pass } = trial
  return { id, top, phase, hz, side, actualPhase, delay, ready, min, minimumTick, low:transfer.low,
    max:transfer.peakBW, go, free, doubleLoss, bad:[trial.phases.reach.bad, trial.bad, trial.phases.release.bad],
    held, initialPad, peakPad, peak, limited, pass, ok, trace }
}

export function run(id) {
  const cases = JSON.parse(readFileSync(new URL('ape-transfer.json', root)))
  if (id === 'zero') return cases.filter(r => r.top === 1.5 && r.hz === 72).map(r => handover(id, r))
  const compare = id === 'original' || id === 'both'
  if (compare) for (const top of [1.4,1.6,1.8,2]) for (const hz of [60,72,90])
    for (const side of [-1,1]) for (const phase of [3/16,11/16]) cases.push({top,hz,side,phase})
  return cases.map(r => handover(id, r, compare && r.top === 1.5 && r.hz === 72 && r.side === -1 && r.phase === .75))
}
export function encode(data) {
  return JSON.stringify(data, (k,v) => {
    if (typeof v !== 'number') return v
    if (!Number.isFinite(v)) throw Error('Non-finite ' + k)
    return +v.toFixed(8)
  })
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  console.log(encode(Object.keys(variants).flatMap(run)))
