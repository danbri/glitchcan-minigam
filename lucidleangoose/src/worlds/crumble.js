import { addStreetBramble } from './street-bramble.js'
import { coverageShadow } from '../engine/coverage.js'
import {
  Group,
  Vector3,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Matrix4,
  InstancedMesh,
  IcosahedronGeometry,
  Color,
  Euler,
} from 'three'
import { implicit } from '../engine/implicit.js'
import { patrolRoute } from './patrol-route.js'
import { softRunner } from '../engine/characters/soft-runner.js'
import { createCrumbleC, crumbleChannels, crumbleSignals, crumbleBody, crumbleCHeight, crumbleM, crumbleWalk, CRUMBLE_SIZE } from './crumble-c-body.js'
import { reactiveTrees } from './reactive-trees.js'
import { screenHeight } from '../engine/field-character.js'
import { readAnatomy } from '../engine/characters/anatomy-view.js'
import { registerAnatomy } from '../engine/characters/anatomy-xray.js'
import crumble from '../../public/wildlife/crumble.json' with { type: 'json' }
import crumbleFar from '../../public/wildlife/crumble-far.json' with { type: 'json' }

// Full cycle of the muscle-driven walk (crumble-c-body.js).
export const crumbleStride = crumbleBody.gait.stride

const scale = 0.1
const { sin, cos, atan2, exp, min, max, hypot } = Math
const smooth = MathUtils.smoothstep
const up = new Vector3(0, 1, 0)
// A route is a closed curve in world units (10 m); `start` is the lap
// fraction where the walk begins. The default is the Jubilee Park circuit.
function track(route = patrolRoute, start = 0.535) {
  const lap = route.getLength() / scale
  return { route, lap, phase: (distance) => start + distance / lap }
}
const wharf = track()

// Track a chord of the street instead of projecting the tangent straight
// through the next building. A user's orbit is relative to this chord.
export function crumbleCamera(actor, { route, phase } = wharf) {
  const offset = new Vector3(),
    look = new Vector3()
  let companion = false,
    wide = false,
    reset = true,
    last = 0
  return {
    get companion() {
      return companion
    },
    focusCompanion() {
      companion = !companion
      wide = false
      reset = true
    },
    get wide() {
      return wide
    },
    toggle() {
      companion = false
      wide = !wide
      reset = true
      return wide
    },
    home() {
      companion = false
      wide = false
      reset = true
    },
    follow(camera, controls) {
      const { position, distance } = actor
      const { impact, age } = actor.landing ?? actor
      route
        .getPointAt(phase(distance + crumbleM(wide ? 22 : 33)), look)
        .multiplyScalar(10)
        .sub(position)
      const theta = atan2(look.x, look.z)
      if (companion && actor.companion) {
        const p = actor.companion.position
        if (reset) {
          offset.set(-0.275, -0.048, 0.395).applyAxisAngle(up, theta)
          reset = false
        } else offset.subVectors(camera.position, controls.target).applyAxisAngle(up, theta - last)
        last = theta
        controls.target.copy(p).multiplyScalar(scale)
        controls.target.y += 0.135
        camera.position.copy(controls.target).add(offset)
        return
      }
      if (reset) {
        offset
          // at least 32 m out at his first 19 m (21 m now): on a short loop the point along the route can be round
          // a corner and close (the camera was inside his hands, which reach 17 m ahead at 19 m). The street eye
          // stays 1.05 m over the road; the wide view's height and the target scale with him.
          .set(wide ? crumbleM(-0.3) : crumbleM(0.082), wide ? crumbleM(3.65) : 0.105 - crumbleM(1), Math.max(crumbleM(32), look.length()) * scale)
          .applyAxisAngle(up, theta)
        reset = false
      } else offset.subVectors(camera.position, controls.target).applyAxisAngle(up, theta - last)
      last = theta
      controls.target.copy(position).multiplyScalar(scale)
      controls.target.y += crumbleM(wide ? 1.11 : 1) + 0.036 * impact * sin(age * 43)
      camera.position.copy(controls.target).add(offset)
    },
  }
}

