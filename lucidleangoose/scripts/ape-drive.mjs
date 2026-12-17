// node scripts/ape-drive.mjs > docs/studies/05-figures/ape-drive.json
// Compare the motor law on the same body and at the same controller rates.
import { pathToFileURL } from 'node:url'
import { hipBody } from './ape-levers.mjs'
import { balanceTrial, other } from './ape-balance.mjs'
import { apePace } from '../src/worlds/crumb-ape-body.js'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'

export const variants = {
  fixed: { label: 'Original drive' },
  short: { label: 'Fixed 40 mm', fixed: .04 },
  knee: { label: 'Knee only', knee: .04 },
  wrist: { label: 'Wrists only', wrist: true },
  together: { label: 'Knee and wrists', knee: .04, wrist: true },
  lower: { label: 'Lower attachment', knee: .04, lower: true, wrist: true },
  wider: { label: 'Larger knee guide', knee: .055, lower: true },
  refit: { label: 'Larger guide and wrists', knee: .055, lower: true, wrist: true }
}
export const rates = [60, 72, 90]
export const speeds = [0, .8, 1.1, 1.5, 1.9, 2.45, 3.1]
export function driveBody(id) {
  if (!Object.hasOwn(variants, id)) throw Error('Unknown drive')
  const v = variants[id], b = hipBody('flexor')
  for (const m of b.muscles) {
    if (/^vas[LR]$/.test(m.name)) {
      if (v.fixed) m.r = v.fixed
      if (v.lower) m.insertion.t = .1
      if (v.knee) m.wrapRadius = v.knee
    }
    if (v.wrist && /^(ffl|fex)[LR]$/.test(m.name)) m.wrapRadius = m.r
  }
  return b
}

function muscles(sim) {
  const chosen = sim.muscles.filter(m => /^(ffl|fex|vas)[LR]$/.test(m.name))
  if (chosen.length !== 6) throw Error('Expected both knees and both wrist pairs')
  return chosen
}
function effort(group) {
  let sum = 0
  for (const m of group) {
    if (!(m.arm * m.sign > 0 && m.lnorm > 0 && Number.isFinite(m.force))) throw Error(m.name + ' drive failed')
    sum += m.a ** 2
  }
  return sum / group.length
}
function limitedTargets(group) {
  let n = 0
  for (const {route} of group) if (route &&
    (route.target < route.path.minAngle || route.target > route.path.maxAngle)) n++
  return n
}

export function walk(id, speed, hz) {
  const body = driveBody(id)
  const sim = createCrumbleC({ body })
  const group = muscles(sim)
  if (speed) apePace(body.gait, speed)
  let samples = 0, beyond = 0, low = 0, total = 0, peak = 0, sum = 0, limited = 0
  let minY = Infinity, maxY = -Infinity, maxExcess = 0
  const weight = body.trunk.mass * 9.81
  // Keep the two seconds of gait onset out of the three-second sample.
  let warmLimits = 0
  sim.solve.onContactStep = () => { warmLimits += limitedTargets(group) }
  for (let i = 0; i < 2 * hz; i++) sim.step(1 / hz, { speed })
  sim.solve.onContactStep = () => {
    samples++
    sum += effort(group)
    limited += limitedTargets(group)
    let load = 0
    for (const l of sim.limbs) {
      if (l.contact) load += l.force[1] / weight
      if (!l.fore) continue
      const j = l.joints[2], excess = Math.max(0, j.lo - j.angle, j.angle - j.hi)
      if (excess > 0) beyond++
      maxExcess = Math.max(maxExcess, excess)
    }
    if (load < .02) low++
    total += load
    peak = Math.max(peak, load)
    minY = Math.min(minY, sim.trunk.y)
    maxY = Math.max(maxY, sim.trunk.y)
  }
  for (let i = 0; i < 3 * hz; i++) sim.step(1 / hz, { speed })
  if (samples !== 2160) throw Error('Unexpected contact clock')
  return { id, speed, hz, samples, beyond, maxExcess, low, limited, warmLimits, meanBW: total/samples, peakBW: peak,
    minY, maxY, rms: Math.sqrt(sum/samples) }
}

