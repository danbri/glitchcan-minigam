// Rerun the final hip fit without changing the simulated drive. Inspect
// the actual angles, including excursions past the soft joint limits.
// node scripts/ape-routes.mjs > docs/studies/05-figures/ape-routes.json
import { pathToFileURL } from 'node:url'
import { hipBody, momentMm } from './ape-levers.mjs'
import { createHingeTendon, hingeAnchors } from '../src/engine/characters/hinge-tendon.js'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { apePace } from '../src/worlds/crumb-ape-body.js'

export function tendonSpec(body, id) {
  const m = body.muscles.find((m) => m.name === id)
  const l = body.limbs.find((l) => l.name === m.insertion.frame)
  const k = m.insertion.seg,
    j = l.segments[k]
  const anchors = hingeAnchors(l, m)
  // Artist's trial knee guide. At the wrist try the authored lever.
  const knee = id.startsWith('vas')
  return {
    ...anchors,
    id,
    joint: m.joint,
    radius: knee ? 0.04 : m.r,
    motor: m.sign * m.r,
    lo: j.lo,
    hi: j.hi,
    proximal: l.segments[k - 1].length,
    distal: j.length,
  }
}

function counter() {
  return {
    samples: 0,
    reversed: 0,
    wrapped: 0,
    after: 0,
    beyond: 0,
    reversedBeyond: 0,
    directMin: Infinity,
    directMax: -Infinity,
    routedMin: Infinity,
    routedMax: -Infinity,
    qMin: Infinity,
    qMax: -Infinity,
    maxError: 0,
  }
}
function observe(row, spec, q, path, error) {
  const raw = 1000 * spec.sign * path.directArm,
    routed = 1000 * spec.sign * path.arm
  if (!Number.isFinite(raw + routed + error) || error > 1e-7)
    throw Error('Mismatch with the simulated anchors')
  const outside = q < spec.lo || q > spec.hi
  row.samples++
  if (raw <= 0) row.reversed++
  if (path.arc > 0) row.wrapped++
  if (routed <= 0) row.after++
  if (outside) row.beyond++
  if (outside && raw <= 0) row.reversedBeyond++
  row.directMin = Math.min(raw, row.directMin)
  row.directMax = Math.max(raw, row.directMax)
  row.routedMin = Math.min(routed, row.routedMin)
  row.routedMax = Math.max(routed, row.routedMax)
  row.qMin = Math.min(q, row.qMin)
  row.qMax = Math.max(q, row.qMax)
  row.maxError = Math.max(error, row.maxError)
}
const names = ['vas', 'ffl', 'fex']
export function routeTrial(speed, hz, totals = {}) {
  const body = hipBody('flexor')
  const sim = createCrumbleC({ body })
  if (speed) apePace(body.gait, speed)
  const routes = names.flatMap((name) =>
    ['R', 'L'].map((side) => {
      const spec = tendonSpec(body, name + side)
      return { spec, name, route: createHingeTendon(spec) }
    }),
  )
  const sample = {},
    trace = { hindR1: [], foreR2: [], hindL1: [], foreL2: [] }
  for (let tick = 0; tick < 5 * hz; tick++) {
    sim.step(1 / hz, { speed })
    if (tick < 2 * hz) continue
    const state = sim.inspect()
    const joints = new Map(state.joints.map((j) => [j.id, j]))
    const muscles = new Map(state.muscles.map((m) => [m.id, m]))
    for (const joint of Object.keys(trace)) trace[joint].push(joints.get(joint).angle)
    for (const { spec, name, route } of routes) {
      const j = joints.get(spec.joint),
        m = muscles.get(spec.id)
      const p = route.solve(j.angle)
      const error = Math.abs(momentMm(j, m.insertion, m.origin) - 1000 * p.directArm)
      observe((sample[name] ??= counter()), spec, j.angle, p, error)
      const overall = (totals[name] ??= counter())
      if (1000 * spec.sign * p.directArm < overall.directMin)
        overall.worst = { speed, hz, side: spec.id.slice(-1), frame: tick - 2 * hz }
      observe(overall, spec, j.angle, p, error)
    }
  }
  return { speed, hz, sample, trace }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const body = hipBody('flexor')
  const profiles = Object.fromEntries(names.map((name) => [name, tendonSpec(body, name + 'R')]))
  const left = Object.fromEntries(names.map((name) => [name, tendonSpec(body, name + 'L')]))
  const totals = {},
    trials = []
  for (const speed of [0, 0.8, 1.1, 1.5, 1.9, 2.45, 3.1])
    for (const hz of [60, 72, 90]) trials.push(routeTrial(speed, hz, totals))
  console.log(
    JSON.stringify(
      { profiles, left, totals, trials },
      (k, v) => (typeof v === 'number' ? (k === 'maxError' ? v : +v.toFixed(9)) : v),
      2,
    ).replace(/\[\s+(-?[\d.,\s-]+)\s+\]/g, (_, values) => '[' + values.replace(/\s/g, '') + ']'),
  )
}
