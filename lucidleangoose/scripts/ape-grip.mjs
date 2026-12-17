// node scripts/ape-grip.mjs > docs/studies/05-figures/ape-grip.json
import { pathToFileURL } from 'node:url'
import { bodyFor, choices } from './ape-swing.mjs'
import { rates } from './ape-drive.mjs'
import { stopTrial } from './ape-stop.mjs'
import { hull, supportMargin } from '../src/engine/characters/whole-body.js'

export const aims = {
  free: {},
  wrist: { wrist: .55 },
  fine: { wrist: .55, fine: true },
  track: { wrist: .55, track: true }
}

export function lift(id, top, phase, hz, side) {
  if (!Object.hasOwn(aims, id)) throw Error('Unknown arm task')
  const trace = top === 1.5 && phase === .75 && hz === 60 && side === -1 ? [] : undefined
  const work = { commands: 0, iterations: 0, reused: 0 }
  let last, close, step = 0, first, previous
  function onAim(ik) {
    work.commands++
    work.iterations += ik.iterations
    if (ik.reused) work.reused++
    last = ik
  }
  function observe(a, part) {
    const { sim, wb, name, parcel, load, loaded } = a
    const hand = sim.limb(name)
    // Force, limb geometry and load.position are sampled before integration.
    // The parcel has just advanced one substep, so keep its starting centre.
    if (trace) {
      previous ??= parcel.position.slice()
      if (!(step % 24)) {
        const points = [...hand.points.map(p => sim.trunkPoint(p)), load.position, previous]
        trace.push([...points.flat().map(x => Math.round(x * 1000)), Math.round(parcel.forceN), parcel.state])
      }
      for (let i = 0; i < 3; i++) previous[i] = parcel.position[i]
    }
    step++
    const keep = () => {
      const c = wb.centreOfMass()
      const pads = sim.limbs.filter(l => l !== hand && loaded(l)).map(l => [l.end[0], l.end[2]])
      return { pads: pads.length, actual: supportMargin(hull(pads), [c[0], c[2]]), planned: wb.state.margin }
    }
    if (!first && !loaded(hand)) first = keep()
    if (!close && part === 'loaded') {
      const target = [side * .27, .8, .88]
      close = { ...keep(), result: parcel.state, gap: load.position.map((x,i) => x - target[i]),
        actualQ: hand.joints.map(j => j.angle), requestedQ: hand.joints.map(j => last.angles[j.name]),
        ikError: last.error, bodyZ: sim.trunk.z, command: wb.goals.reach[name].point.slice() }
    }
  }
  const r = stopTrial({ method: 'short', base: bodyFor('ease'), lead: choices.ease.lead,
    hz, side, phase, top, aim: { ...aims[id], onAim }, observe })
  const { actualPhase, heelOffset, delay, ready, trial, ok, transfer } = r
  const { held, initialPad, peakPad, peak, limited, minMargin, pass } = trial
  return { id, top, phase, hz, side, actualPhase, heelOffset, delay, ready, low: transfer.low, work, first, close,
    held, initialPad, peakPad, peak, limited, minMargin, bad: [trial.phases.reach.bad, trial.bad, trial.phases.release.bad],
    pass, ok, trace }
}

export function cases(id) {
  const rows = []
  const speeds = ['free','track'].includes(id) ? [1.5, 1.9, 1.3, 1.7] : [1.5, 1.9]
  for (const top of speeds) {
    const offsets = top === 1.5 ? [0,.25,.5,.75] : top === 1.9 ? [.125,.375,.625,.875] : [.0625,.5625]
    for (const hz of rates) for (const side of [-1,1]) for (const phase of offsets) {
      rows.push(lift(id, top, phase, hz, side))
    }
    console.error('Completed', id, top, rows.length)
  }
  return rows
}
export const encode = rows => JSON.stringify(rows, (_,v) => typeof v === 'number' ? +v.toFixed(8) : v)
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  console.log(encode(Object.keys(aims).flatMap(cases)))
}
