import { Group, Vector3, MathUtils } from 'three'
import { implicit } from '../engine/implicit.js'
import { Speaker } from '../engine/speaker.js'
import { bramble } from './donkey.js'
import { streetBody, streetPose } from './bramble-body.js'
import { contacts } from './wildlife.js'

const { sin, cos, atan2 } = Math

// Walk the same bend as Crumble in a parallel lane. All distances here are
// metres. The route, hoof phase and heading stay independent of the camera.
// contact: the world's contact layer (engine/contact.js): Bramble is a 'donkey' body there; a wall, a trunk or the
// giant's hand pushes it off its line, and the push fades back in about 2 s.
export function addStreetBramble(world, roadPoint, doc = bramble, { contact = null } = {}) {
  const root = world.add('bramble', new Group())
  root.scale.setScalar(0.1)
  const speaker = new Speaker().setEmotion('curious')
  let anatomy = implicit(doc.meridianWorld === 'brambleStreet' ? doc : streetBody(doc))
  const shade = contacts(false, true)
  root.add(anatomy, shade.root)
  const actor = (world.bramble = {
    get anatomy() {
      return anatomy
    },
    getGraph() {
      return structuredClone(anatomy.lucidDocument)
    },
    setGraph(next) {
      const replacement = implicit(next)
      replacement.setChannels({
        ...speaker.pose,
        ...streetPose({
          time: world.time,
          distance: actor.distance,
          speed: actor.speed,
          alert: actor.alert,
        }),
      })
      anatomy.dispose()
      anatomy = replacement
      root.add(anatomy)
      world.revision++
    },
    speaker,
    position: new Vector3(),
    yaw: 0,
    speed: 0,
    distance: 0,
    alert: 0,
  })
  const origin = new Vector3(),
    lead = new Vector3(),
    ahead = new Vector3()
  function place(s, out) {
    roadPoint(s, origin)
    roadPoint(s + 33, lead).sub(origin)
    const side = 2.52 + 0.13 * sin(s * 0.31)
    const lane = atan2(lead.x, lead.z)
    out.copy(origin).addScaledVector(lead, 0.73)
    out.x += cos(lane) * side
    out.z -= sin(lane) * side
    return out
  }
  let lastDistance = 0,
    startle = false
  const push = new Vector3()
  const body = contact?.add({ id: 'bramble', kind: 'donkey' })
  if (body) world.cleanup(() => contact.remove('bramble'))
  function move(time, dt) {
    const giant = world.crumble
    const d = giant.distance
    const ds = d - lastDistance
    place(d, actor.position)
    place(d + 0.12, ahead).sub(actor.position)
    const ratio = ahead.length() / 0.12
    actor.distance += ds * ratio
    lastDistance = d
    actor.speed = giant.speed * ratio
    const visible =
      world.objects.get('crumble').visible && world.character.anatomy.program.visibleGroups.length
    const danger = visible ? Math.max(giant.alert, giant.heavy ? giant.impact : 0) : 0
    actor.alert = MathUtils.damp(actor.alert, danger, danger > actor.alert ? 11 : 2.8, dt)
    const reacting = danger > 0.18
    const directed = world.controls?.status('bramble')?.mode === 'remote'
    if (!directed) {
      if (reacting && !startle) speaker.gesture('ears').gesture('bounce')
      speaker.look(-0.42 - 0.49 * actor.alert + 0.14 * sin(time * 1.18), 0.18 + 0.78 * actor.alert)
    }
    startle = reacting
    // Turn back towards the giant as he raises his fists.
    actor.yaw = atan2(ahead.x, ahead.z) - 1.18 * actor.alert
    if (body) {
      push.x += body.dx
      push.z += body.dz
      body.dx = body.dz = 0
      push.multiplyScalar(Math.exp(-0.5 * dt))
      actor.position.x += push.x
      actor.position.z += push.z
      body.vx = dt > 0 ? (actor.position.x - body.x) / dt : 0
      body.vz = dt > 0 ? (actor.position.z - body.z) / dt : 0
      body.x = actor.position.x
      body.z = actor.position.z
      body.yaw = actor.yaw
    }
    root.position.copy(actor.position).multiplyScalar(0.1)
    root.rotation.y = actor.yaw
    const face = speaker.update(dt)
    if (!root.visible) return
    const channels = streetPose({
      time,
      distance: actor.distance,
      speed: actor.speed,
      alert: actor.alert,
    })
    anatomy.setChannels({ ...face, ...channels, time })
    shade.root.visible = !anatomy.program.soloLayer && anatomy.program.visibleGroups.length > 0
    if (shade.root.visible) shade.update({ channels })
  }
  move(world.time, 0)
  world.animate(move)
  world.cleanup(() => speaker.dispose())
  return actor
}
