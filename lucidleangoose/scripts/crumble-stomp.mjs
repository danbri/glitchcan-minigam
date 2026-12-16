// node scripts/crumble-stomp.mjs /path/to/fedf2b7/lucidleangoose > docs/studies/03-hand/rolling/stomp.json
// Two real patrols. Compare the instance centres the mesh renderer receives,
// with both runs in the same fixed street frame. Positions rounded to cm.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { stepSurface } from '../src/engine/step-surface.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import map from '../public/london/map.json' with { type: 'json' }

const hz = 60, first = 594, last = 756
const joints = ['pelvis', 'chest', 'head']
for (const side of ['left', 'right']) {
  for (const part of ['Hip', 'Knee', 'Ankle', 'Foot', 'Shoulder', 'Elbow', 'Wrist', 'Hand']) joints.push(side + part)
}
const street = stepSurface()
wharfDetail(map, false, null, street)
let x0, y0, z0, yaw0
async function capture(root) {
  const load = p => import(new URL(p, root))
  const { World } = await load('src/engine/world.js')
  const { startCrumble } = await load('src/worlds/crumble.js')
  const { crumbleSignals } = await load('src/worlds/crumble-c-body.js')
  const w = new World()
  w.footways = street
  try {
    startCrumble(w, undefined, undefined, { companion: false })
    const a = w.crumble, sim = a.sim
    const dust = w.objects.get('crumble').getObjectByName('Crumble · dust')
    const left = sim.limb('foreL'), right = sim.limb('foreR')
    const frames = [], particles = []
    let cue, burst, loadFrame
    for (let frame = 1; frame <= last; frame++) {
      w.step(1 / hz)
      if (frame < first) continue
      if (a.heavy) cue ??= frame
      if (dust.count > 20) burst ??= frame
      if (cue && (left.force[1] > 0 || right.force[1] > 0)) loadFrame ??= frame
      const p = a.position
      if (x0 === undefined) {
        x0 = p.x
        y0 = p.y
        z0 = p.z
        yaw0 = a.yaw
      }
      const ox = Math.cos(yaw0) * (p.x - x0) - Math.sin(yaw0) * (p.z - z0)
      const oz = Math.sin(yaw0) * (p.x - x0) + Math.cos(yaw0) * (p.z - z0)
      const c = Math.cos(a.yaw - yaw0), s = Math.sin(a.yaw - yaw0)
      function append(row, x, y, z) {
        row.push(Math.round(100 * (ox + c * x + s * z)), Math.round(100 * (p.y - y0 + y)), Math.round(100 * (oz - s * x + c * z)))
      }
      const pose = crumbleSignals(sim)
      for (const [side, id] of [['left', 'L'], ['right', 'R']]) {
        const hind = sim.limb('hind' + id)
        pose[side + 'Ankle'] = sim.trunkPoint(hind.points[2])
        pose[side + 'Foot'] = hind.end
        pose[side + 'Hand'] = sim.limb('fore' + id).end
      }
      const xyz = [], points = []
      for (const key of joints) append(xyz, ...pose[key])
      for (let i = 0; i < dust.count; i++) {
        const m = dust.instanceMatrix.array, j = i * 16 + 12
        append(points, m[j], m[j + 1], m[j + 2])
      }
      const pads = [left, right].map(l => Math.round((l.end[1] - l.radius) * 100))
      const force = [left, right].map(l => Math.round(l.force[1] / 1000))
      frames.push({ xyz, pads, force })
      particles.push(points)
    }
    return { frames, particles, cue, loadFrame, burst }
  } finally {
    w.dispose()
  }
}

if (!process.argv[2]) throw Error('Supply a checkout of lucidleangoose at fedf2b7')
const old = await capture(pathToFileURL(resolve(process.argv[2]) + '/'))
const current = await capture(new URL('../', import.meta.url))
assert.deepEqual(old.frames, current.frames)
assert.equal(old.burst, current.cue)
assert.equal(current.burst, current.loadFrame)
assert.ok(old.burst < current.burst)
console.log(JSON.stringify({ hz, first, last, joints, units: { xyz: 'cm', pads: 'cm above road', force: 'kN', particles: 'cm' },
  cue: current.cue, loadFrame: current.loadFrame, frames: current.frames,
  particles: { cue: old.particles, load: current.particles } }))