// One texture, oriented along the sun, combines soft cast and sole shadows.
// Rasterise the main joint spans only, independent of the SDF detail budget.
function footprints(root) {
  const w = 320,
    h = 88,
    coverage = new Uint8Array(w * h)
  const ground = new Mesh(new PlaneGeometry(80, 22), coverageShadow(coverage, w, h))
  const map = ground.material.map
  ground.renderOrder = -2
  ground.name = 'Crumble · footprint'
  root.add(ground)
  const u = new Vector3(),
    v = new Vector3(),
    basis = new Matrix4()
  const slope = hypot(0.77, 0.67) / 0.43
  function ellipse(x, y, rx, ry, opacity) {
    x = x * 4 + 36
    y = y * 4 + 44
    rx *= 4
    ry *= 4
    const x0 = max(0, Math.floor(x - rx)),
      x1 = min(w, Math.ceil(x + rx)),
      y1 = min(h, Math.ceil(y + ry))
    for (let j = max(0, Math.floor(y - ry)); j < y1; j++) {
      const a = 1 - ((j + 0.5 - y) / ry) ** 2
      for (let i = x0; i < x1; i++) {
        const k = j * w + i
        if (coverage[k] >= opacity) continue
        const t = min(1, 1.9 * (a - ((i + 0.5 - x) / rx) ** 2))
        if (t > 0) coverage[k] = max(coverage[k], opacity * t * t * (3 - 2 * t))
      }
    }
  }
  function sample(p, r) {
    const x = p[0] * u.x + p[2] * u.z,
      z = p[0] * v.x + p[2] * v.z
    ellipse(x + p[1] * slope, z, 2.5 * r + 0.13 * p[1], r + 0.1 * p[1], 112 - 1.7 * p[1])
  }
  const point = [0, 0, 0]
  function bone(a, b, r) {
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 3; j++) point[j] = a[j] + i * (b[j] - a[j]) * 0.25
      sample(point, r)
    }
  }
  return (yaw, s) => {
    u.set(-0.77, 0, 0.67).normalize().applyAxisAngle(up, -yaw)
    v.crossVectors(up, u)
    ground.quaternion.setFromRotationMatrix(basis.makeBasis(u, v, up))
    ground.position.copy(u).multiplyScalar(31).setY(0.038)
    coverage.fill(0)
    ellipse(0, 0, 7.5, 7.5, 53)
    bone(s.pelvis, s.chest, 4.6)
    bone(s.chest, s.head, 2.8)
    for (const side of ['left', 'right']) {
      const foot = s[side + 'Foot']
      bone(foot, s[side + 'Knee'], 1.3)
      bone(s[side + 'Knee'], s[side + 'Hip'], 1.7)
      bone(s[side + 'Shoulder'], s[side + 'Elbow'], 1.7)
      bone(s[side + 'Elbow'], s[side + 'Wrist'], 1.4)
      bone(s[side + 'Wrist'], s[side + 'Hand'], 1.1)
      for (const dz of [-1, 0, 1]) {
        const x = foot[0],
          z = foot[2] + dz
        ellipse(x * u.x + z * u.z, x * v.x + z * v.z, 2.1, 2.1, 199 * exp(-foot[1] * 2.8))
      }
    }
    map.needsUpdate = true
  }
}

