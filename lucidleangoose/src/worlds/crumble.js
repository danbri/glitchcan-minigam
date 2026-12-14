import { addStreetBramble } from './street-bramble.js'
import {
  Group,
  Vector3,
  MathUtils,
  DataTexture,
  LinearFilter,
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
import { crumblePose, crumbleStride } from './crumble-pose.js'
import { reactiveTrees } from './reactive-trees.js'
import crumble from '../../public/wildlife/crumble.json' with { type: 'json' }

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
      const { position, distance, impact, age } = actor
      route
        .getPointAt(phase(distance + (wide ? 22 : 33)), look)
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
          .set(wide ? -0.3 : 0.082, wide ? 3.65 : -0.895, look.length() * scale)
          .applyAxisAngle(up, theta)
        reset = false
      } else offset.subVectors(camera.position, controls.target).applyAxisAngle(up, theta - last)
      last = theta
      controls.target.copy(position).multiplyScalar(scale)
      controls.target.y += (wide ? 1.11 : 1) + 0.036 * impact * sin(age * 43)
      camera.position.copy(controls.target).add(offset)
    },
  }
}

// One texture, oriented along the sun, combines soft cast and sole shadows.
// Rasterise the main joint spans only, independent of the SDF detail budget.
function footprints(root) {
  const w = 320,
    h = 88,
    rgba = new Uint8Array(w * h * 4)
  const map = new DataTexture(rgba, w, h)
  map.magFilter = map.minFilter = LinearFilter
  const ground = new Mesh(
    new PlaneGeometry(80, 22),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }),
  )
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
        const k = (j * w + i) * 4 + 3
        if (rgba[k] >= opacity) continue
        const t = min(1, 1.9 * (a - ((i + 0.5 - x) / rx) ** 2))
        if (t > 0) rgba[k] = max(rgba[k], opacity * t * t * (3 - 2 * t))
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
    rgba.fill(0)
    ellipse(0, 0, 7.5, 7.5, 53)
    bone(s.pelvis, s.chest, 3.65)
    bone(s.chest, s.head, 3)
    for (const side of ['left', 'right']) {
      const foot = s[side + 'Foot']
      bone(foot, s[side + 'Knee'], 1.32)
      bone(s[side + 'Knee'], s[side + 'Hip'], 1.61)
      bone(s[side + 'Shoulder'], s[side + 'Elbow'], 1.15)
      bone(s[side + 'Elbow'], s[side + 'Wrist'], 1.32)
      for (const dz of [-1, 0, 1]) {
        const x = foot[0],
          z = foot[2] + dz
        ellipse(x * u.x + z * u.z, x * v.x + z * v.z, 2.1, 2.1, 199 * exp(-foot[1] * 2.8))
      }
    }
    map.needsUpdate = true
  }
}

// A single batch of tumbling crumbs follows ballistic arcs after each
// impact. Keep the source planted in city coordinates as the actor moves.
function debris(root) {
  const count = 64,
    pieces = new InstancedMesh(new IcosahedronGeometry(1), new MeshBasicMaterial(), count)
  const mat = new Matrix4(),
    size = new Vector3(),
    turn = new Euler()
  pieces.name = 'Crumble · toasted crumbs'
  pieces.frustumCulled = false
  pieces.count = 0
  root.add(pieces)
  const tones = [0xf3ce93, 0xc47536, 0xffe6c3, 0xa54820].map((c) => new Color(c))
  for (let i = 0; i < count; i++) pieces.setColorAt(i, tones[i % 4])
  const anchor = new Vector3(),
    origin = new Vector3()
  return (state, s, hit) => {
    if (hit) {
      const foot = hit === 1 ? s.leftFoot : s.rightFoot
      anchor.fromArray(foot).setY(0.1).applyAxisAngle(up, state.yaw).add(state.position)
    }
    let n = 0
    const t = state.age
    if (t < 1.8) {
      origin.subVectors(anchor, state.position).applyAxisAngle(up, -state.yaw)
      const big = state.heavy
      for (let i = 0; i < (big ? count : 15); i++) {
        const a = 2.39996 * i,
          f = ((i * 37) % 67) / 67
        const y = t * ((big ? 4.5 : 1.7) * (1 + 0.87 * f) - 4.905 * t)
        if (y < 0) continue
        const radius = 1.6 + (1 - exp(-1.7 * t)) * (big ? 7 : 2.3) * (0.5 + f)
        const r = (big ? 0.22 : 0.12) * (0.34 + f) * smooth(y + 0.09, 0, 0.29)
        mat.makeRotationFromEuler(turn.set(a + 6 * t, 11 * t - a, i + 3 * t))
        mat
          .scale(size.set(r, r * 0.7, r * 1.42))
          .setPosition(origin.x + sin(a) * radius, y + 0.08, origin.z + cos(a) * radius)
        pieces.setMatrixAt(n++, mat)
      }
    }
    pieces.count = n
    if (n) pieces.instanceMatrix.needsUpdate = true
  }
}

