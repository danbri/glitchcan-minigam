// The rooftop stand drawn in #moglob: the simulation (rooftop-stand-sim.js) with Crumble's field skin on his
// whole-body-controlled anatomy (crumble.js control), Squibb's field on his flight physics (dragon.js with a flight
// driver in place of the patrol's keyed route, the GPU fire on his strafing runs), the gulls as instanced plumage
// (wharf-flock.js gullMeshes) on the flock, scorch marks where the flame met the cladding (visual only), and the
// scene's cameras (cameras.js followRig): a wide shot from 25 Canada Square, a chase camera on Squibb, a low shot up
// at Crumble from the tier's roof, a camera on Crumble, free. Frame metres in a stage scaled to the page's units.
// Design: docs/rooftop-stand-20261215.md.
import { CircleGeometry, Group, InstancedMesh, MeshBasicMaterial, Object3D, DynamicDrawUsage, Vector3 } from 'three'
import { createRooftopStand, REFUGES } from './rooftop-stand-sim.js'
import { startCrumble } from './crumble.js'
import { dragon, squibb as squibbDoc } from './dragon.js'
import { applyFlightPose } from './flight-pose.js'
import { createSquibbWings } from './squibb-body.js'
import { gait } from './gait.js'
import { gullMeshes } from './wharf-flock.js'
import { attitude } from '../engine/characters/flyer.js'
import { followRig } from '../engine/cameras.js'
import { OCS_ROOF } from './ocs-roof.js'
import crumbleDoc from '../../public/wildlife/crumble.json' with { type: 'json' }

const { sin, cos, hypot, min, max, PI } = Math

/**
 * Options from a hash like '#moglob?event=rooftop-stand.stand&aggression=0.8&gulls=40&shot=chase': Squibb's
 * aggression (0..1), the flock's size (4..60) and the first camera view. Missing keys: null (the tier's defaults).
 */
export function standOptions(hash = globalThis.location?.hash ?? '') {
  const q = new URLSearchParams(String(hash).split('?')[1] ?? '')
  const num = (text, lo, hi) => (text !== null && text !== '' && Number.isFinite(+text) ? Math.min(hi, Math.max(lo, +text)) : null)
  const shot = q.get('shot')
  return { aggression: num(q.get('aggression'), 0, 1), gulls: num(q.get('gulls'), 4, 60), shot: STAND_VIEWS.includes(shot) ? shot : null }
}

/** The scene's camera views (followRig ids), in the order a person cycles them. */
export const STAND_VIEWS = Object.freeze(['wide', 'chase', 'low', 'crumble', 'free'])

/**
 * Build the stand in a placed scene's sub-world. ctx: { host, scale (world units a metre), frameCamera }.
 * * options: { aggression, gulls, tier ('phone' | 'quest' | 'desktop': the flock's size, 14, 20 or 30 birds) }.
 * Returns the placed hooks (visible, trigger, sense, lend, share, controls, control).
 */
