// Geometry check only. The muscles that drive the joints keep their prescribed arms.
// node scripts/ape-levers.mjs > docs/studies/05-figures/ape-levers.json
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { Vector3 } from 'three'
import { trialBody } from './ape-fit.mjs'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { apePace } from '../src/worlds/crumb-ape-body.js'

const modes = ['current', 'roots', 'both', 'flexor']
const speeds = [0, 0.8, 1.1, 1.5, 1.9, 2.45, 3.1]
const rates = [60, 72, 90]
const v = (p) => new Vector3().fromArray(p)

// Preserve the local offset from the hip. Translating both anchors
// is a separate experiment because they attach to different tissues.
export function hipBody(mode) {
  if (!modes.includes(mode)) throw Error('Unknown hip fit')
  if (mode === 'current' || mode === 'roots') return trialBody(mode)
  const body = trialBody('roots'),
    old = trialBody('current')
  for (const m of body.muscles) {
    if (!/^(hfl|glu)[LR]$/.test(m.name)) continue
    if (mode === 'flexor' && m.name.startsWith('glu')) continue
    const y = (b) => b.limbs.find((l) => l.name === m.insertion.frame).attach[1]
    m.origin.p[1] += y(body) - y(old)
  }
  return body
}

// Only plain sagittal hinges here. In the anatomy FK a larger angle
// rotates a hanging segment toward +Z, about the trunk's negative X.
export function momentMm(joint, insertion, toward) {
  const pull = v(toward).sub(v(insertion))
  if (!(pull.lengthSq() > 1e-16)) throw Error('Missing line of action')
  return -1000 * v(insertion).sub(v(joint.centre)).cross(pull.normalize()).dot(v(joint.axis))
}

function observe(row, mm) {
  if (!Number.isFinite(mm)) throw Error('Invalid leverage')
  row.min = Math.min(row.min, mm)
  row.max = Math.max(row.max, mm)
  if (mm <= 0) row.reversed++
}
const bounds = () => ({ min: Infinity, max: -Infinity, reversed: 0 })

export function hipTrial(mode, speed, hz, audit = {}) {
  const body = hipBody(mode)
  const sim = createCrumbleC({ body })
  if (speed) apePace(body.gait, speed)
  const profile = new Map(body.muscles.map((m) => [m.name, m]))
  const hip = { hfl: { direct: bounds(), belly: bounds() }, glu: { direct: bounds(), belly: bounds() } }
  const motion = createHash('sha256')
  let model
  for (let i = 0; i < 5 * hz; i++) {
    sim.step(1 / hz, { speed })
    if (i < 2 * hz) continue
    const state = sim.inspect()
    const joints = new Map(state.joints.map((j) => [j.id, j]))
    motion.update(
      JSON.stringify([
        sim.trunk,
        state.joints.map((j) => [j.angle, j.rate]),
        sim.limbs.map((l) => [l.contact, l.force]),
      ]),
    )
    for (const m of state.muscles) {
      if (!m.drawn || !/^(fore|hind)[LR][012]$/.test(m.joint)) continue
      const name = m.id.slice(0, -1)
      const spec = profile.get(m.id)
      const joint = joints.get(m.joint)
      const direct = momentMm(joint, m.insertion, m.origin)
      const belly = momentMm(joint, m.insertion, m.belly)
      const total = (audit[name] ??= { samples: 0, direct: bounds(), belly: bounds() })
      total.samples++
      for (const r of [total, hip[name]]) {
        if (!r) continue
        observe(r.direct, spec.sign * direct)
        observe(r.belly, spec.sign * belly)
      }
      if (i === 2 * hz && !speed && hz === 72 && m.id === 'hflR') {
        // In the sagittal plane of the trunk. Use the full 3D vectors above for the moment.
        const rel = (p) => {
          const d = v(p).sub(v(joint.centre))
          const up = v(sim.trunkPoint([0, 1, 0])).sub(v(sim.trunkPoint([0, 0, 0])))
          const front = v(sim.trunkPoint([0, 0, 1])).sub(v(sim.trunkPoint([0, 0, 0])))
          return [1000 * d.dot(front), -1000 * d.dot(up)]
        }
        model = {
          origin: rel(m.origin),
          insertion: rel(m.insertion),
          belly: rel(m.belly),
          knee: rel(joints.get('hindR1').centre),
          direct,
          bellyArm: belly,
          motor: spec.sign * spec.r * 1000,
        }
      }
    }
  }
  return { mode, speed, hz, samples: 6 * hz, hip, model, trajectory: motion.digest('hex') }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const rows = [],
    audit = {}
  for (const mode of modes) {
    audit[mode] = {}
    for (const speed of speeds)
      for (const hz of rates) {
        const row = hipTrial(mode, speed, hz, audit[mode])
        if (mode === 'both' || mode === 'flexor') {
          const base = rows.find((r) => r.mode === 'roots' && r.speed === speed && r.hz === hz)
          if (row.trajectory !== base.trajectory) throw Error('Unexpected motion change')
        }
        rows.push(row)
      }
  }
  console.log(
    JSON.stringify(
      { modes, speeds, rates, audit, rows },
      (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v),
      2,
    ),
  )
}