export function startCrumble(world, doc = crumble, portrait, { route, start } = {}) {
  const path = route ? track(route, start ?? 0) : wharf
  const { lap, phase } = path
  const parent = world.add('crumble', new Group())
  parent.scale.setScalar(scale)
  const overlay = new Group()
  parent.add(overlay)
  const shadow = footprints(overlay),
    dust = debris(overlay),
    trees = reactiveTrees(world.scene)
  let anatomy,
    elapsed = 10,
    next = 9.5,
    age = 10,
    heavy = false
  const ahead = new Vector3(),
    heading = new Vector3()
  const actor = (world.crumble = {
    position: new Vector3(),
    yaw: 0,
    speed: 3.8,
    distance: 0,
    alert: 0,
    impact: 0,
    age: 0,
    heavy: false,
    label: 'Patrol',
    cue: () => challenge(world.time),
    sense() {
      return {
        position: this.position.toArray(),
        yaw: this.yaw,
        speed: this.speed,
        alert: this.alert,
        label: this.label,
        distance: this.distance,
        impact: this.impact,
      }
    },
  })
  function challenge(time) {
    if (elapsed < 1.94) return false
    elapsed = 0
    next = time + 19
    actor.label = 'Winding up'
    return true
  }
  actor.camera = crumbleCamera(actor, path)
  function move(t, dt) {
    let hit = 0
    // Keep distance and phase tied to the same speed integral. Substeps
    // preserve impacts even if the browser can only present a few frames.
    for (let left = dt; left > 1e-10;) {
      const h = min(left, 1 / 60)
      if (t - left >= next) challenge(t - left)
      const old = elapsed
      elapsed += h
      left -= h
      age += h
      const stop = smooth(elapsed, 0, 0.43) * (1 - smooth(elapsed, 1.94, 2.86))
      actor.speed = 3.8 * (1 - stop)
      const previous = Math.floor((actor.distance * 2) / crumbleStride)
      actor.distance += actor.speed * h
      const step = Math.floor((actor.distance * 2) / crumbleStride)
      if (old < 1.5 && elapsed >= 1.5) {
        heavy = true
        age = 0
        hit = 1
      } else if (step !== previous && actor.speed > 1) {
        heavy = false
        age = 0
        hit = step % 2 ? -1 : 1
      }
    }
    actor.age = age
    actor.heavy = heavy
    actor.impact = (heavy ? 1 : 0.24) * exp(-age * 5.1)
    actor.alert = smooth(elapsed, 0.26, 0.91) * (1 - smooth(elapsed, 1.32, 1.5))
    actor.label =
      elapsed < 0.91 ? 'Winding up' : elapsed < 1.5 ? 'Towering' : elapsed < 2.45 ? 'Stomp' : 'Patrol'
    const u = phase(actor.distance)
    path.route.getPointAt(u, actor.position).multiplyScalar(10)
    path.route.getTangentAt(u, heading)
    path.route.getTangentAt(u + 11 / lap, ahead)
    actor.yaw = atan2(heading.x, heading.z)
    const steering = atan2(ahead.x * heading.z - ahead.z * heading.x, ahead.dot(heading))
    const look = 0.51 * steering + 0.27 * sin(t * 0.68) + 0.1 * cos(t * 1.4)
    parent.position.copy(actor.position).multiplyScalar(scale)
    parent.rotation.y = actor.yaw
    const signals = crumblePose({
      time: t,
      distance: actor.distance,
      speed: actor.speed,
      alert: actor.alert,
      look,
    })
    anatomy.setChannels(signals)
    overlay.visible =
      parent.visible && !anatomy.program.soloLayer && anatomy.program.visibleGroups.length > 0
    if (overlay.visible) {
      shadow(actor.yaw, signals)
    }
    if (hit || overlay.visible) dust(actor, signals, hit)
    trees?.step(dt, parent, { gust: actor.impact })
  }
  function setGraph(graph) {
    const next = implicit(graph)
    next.setChannels(
      crumblePose({
        time: world.time,
        distance: actor.distance,
        speed: actor.speed,
        alert: actor.alert,
      }),
    )
    anatomy?.dispose()
    anatomy = next
    parent.add(anatomy)
    move(world.time, 0)
    world.revision++
  }
  setGraph(doc)
  world.character = {
    getGraph: () => structuredClone(anatomy.lucidDocument),
    setGraph,
    get anatomy() {
      return anatomy
    },
  }
  world.animate(move)
  const roadPoint = (metres, out) => path.route.getPointAt(phase(metres), out).multiplyScalar(10)
  actor.companion = addStreetBramble(world, roadPoint, portrait)
  const p = parent.position
  return {
    camera: [p.x, p.y + 0.105, p.z + 3.3],
    target: [p.x, p.y + 1, p.z],
    min: 0.24,
    max: 34,
    near: 0.022,
    far: 540,
    ground: 0.418,
    fov: 65,
    portraitZoom: 12,
  }
}