// A single batch of plaza dust and leaves follows ballistic arcs after each
// stomp. Keep the source planted in city coordinates as the actor moves.
function debris(root, footways) {
  const count = 64,
    pieces = new InstancedMesh(new IcosahedronGeometry(1), new MeshBasicMaterial(), count)
  const mat = new Matrix4(),
    size = new Vector3(),
    turn = new Euler()
  pieces.name = 'Crumble · dust'
  pieces.frustumCulled = false
  pieces.count = 0
  root.add(pieces)
  const tones = [0x9a948a, 0x7d8a4e, 0xb8ad98, 0x8c6a3c].map((c) => new Color(c))
  for (let i = 0; i < count; i++) pieces.setColorAt(i, tones[i % 4])
  const anchor = new Vector3(),
    origin = new Vector3()
  const heights = new Float32Array(count)
  let start = -10, yaw = 0, big = false, limb = null
  function launch(time, position, heading, hand, heavy) {
    start = time
    yaw = heading
    big = heavy
    limb = hand.name
    anchor.fromArray(hand.end).setY(0).applyAxisAngle(up, yaw).add(position)
    // Sample the launch ring once. Each fragment keeps its own launch
    // height and direction in the street as the actor walks and turns.
    if (footways) {
      const radius = crumbleM(1.6)
      for (let i = 0; i < (big ? count : 15); i++) {
        const a = 2.39996 * i + yaw
        const x = anchor.x + sin(a) * radius, z = anchor.z + cos(a) * radius
        heights[i] = footways.heightAt(x, z, 0, anchor.y) - anchor.y
      }
    }
  }
  function draw(time, state) {
    let n = 0
    const t = time - start
    state.landing.age = t
    state.landing.hand = limb
    state.landing.heavy = big
    state.landing.impact = t < 1.8 ? (big ? 1 : 0.24) * exp(-t * 5.1) : 0
    if (t < 1.8 && root.visible) {
      origin.subVectors(anchor, state.position).applyAxisAngle(up, -state.yaw)
      for (let i = 0; i < (big ? count : 15); i++) {
        const a = 2.39996 * i + yaw - state.yaw,
          f = ((i * 37) % 67) / 67
        // the throw speed scales with the square root of his size (the same arc, scaled)
        const y = t * ((big ? 4.5 : 1.7) * Math.sqrt(CRUMBLE_SIZE) * (1 + 0.87 * f) - 4.905 * t)
        if (y < 0) continue
        const radius = crumbleM(1.6 + (1 - exp(-1.7 * t)) * (big ? 7 : 2.3) * (0.5 + f))
        const r = crumbleM(big ? 0.22 : 0.12) * (0.34 + f) * smooth(y + 0.09, 0, 0.29)
        mat.makeRotationFromEuler(turn.set(a + 6 * t, 11 * t - a, i + 3 * t))
        mat
          .scale(size.set(r, r * 0.7, r * 1.42))
          .setPosition(origin.x + sin(a) * radius, origin.y + heights[i] + y + 0.08, origin.z + cos(a) * radius)
        pieces.setMatrixAt(n++, mat)
      }
    }
    pieces.count = n
    if (n) pieces.instanceMatrix.needsUpdate = true
  }
  return { launch, draw }
}

// Crumble's field has two levels of detail (scripts/fields/crumble.mjs): the
// near level (every muscle, fat pad and the face; hair displacement in
// close-ups) and the far level (25 primitives), chosen each frame from his
// height on screen in pixels (field-gpu.js calls actor.level), with hysteresis.
const FAR_BELOW = 300,
  NEAR_ABOVE = 340,
  // Below this height on screen (view pixels, the last frame drawn) his anatomy and soft layers are not stepped: his
  // limbs stop, he still moves along his route (docs/performance-audit-20261215.md, section 10).
  STILL_BELOW = 8
/**
 * Crumble in a world. route, start: the closed route he patrols (world units of 10 m) and the lap fraction where
 * he begins. contact: the world's contact layer (engine/contact.js): he is a body in it, its corrections push him
 * off his route (decaying back) and its contacts make him flinch and look (and shake a tree he walks into).
 * unit: world units a metre (0.1 in the city worlds, 1 in a placed scene's metres). drive(dt) -> { x, z, yaw,
 * speed, alert, look, label, hit, heavy }: another model moves him (the encounter of spar-physics.js), not the route.
 * companion: Bramble walks with him (the street worlds). control: { sim, step(dt) -> { x, y, z, yaw, alert, label } }: a
 * controller that steps his body itself (the rooftop stand's whole-body control, worlds/rooftop-stand-sim.js): his
 * anatomy is its sim, and this file only draws it; held() (optional): true while that controller is paused (his clock stops). actor.away: he is elsewhere (that scene): not drawn, not stepped.
 */
