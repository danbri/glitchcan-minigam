import { PerspectiveCamera, Vector3 } from 'three'
import { World } from '../src/engine/world.js'
import data from '../public/london/map.json' with { type: 'json' }
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import { stepSurface } from '../src/engine/step-surface.js'
import { moglobStatics, mountContact } from '../src/worlds/moglob-contact.js'
import { patrolContent } from '../src/worlds/moglob-patrol.js'
import { startCrumble } from '../src/worlds/crumble.js'
import { district, mountClaudio, districtRoads, parkRoad } from '../src/worlds/claudio-street.js'
import { addTraffic, trafficOptions } from '../src/worlds/moglob-traffic.js'
const camera = new PerspectiveCamera(39, 1.6, 0.008, 800),
  controls = { target: new Vector3() }
globalThis.location = { hash: '#moglob?view=claudio' }
globalThis.player = { camera }
const w = new World()
w.preset = { sun: [0.77, 0.43, -0.67] }
w.londonMap = { data }
w.footways = stepSurface()
const scene = wharfDetail(data, false, null, w.footways)
const statics = moglobStatics({ londonMap: w.londonMap, scene, scale: 1 })
w.simulationEye = district
const contact = mountContact(w, { statics, scale: 0.1 })
startCrumble(w, undefined, undefined, { contact })
mountClaudio(w, statics, contact, { tier: 'desktop' })
const { visit, camera: tracking } = w.outing
const { s } = visit.run
const traffic = await addTraffic(w, {
  filesNear: () => ['park'],
  load: async () => districtRoads(data),
  centre: [0, 0],
  roadY: () => 3.98,
  scale: 0.1,
  contact,
  options: { ...trafficOptions(), carriageway: parkRoad, count: 12, cabs: 3, rank: 0 },
})
const sub = new World()
w.scene.add(sub.scene)
w.moglob = { placed: { instances: new Map([['squibb-patrol', { sub }]]) } }
patrolContent(sub, { host: w })
w.animate((_, dt) => sub.step(dt))
contact.start()
tracking.follow(camera, controls)
let halt = 0,
  longest = 0
const gaps = { car: Infinity, fox: Infinity, human: Infinity }
for (let i = 0; i < 20 * 120; i++) {
  w.step(0.05)
  tracking.follow(camera, controls)
  camera.lookAt(controls.target)
  camera.updateMatrixWorld()
  traffic.view(camera)
  halt = s.speed < 0.1 ? halt + 0.05 : 0
  longest = Math.max(halt, longest)
  const other = visit.obstacle
  const gap = (kind, a, r) => {
    const x = a.x - s.x,
      z = a.z - s.z,
      c = Math.cos(s.yaw),
      d = Math.sin(s.yaw)
    const clearance =
      Math.hypot(Math.max(0, Math.abs(x * d + z * c) - 0.7), Math.max(0, Math.abs(x * c - z * d) - 0.25)) - r
    gaps[kind] = Math.min(gaps[kind], clearance)
  }
  gap('fox', w.outing.fox.motion.position, 0.34)
  for (const c of contact.movers(s.x, s.z, 12)) if (contact.get(c.id).kind === 'cab') gap('car', c, c.r)
  for (const p of w.streetCrowd.system.people) if (!p.indoors) gap('human', p, 0.32)
  if (i % 40 === 0)
    console.log(
      Math.round(s.t),
      s.distance.toFixed(2),
      visit.reason,
      other?.label,
      other?.id,
      other && Math.hypot(s.x - other.x, s.z - other.z).toFixed(1),
      other && Math.hypot(other.vx, other.vz).toFixed(1),
    )
}
console.log({ longest, distance: s.distance, gaps, stats: w.outing.space.stats })
sub.scene.removeFromParent()
sub.dispose()
w.dispose()