// Record only the 72 Hz left reach. Each frame is the position before
// integration at the start of a 1/30 s interval. Force bins in balanceTrial
// instead retain the minimum over each 1/60 s interval.
export function pose({sim, parcel}) {
  const row = []
  function point(p) { for (const x of p) row.push(Math.round(x * 1000)) }
  for (const name of ['hindR','foreR','hindL','foreL']) {
    const l = sim.limb(name)
    for (const p of l.points) point(sim.trunkPoint(p))
    point(l.end)
  }
  point(sim.headFrame.origin)
  point(sim.headPoint([0,0,.16]))
  if (parcel) point(parcel.position)
  return row
}
// Position of the left knee tendon. Sample the two straight sections at
// their ends and the part on the cylindrical guide at equal arc lengths.
function kneePath(sim, m) {
  const path = m.route.path, j = m.j
  const { enter, exit, arc } = path.solve(j.angle)
  const line = []
  for (let i = 0; i <= 8; i++) {
    const t = !arc ? i / 8 : i === 0 ? 0 : i === 8 ? 1 : enter + (i - 1) * (exit - enter) / 6
    const off = path.point(t, [0, 0, 0])
    off[0] *= j.limb.side
    for (const v of sim.segmentPoint(j.limb.name, j.k - 1, 1, off)) line.push(Math.round(v * 1000))
  }
  return line
}
export function lift(id, side, hz, settleHz = hz, goal) {
  const base = driveBody(id)
  let group, sum = 0, count = 0, first = null, commandLimits = 0
  const trace = !goal && side === 1 && hz === 72 && settleHz === hz
  const poses = trace ? [] : undefined
  const path = trace && variants[id].knee ? [] : undefined
  const loss = trace ? Array(420).fill(0) : undefined
  const r = balanceTrial({ base, side, hz, settleHz, method: 'grounded', trace, goal }, (a, phase) => {
    group ??= muscles(a.sim)
    commandLimits += limitedTargets(group)
    sum += effort(group)
    if (trace && count % 24 === 0) {
      poses.push(pose(a))
      path?.push(kneePath(a.sim, group.find(m => m.name === 'vasL')))
    }
    const brace = a.sim.limb(side > 0 ? 'foreR' : 'foreL')
    if ((phase !== 'reach' || !a.loaded(a.sim.limb(a.name))) && !a.loaded(brace)) {
      first ??= count
      if (trace) loss[Math.floor(count / 12)]++
    }
    count++
  })
  if (count !== r.samples || (trace && poses.length !== 210)) throw Error('Unexpected hold clock')
  const { pass, minN, low, missing, zero, longest, peakPad, initialPad, held, limited, minMargin, force } = r
  return { id, side, hz, settleHz, goal, pass, minN, low, missing, zero, longest, first, commandLimits,
    peakPad, initialPad, held, limited, minMargin, bad: [r.phases.reach.bad, r.bad, r.phases.release.bad],
    rms: Math.sqrt(sum/count), force, poses, loss, path }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const walks = [], lifts = [], checks = []
  for (const id of Object.keys(variants)) {
    for (const hz of rates) {
      for (const speed of speeds) walks.push(walk(id, speed, hz))
      for (const side of [-1, 1]) {
        for (const settleHz of rates) lifts.push(lift(id, side, hz, settleHz))
        if (['fixed', 'wrist', 'refit'].includes(id))
          for (const goal of other) checks.push(lift(id, side, hz, hz, goal))
      }
    }
    console.error('Completed', id, walks.length, lifts.length, checks.length)
  }
  console.log(JSON.stringify({ variants, rates, speeds, walks, lifts, checks }, (key, x) => {
    if (typeof x !== 'number') return x
    if (!Number.isFinite(x)) throw Error('Not finite at ' + key)
    return +x.toFixed(8)
  }))
}