export function rooftopStand(sub, { host, scale, frameCamera }, { aggression = 0.6, gulls = null, tier = 'desktop', shot = null } = {}) {
  const count = Math.round(gulls ?? (tier === 'phone' ? 14 : tier === 'quest' ? 20 : 30))
  const stage = new Group()
  stage.name = 'Rooftop stand (frame metres)'
  stage.scale.setScalar(scale)
  sub.add('stage', stage)
  const scene = createRooftopStand({ aggression, gulls: count, body: crumbleDoc.physics.anatomy, soft: crumbleDoc.physics.soft })
  const inStage = (s) => {
    const scope = Object.create(sub)
    scope.add = (id, object) => sub.add(id, object, 'stage')
    Object.assign(scope, s)
    return scope
  }
  // ---- the simulation runs first each frame; the drawings read it
  sub.animate((t, dt) => scene.step(dt))

  // ---- Crumble: his field skin on the scene's anatomy (it steps the body; crumble.js only draws it)
  const ape = scene.ape
  const crumbleScope = inStage({})
  startCrumble(crumbleScope, undefined, undefined, {
    unit: 1,
    companion: false,
    control: {
      sim: ape.sim,
      step: () => ({ x: ape.origin[0], y: ape.origin[1], z: ape.origin[2], yaw: ape.yaw, alert: ape.roar > 0 ? 1 : scene.mind.action === 'brace' ? 0.6 : 0.2, label: ape.label }),
    },
  })
  const crumble = crumbleScope.crumble

  // ---- Squibb: the dragon's field and mind (eyes, jaw, breath), posed from his flight
  const flight = { weight: 1, air: 1, flap: 0, power: 0.5, crouch: 0, display: 0, bank: 0, pitch: 0, time: 0, fire: 0, label: '' }
  const att = { yaw: 0, pitch: 0, roll: 0 }
  // the wings beat by muscles (squibb-body.js on wing.js: Hill flight muscles, a CPG with a moving set point) on the
  // demand of his flyer (power, air speed, bank) when the camera is near him (chase, Crumble, low: about 1.8 ms a
  // frame in Node); in the wide shot (he is a few pixels) the flight pose's parametric beat at the flyer's phase
  const wings = createSquibbWings(squibbDoc)
  let rig = null
  const nearView = () => rig?.view !== 'wide'
  // the wings follow the scene's own clock (a paused scene stepped by a script moves them too), in 1/60 s steps
  let wingTime = null
  const driver = {
    ground: false,
    flight,
    step(actor, signals, pose, lure, t, dt = 0) {
      const f = scene.squibb
      attitude(f, att)
      actor.position.set(f.p[0], f.p[1], f.p[2])
      actor.rotation.set(-att.pitch, att.yaw, att.roll, 'YXZ')
      actor.scale.setScalar(1)
      Object.assign(signals, gait(0, t))
      flight.flap = f.flap
      flight.power = min(1, f.power + 0.25 * (scene.pilot.state === 'held' ? 1 : 0))
      flight.bank = f.bank
      flight.pitch = att.pitch
      flight.time = t
      flight.fire = scene.pilot.fire
      // a hurt dragon's wings flail (the upset spins him; the display spreads them)
      flight.display = min(1, Math.abs(f.upset[0]) * 0.5)
      signals.fire = max(signals.fire ?? 0, flight.fire)
      const muscled = nearView() && scene.pilot.state !== 'held' && scene.pilot.state !== 'tumble'
      if (wingTime === null || !muscled) wingTime = scene.time
      for (let n = 0; muscled && scene.time - wingTime > 1e-6 && n < 30; n++) {
        const h = min(1 / 60, scene.time - wingTime)
        wings.step(h, f, signals)
        wingTime += h
      }
      wingTime = scene.time
      if (muscled) flight.flap = 2 * PI * wings.sim.wings[0].phase
      applyFlightPose(signals, pose, flight)
      if (muscled) wings.write(signals)
      if (flight.fire > 0) {
        signals.jaw = max(signals.jaw, 1)
        signals.alert = 1
      }
    },
  }
  const dragonScope = inStage({ patrol: driver })
  dragon(dragonScope, squibbDoc)
  const dragonActor = dragonScope.objects.get('dragon')
  // gpu-fire.js reads `shadow` as 'the jet is drawn' (power = shadow ? fire : 0); with false here no flame was ever
  // drawn (the 2026-12-15 dive strips). ground: false - no ground glow under a flyer 200 m up.
  const fire = () => {
    const v = dragonScope.fieldView()
    return { actor: dragonActor, pose: v.pose, mouth: v.mouth, lure: v.lure, crystal: v.crystal, shadow: true, ground: false, showLure: false, world: { emitters: host.emitters ?? { ember: 1 } } }
  }

  // ---- the gulls
  const gullLayer = new Group()
  gullLayer.name = 'Rooftop stand gulls'
  sub.add('gulls', gullLayer, 'stage')
  const draw = gullMeshes(gullLayer, count, 'Rooftop gulls')
  const flock = scene.flock
  sub.animate(() => {
    const pose = draw.pose
    for (let i = 0; i < flock.n; i++) {
      const vx = flock.v[i * 3],
        vy = flock.v[i * 3 + 1],
        vz = flock.v[i * 3 + 2]
      pose.position.set(flock.p[i * 3], flock.p[i * 3 + 1], flock.p[i * 3 + 2])
      const tumble = flock.tumble[i] > 0 ? flock.time * 9 : 0
      pose.rotation.set(-Math.atan2(vy, hypot(vx, vz)) + tumble, Math.atan2(vx, vz), flock.bank[i] + tumble * 0.7, 'YXZ')
      pose.scale.setScalar(1)
      const effort = flock.effort[i]
      draw.set(i, sin(flock.phase[i]) * effort, effort, flock.phase[i], 1)
    }
    draw.commit()
  })

  // ---- scorch marks on the cladding (visual only): dark discs that fade over a minute
  const SCORCH = 60
  const scorchMesh = new InstancedMesh(new CircleGeometry(1.4, 12), new MeshBasicMaterial({ color: 0x14100c, transparent: true, opacity: 0.55, depthWrite: false }), SCORCH)
  scorchMesh.instanceMatrix.setUsage(DynamicDrawUsage)
  scorchMesh.frustumCulled = false
  scorchMesh.count = 0
  sub.add('scorch', scorchMesh, 'stage')
  const mark = new Object3D()
  const normal = new Vector3()
  sub.animate(() => {
    const list = scene.scorch
    scorchMesh.count = list.length
    list.forEach((s, i) => {
      const age = scene.time - s.t
      normal.set(s.p[0] - OCS_ROOF.centre[0], 0, s.p[2] - OCS_ROOF.centre[1]).normalize().multiplyScalar(0.8).setY(0.6).normalize()
      mark.position.set(s.p[0] + normal.x * 0.05, s.p[1] + 0.05, s.p[2] + normal.z * 0.05)
      mark.lookAt(mark.position.x + normal.x, mark.position.y + normal.y, mark.position.z + normal.z)
      mark.scale.setScalar(max(0.2, 1 - age / 60))
      mark.updateMatrix()
      scorchMesh.setMatrixAt(i, mark.matrix)
    })
    scorchMesh.instanceMatrix.needsUpdate = true
  })

  // ---- the cameras: frame metres, turned into the page's units (the stage's scale), then into its frame
  const U = (p) => p.map((x) => x * scale)
  const trunkAt = () => ape.toFrame([ape.sim.trunk.x, ape.sim.trunk.y, ape.sim.trunk.z])
  const refuge = REFUGES[0].at
  const views = {
    wide: {
      name: 'Wide, from 25 Canada Square',
      follows: false,
      frame: () => ({ eye: U([refuge[0] - 6, refuge[1] + 6, refuge[2] + 4]), target: U(trunkAt()) }),
    },
    chase: {
      name: 'Chase Squibb',
      follows: true,
      frame: () => {
        const f = scene.squibb
        const l = hypot(...f.v) || 1
        const d = f.v.map((x) => x / l)
        return { eye: U([f.p[0] - d[0] * 32, f.p[1] - d[1] * 32 + 7, f.p[2] - d[2] * 32]), target: U([f.p[0] + d[0] * 12, f.p[1] + d[1] * 12, f.p[2] + d[2] * 12]) }
      },
    },
    low: {
      name: 'Low, from the tier roof',
      follows: false,
      frame: () => {
        const r = OCS_ROOF
        // on the tier's roof at the pyramid's foot, on the side he faces, looking up at him
        const out = [sin(ape.yaw), cos(ape.yaw)]
        const at = [r.centre[0] + out[0] * 22, r.tier.top + 1.7, r.centre[1] + out[1] * 22]
        return { eye: U(at), target: U(trunkAt()) }
      },
    },
    crumble: {
      name: 'Crumble',
      follows: true,
      frame: () => {
        const t = trunkAt()
        const back = ape.yaw + PI * 0.8
        return { eye: U([t[0] + 38 * sin(back), t[1] + 10, t[2] + 38 * cos(back)]), target: U([t[0], t[1] + 2, t[2]]) }
      },
    },
    free: { name: 'Free', follows: false, frame: () => null },
  }
  rig = followRig({
    views,
    start: 'wide',
    time: () => scene.time,
    locate: (id) => (id === 'squibb' || (id == null && rig.view === 'chase') ? U(scene.squibb.p) : U(trunkAt())),
  })
  rig.set(shot ?? 'wide', shot === 'chase' ? 'squibb' : null, { jump: true })
  const camera = frameCamera({ home: () => rig.set(rig.view === 'free' ? 'wide' : rig.view, null, { jump: true }), follow: (c, o) => rig.follow(c, o) })
  if (camera) camera.rig = rig

  // ---- controls for agents and stories (webmcp-world.js control_scene, url-keys aggression, gulls, shot)
  const controls = Object.freeze({
    start: 'boolean: true starts the stand (Squibb comes in now), false pauses it',
    paused: 'boolean: pause or resume the whole scene',
    aggression: 'number 0..1: how close Squibb presses and how soon he comes back',
    gulls: 'number 4..60: the flock (rebuilds the gulls; other state kept)',
    camera: 'one of ' + STAND_VIEWS.join(', '),
    time: 'an ISO 8601 time or now: the world clock (set_time)',
  })
  function control(args = {}) {
    const done = {}
    if (args.paused != null) scene.paused = !!args.paused
    if (args.start === true) (scene.paused = false), scene.attack()
    if (args.start === false) scene.paused = true
    if (args.aggression != null) scene.setAggression(args.aggression)
    if (args.camera != null) {
      if (!STAND_VIEWS.includes(args.camera)) throw new Error('Unknown camera ' + args.camera + '. Cameras: ' + STAND_VIEWS.join(', '))
      rig.set(args.camera, args.camera === 'chase' ? 'squibb' : null)
      done.camera = args.camera
    }
    if (args.gulls != null) done.gulls = 'the flock size applies when the scene is built again (a link with gulls=' + Math.round(args.gulls) + ')'
    return { ...done, now: scene.sense() }
  }

  return {
    scene,
    visible(on) {
      host.revision++
      // the street Crumble is up here: he is not drawn or stepped down on the street meanwhile
      if (host.crumble) host.crumble.away = on
      if (!on && host.fires) host.fires.delete(fire)
      else if (on) (host.fires ??= new Set()).add(fire)
    },
    trigger(event) {
      if (event === 'stand' || event === 'attack') control({ start: true })
      if (event === 'pause') control({ paused: true })
      if (STAND_VIEWS.includes(event)) control({ camera: event })
    },
    lend: {
      sceneCamera: camera,
      get character() {
        return crumbleScope.character
      },
      rooftop: { scene, rig, control, controls, crumble },
    },
    share: () => (rig.view !== 'wide' ? [rig.view] : []),
    controls,
    control,
    sense: () => ({ ...scene.sense(), camera: rig.view }),
  }
}