export function startCrumble(world, doc = crumble, portrait, { route, start, contact = null, unit = scale, drive = null, companion = true, control = null } = {}) {
  const path = route ? track(route, start ?? 0) : wharf
  const { lap, phase } = path
  const parent = world.add('crumble', new Group())
  parent.scale.setScalar(unit)
  const overlay = new Group()
  parent.add(overlay)
  // the soft shadow is drawn as authored at 19 m, in a group scaled to his size (its signals scaled back)
  const shade = new Group()
  shade.scale.setScalar(CRUMBLE_SIZE)
  overlay.add(shade)
  const shadow = footprints(shade),
    dust = debris(overlay, world.footways),
    trees = reactiveTrees(world.scene)
  // The body: bones, Hill-type muscles, tendons and fat, stepped every frame
  // (src/engine/characters/anatomy.js); the field's channels come from it.
  // The body comes from the scene's physics section (physics.anatomy and physics.soft).
  const gaitInput = { speed: 0, alert: 0, look: 0 }
  const sim = control?.sim ?? createCrumbleC({ settle: 0, body: doc.physics.anatomy, soft: doc.physics.soft })
  if (!control?.sim) {
    // Keep the two seconds of preparation. A patrol enters already walking.
    // The ring driver still starts at rest.
    const steps = drive || control ? 0 : min(120, Math.round(60 * 0.75 * crumbleStride / crumbleWalk))
    sim.settle((120 - steps) / 60)
    for (let i = 0; i < steps; i++) {
      gaitInput.speed = crumbleWalk * smooth(i + 0.5, 0, steps)
      sim.step(1 / 60, gaitInput)
    }
  }
  const channels = {},
    signals = {},
    authored = {}
  // The soft tissue (bellies and fat) runs on the CPU until a WebGPU field pass draws him, then on the GPU:
  // the field's muscle and fat records come from the solver, their bounds grow by each part's reach.
  const soft = softRunner(sim.xp, { onMode: (mode) => (sim.softOn = mode) })
  let anatomy,
    farAnatomy,
    skinHidden = false,
    inside = null,
    far = false,
    elapsed = 10,
    next = 9.5,
    age = 10,
    heavy = false
  const ahead = new Vector3(),
    heading = new Vector3(),
    place = new Vector3(),
    push = new Vector3()
  // the contact layer's view of him (compound circles from crumble-c-body.js, 4.0e5 kg), and his reactions
  let flinch = 0,
    flinchLook = 0,
    shake = 0
  const contacts = []
  const body = contact?.add({
    id: 'crumble',
    kind: 'crumble',
    onContact(ev, other, sign) {
      // the contact point in his frame: he flinches (a short alert), looks at it, and a trunk he walks into shakes
      const dx = ev.x - actor.position.x,
        dz = ev.z - actor.position.z
      flinch = Math.max(flinch, Math.min(1, 0.3 + ev.speed / 2))
      flinchLook = Math.max(-0.6, Math.min(0.6, Math.atan2(dx * cos(actor.yaw) - dz * sin(actor.yaw), dx * sin(actor.yaw) + dz * cos(actor.yaw))))
      if (ev.kind === 'trunk') shake = 1
      contacts.push({ t: world.time, with: sign > 0 ? ev.b : ev.a, kind: ev.static ? ev.kind : other?.kind, speed: Math.round(ev.speed * 100) / 100 })
      while (contacts.length > 6) contacts.shift()
    },
  })
  // A swinging hand can close faster than the centre travels. A
  // conservative reach for planning only. Contacts use the live limb.
  if (body) body.reach = crumbleM(6)
  const actor = (world.crumble = {
    position: new Vector3(),
    yaw: 0,
    speed: crumbleWalk,
    distance: 0,
    alert: 0,
    impact: 0,
    landing: { impact: 0, age: 10, hand: null, heavy: false },
    age: 0,
    heavy: false,
    label: 'Patrol',
    height: crumbleCHeight,
    light: null,
    fieldProgram: null,
    far: false,
    sim,
    cue: () => challenge(world.time),
    // Choose the level of detail from his height on screen (hysteresis).
    level(eye, camera, height) {
      if (!anatomy || !farAnatomy) return
      parent.getWorldPosition(place)
      const pixels = screenHeight(eye, place, crumbleCHeight * unit, camera, height)
      actor.pixels = pixels
      const want = far ? pixels < NEAR_ABOVE : pixels < FAR_BELOW
      if (want !== far) {
        far = want
        ;(far ? farAnatomy : anatomy).setChannels(channels)
      }
      anatomy.visible = !far && !skinHidden
      farAnatomy.visible = far && !skinHidden
      actor.far = far
      actor.fieldProgram = (far ? farAnatomy : anatomy).program
    },
    footing() {
      if (!world.footways || this.away || this.pixels < STILL_BELOW || drive || control) return null
      const c = cos(this.yaw), s = sin(this.yaw), p = this.position
      const pads = {}
      for (const limb of sim.limbs) {
        const x = p.x + c * limb.end[0] + s * limb.end[2]
        const z = p.z - s * limb.end[0] + c * limb.end[2]
        const rise = world.footways.heightAt(x, z, limb.radius, p.y) - p.y
        pads[limb.name] = { rise_m: rise, support_m: limb.support, load_n: limb.force[1] }
      }
      return pads
    },
    sense() {
      return {
        landing: { ...this.landing },
        footing: this.footing(),
        position: this.position.toArray(),
        yaw: this.yaw,
        speed: this.speed,
        alert: this.alert,
        label: this.label,
        distance: this.distance,
        impact: this.impact,
        goal: this.goal,
        contacts: contacts.slice(),
      }
    },
  })
  // A goal on his route (the patrol, worlds/moglob-patrol.js): route metres, walked the shorter way round.
  let goal = null,
    goalLabel = 'On his way',
    along = 1,
    awaitingStomp = false
  const near = new Vector3()
  /** Go along the route to the point of it nearest (x, z) (metres); label while on the way. Returns route metres to go. */
  actor.goTo = (x, z, label = 'On his way') => {
    let best = Infinity,
      at = 0
    const n = 512
    for (let i = 0; i < n; i++) {
      path.route.getPointAt(i / n, near)
      const d = (near.x * 10 - x) ** 2 + (near.z * 10 - z) ** 2
      if (d < best) {
        best = d
        at = i / n
      }
    }
    // the same point of the lap, the shorter way round from where he is
    const lapAt = (((at - phase(0)) % 1) + 1) % 1
    const here = ((actor.distance % lap) + lap) % lap
    let delta = lapAt * lap - here
    if (delta > lap / 2) delta -= lap
    if (delta < -lap / 2) delta += lap
    goal = actor.distance + delta
    goalLabel = label
    return Math.abs(delta)
  }
  /** Back to his patrol (forwards along the route). */
  actor.release = () => {
    goal = null
    along = 1
  }
  Object.defineProperty(actor, 'goal', { get: () => (goal == null ? null : { left_m: Math.abs(goal - actor.distance), label: goalLabel }), enumerable: true })
  function challenge(time) {
    if (elapsed < 1.94) return false
    elapsed = 0
    awaitingStomp = false
    next = time + 19
    actor.label = 'Winding up'
    return true
  }
  actor.camera = crumbleCamera(actor, path)
  function pose(look) {
    crumbleChannels(sim, channels, doc.physics.channels.shapes)
    crumbleSignals(sim, signals)
    // the glowing saddle lights the hair around it (a point light in the actor frame)
    const glow = sim.trunkPoint(crumbleM([0, 5.2, -2.2]))
    actor.light = [glow[0], glow[1], glow[2], 0.35 * channels.glow]
    void look
  }
  const raiseArms = () => smooth(elapsed, 0.26, 0.91) * (1 - smooth(elapsed, 1.32, 1.5))
  const leftHand = sim.limb('foreL'), rightHand = sim.limb('foreR')
  let leftPlant = leftHand.touchdowns, rightPlant = rightHand.touchdowns
  const strike = new Vector3(), direction = new Vector3()
  function advanceBody(dt, alert, reaction, look, time, intermediate = false) {
    gaitInput.speed = actor.speed
    gaitInput.alert = max(alert, 0.45 * reaction)
    gaitInput.look = max(-0.6, min(0.6, look))
    sim.step(dt, gaitInput)
    if (drive) return
    // Speculative contact can precede load. Fire once, even if a held pad unloads briefly.
    const left = leftHand.touchdowns !== leftPlant && leftHand.force[1] > 0
    const right = rightHand.touchdowns !== rightPlant && rightHand.force[1] > 0
    if (left) leftPlant = leftHand.touchdowns
    if (right) rightPlant = rightHand.touchdowns
    if (!(left || right)) return
    const stomp = awaitingStomp
    if (!stomp) {
      if (actor.speed <= 0.3 * crumbleWalk || elapsed < 2.45) return
      heavy = false
      age = 0
    }
    awaitingStomp = false
    const hand = left && (!right || leftHand.force[1] >= rightHand.force[1]) ? leftHand : rightHand
    if (intermediate) {
      const u = phase(actor.distance)
      path.route.getPointAt(u, strike).multiplyScalar(10).add(push)
      path.route.getTangentAt(u, direction)
      dust.launch(time, strike, atan2(along * direction.x, along * direction.z), hand, stomp)
    } else dust.launch(time, actor.position, actor.yaw, hand, stomp)
  }
  function move(t, dt) {
    const still = !world.simulationEye && actor.pixels < STILL_BELOW
    let drivenHit = 0, lastStep = dt
    // Keep distance and phase tied to the same speed integral. Substeps
    // preserve impacts even if the browser can only present a few frames.
    for (let left = dt; left > 1e-10;) {
      const h = min(left, 1 / 60)
      if (t - left >= next - 1e-10) challenge(t - left)
      const old = elapsed
      elapsed += h
      left -= h
      age += h
      const stop = smooth(elapsed, 0, 0.43) * (1 - smooth(elapsed, 1.94, 2.86))
      // a goal on the route (goTo): he walks the shorter way round to it, slows over his last 12 m and stands there
      const togo = goal == null || drive ? Infinity : goal - actor.distance
      const arrive = togo === Infinity ? 1 : smooth(Math.abs(togo), crumbleM(0.3), crumbleM(12))
      if (togo !== Infinity) along = togo < 0 ? -1 : 1
      actor.speed = crumbleWalk * (1 - stop) * arrive
      actor.distance += actor.speed * h * along
      if (!control && !drive && old < 1.5 && elapsed >= 1.5) {
        // Preserve the challenge cue for agents and Bramble. The visible
        // impact waits for the first hand that carries weight on landing.
        heavy = true
        age = 0
        awaitingStomp = !still
      }
      if (still) awaitingStomp = false
      if (!control && !drive && !still) {
        // Use every route interval, including the changing speed during a stomp.
        // The final interval gets the new steering direction below.
        lastStep = h
        if (left > 1e-10) advanceBody(h, raiseArms(), flinch * exp(-2.5 * (dt - left)), gaitInput.look, t - left, true)
      }
    }
    actor.alert = raiseArms()
    actor.label =
      elapsed < 0.91 ? 'Winding up' : elapsed < 1.5 ? 'Arms up' : elapsed < 2.45 ? 'Stomp' : goal == null ? 'Patrol' : actor.speed < 0.05 * crumbleWalk ? 'Standing guard' : goalLabel
    let look
    if (control) {
      const d = control.step(dt)
      actor.position.set(d.x, d.y ?? 0, d.z)
      actor.yaw = d.yaw
      actor.speed = 0
      actor.alert = d.alert ?? 0
      actor.label = d.label ?? actor.label
      // no stomps from the walk's clock: his hands and feet hold a roof
      look = 0
    } else if (drive) {
      // another model moves him (spar-physics.js createMelee): position, heading, speed, alert and the slams
      const d = drive(dt)
      actor.position.set(d.x, d.y ?? 0, d.z)
      actor.yaw = d.yaw
      actor.speed = d.speed
      actor.alert = d.alert
      actor.label = d.label
      if (d.hit) {
        drivenHit = d.hit
        heavy = !!d.heavy
        age = 0
      }
      look = d.look ?? 0
    } else {
      const u = phase(actor.distance)
      path.route.getPointAt(u, actor.position).multiplyScalar(10)
      path.route.getTangentAt(u, heading)
      path.route.getTangentAt(u + (11 * along) / lap, ahead)
      // walking the route backwards (to a goal behind him) he faces the other way
      if (along < 0) {
        heading.negate()
        ahead.negate()
      }
      actor.yaw = atan2(heading.x, heading.z)
      const steering = atan2(ahead.x * heading.z - ahead.z * heading.x, ahead.dot(heading))
      look = 0.51 * steering + 0.27 * sin(t * 0.68) + 0.1 * cos(t * 1.4)
    }
    if (body) {
      // last step's correction (a wall, a trunk, a body) pushes him off the route; it decays back in about 2 s
      push.x += body.dx
      push.z += body.dz
      body.dx = body.dz = 0
      push.multiplyScalar(exp(-0.5 * dt))
      actor.position.x += push.x
      actor.position.z += push.z
      body.vx = dt > 0 ? (actor.position.x - body.x) / dt : 0
      body.vz = dt > 0 ? (actor.position.z - body.z) / dt : 0
      body.x = actor.position.x
      body.z = actor.position.z
      body.yaw = actor.yaw
    }
    flinch *= exp(-2.5 * dt)
    shake *= exp(-1.5 * dt)
    look += flinch * flinchLook
    parent.position.copy(actor.position).multiplyScalar(unit)
    parent.rotation.y = actor.yaw
    if (dt > 0 && !control && !still) advanceBody(lastStep, actor.alert, flinch, look, t)
    actor.age = age
    actor.heavy = heavy
    actor.impact = (heavy ? 1 : 0.24) * exp(-age * 5.1)
    if (!still) soft.advance(dt)
    pose(look)
    if (body) {
      // his hands and feet in the contact layer: the anatomy's limb ends (metres, his frame, +z forward)
      const ends = ['leftHand', 'rightHand', 'leftFoot', 'rightFoot']
      for (let i = 0; i < 4; i++) {
        const e = signals[ends[i]]
        if (!e) continue
        body.parts[3 + i][0] = e[0]
        body.parts[3 + i][1] = e[2]
        // The moving pad is not a solid column down to the ground.
        if (world.simulationEye) body.parts[3 + i][3] = Math.max(0, e[1] - body.parts[3+i][2])
      }
    }
    inside?.frame()
    ;(far ? farAnatomy : anatomy).setChannels(channels)
    actor.fieldProgram ??= anatomy.program
    overlay.visible =
      parent.visible && !anatomy.program.soloLayer && anatomy.program.visibleGroups.length > 0
    if (overlay.visible) {
      for (const k in signals) authored[k] = signals[k].map((v) => v / CRUMBLE_SIZE)
      shadow(actor.yaw, authored)
    }
    if (drivenHit) dust.launch(t, actor.position, actor.yaw, drivenHit === 1 ? leftHand : rightHand, heavy)
    dust.draw(t, actor)
    trees?.step(dt, parent, { gust: Math.max(actor.landing.impact, 0.6 * shake) })
  }
  function setGraph(graph) {
    const next = implicit(graph)
    pose(0)
    next.setChannels(channels)
    anatomy?.dispose()
    anatomy = next
    soft.attach(anatomy.program)
    anatomy.visible = !far && !skinHidden
    parent.add(anatomy)
    if (!far) actor.fieldProgram = anatomy.program
    move(inside?.clock.time ?? world.time, 0)
    world.revision++
  }
  farAnatomy = implicit(crumbleFar)
  soft.attach(farAnatomy.program)
  world.cleanup?.(() => soft.dispose())
  farAnatomy.visible = false
  parent.add(farAnatomy)
  setGraph(doc)
  world.character = {
    getGraph: () => structuredClone(anatomy.lucidDocument),
    setGraph,
    get anatomy() {
      return anatomy
    },
  }
  // The anatomy panel (docs/anatomy-panel-20261215.md): his state as data, the x-ray, his own clock.
  const reach = {}
  JSON.stringify(doc.defs, (k, x) => {
    if (x?.id && x.params?.reach?.args) reach[x.id] = x.params.reach.args[0]
    return x
  })
  inside = registerAnatomy(world, {
    id: 'crumble',
    name: 'Crumble',
    height: crumbleCHeight,
    object: parent,
    read: () => readAnatomy(sim, { id: 'crumble', name: 'Crumble', height: crumbleCHeight }),
    skins: () => [anatomy?.program, farAnatomy?.program],
    hideSkin(on) {
      skinHidden = on
      anatomy.visible = !far && !on
      farAnatomy.visible = far && !on
    },
    soft,
    reach,
  })
  if (control?.held) inside.clock.held = control.held
  let wasAway = false
  world.animate((t, dt) => {
    // away (he is on the roof of One Canada Square, the rooftop stand): not drawn and not stepped here
    if (!!actor.away !== wasAway) {
      wasAway = !!actor.away
      parent.visible = !wasAway
      world.revision++
    }
    // his own clock (the panel's pause, step and rate; held by a scene that drives him and is paused): his time
    // too, so the look's sway and the soft layer stop with him
    const step = inside.clock.tick(dt)
    if (!actor.away) move(inside.clock.time, step)
  })
  if (body) world.cleanup?.(() => contact.remove('crumble'))
  const roadPoint = (metres, out) => path.route.getPointAt(phase(metres), out).multiplyScalar(10)
  if (companion) actor.companion = addStreetBramble(world, roadPoint, portrait, { contact })
  const p = parent.position
  return {
    camera: [p.x, p.y + 0.105, p.z + crumbleM(3.3)],
    target: [p.x, p.y + crumbleM(1), p.z],
    min: 0.24,
    max: 34,
    near: 0.022,
    far: 540,
    ground: 0.418,
    fov: 65,
    portraitZoom: 12,
  }
}
