import {
  Group,
  Vector3,
  DataTexture,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  MathUtils,
} from 'three'
import { implicit } from '../engine/implicit.js'
import fox from '../../public/wildlife/fox.json' with { type: 'json' }
import gull from '../../public/wildlife/gull.json' with { type: 'json' }
import { foxRun, gullRun } from './wharf-life.js'
import { wharfFlock } from './wharf-flock.js'
import { meadow } from './meadow.js'

const definitions = { fox, gull }
const scale = 0.1,
  up = new Vector3(0, 1, 0)

// The field and contact overlay share the same pose. Each sole projects a
// tight shadow on the ground, receding as the limb leaves its support.
export function contacts(bird, donkey = false) {
  const root = new Group(),
    size = 48,
    texels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const u = (2 * ((i % size) + 0.5)) / size - 1,
      v = (2 * (Math.floor(i / size) + 0.5)) / size - 1
    texels[i * 4 + 3] = Math.round(220 * Math.max(0, 1 - u * u - v * v) ** 2)
  }
  const map = new DataTexture(texels, size, size)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  const plane = new PlaneGeometry(2, 2)
  plane.rotateX(-Math.PI * 0.5)
  function blob(x, z, w, h, alpha) {
    const mesh = new Mesh(
      plane,
      new MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: alpha, fog: false }),
    )
    mesh.renderOrder = -1
    mesh.position.set(x, 0.005, z)
    mesh.scale.set(w, 1, h)
    root.add(mesh)
    return mesh
  }
  const shade = donkey
    ? blob(0, 0, 0.92, 1.63, 0.76)
    : bird
      ? blob(0, 0, 0.23, 0.43, 0.74)
      : blob(0, 0.02, 0.35, 0.64, 0.73)
  const paws = []
  if (!bird) {
    if (!donkey) blob(0, -0.395, 0.19, 0.37, 0.29)
    for (const side of [1, -1])
      for (const fore of [true, false])
        paws.push([donkey ? blob(0, 0, 0.24, 0.32, 0.94) : blob(0, 0, 0.07, 0.105, 0.92), side, fore])
  }
  function update(motion) {
    if (bird) {
      shade.material.opacity = 0.68 * motion.fold
    } else {
      if (motion.height != null) {
        const rising = MathUtils.smoothstep(motion.height, 0, 0.22)
        shade.material.opacity = 0.74 - 0.45 * rising
        shade.scale.set(0.35 + 0.1 * rising, 1, 0.64 + 0.15 * rising)
      }
      for (const [mesh, side, fore] of paws) {
        if (donkey) {
          const foot = motion.channels[(side > 0 ? 'left' : 'right') + (fore ? 'ForeFoot' : 'HindFoot')]
          mesh.position.set(side * foot[0], 0.015, foot[2])
          mesh.material.opacity = 0.95 * (1 - MathUtils.smoothstep(foot[1], 0, 0.21))
          continue
        }
        const delta = motion.channels[(side === 1 ? 'left' : 'right') + (fore ? 'ForePaw' : 'HindPaw')]
        mesh.position.x = side * ((fore ? 0.059 : 0.062) + delta[0])
        mesh.position.z = (fore ? 0.21 : -0.215) + delta[2]
        mesh.material.opacity =
          0.86 * (1 - MathUtils.smoothstep(delta[1] + (motion.height ?? 0), 0.005, 0.104))
      }
    }
  }
  return { root, update }
}

function animal(world, id, species, doc, street) {
  const bird = species === 'gull',
    motion = bird ? gullRun(street) : foxRun(street)
  const perch = street ? 3.98 : 8.3
  const parent = world.add(id, new Group())
  parent.scale.setScalar(scale)
  const shade = contacts(bird)
  parent.add(shade.root)
  let model
  function sync() {
    const { position, yaw, pitch, bank } = motion
    model.position.copy(position)
    model.rotation.set(pitch, yaw, bank, 'YXZ')
    model.setChannels(motion.channels)
    shade.root.position.set(position.x, bird ? perch : position.y, position.z)
    shade.root.rotation.y = yaw
    shade.root.visible =
      (!bird || motion.fold > 0.01) && !model.program.soloLayer && model.program.visibleGroups.length > 0
    if (shade.root.visible) shade.update(motion)
  }
  function setGraph(graph) {
    const next = implicit(graph)
    next.setChannels(motion.channels)
    model?.dispose()
    model = next
    parent.add(model)
    sync()
    world.revision++
  }
  setGraph(doc)
  return {
    parent,
    motion,
    species,
    setGraph,
    getGraph: () => structuredClone(model.lucidDocument),
    get anatomy() {
      return model
    },
    step(dt, threat) {
      motion.step(dt, threat)
      if (parent.visible) sync()
    },
  }
}

function tracker(subject) {
  const bird = subject.species === 'gull'
  let wide = false,
    reset = true,
    lastYaw = 0,
    previousDistance = 1
  const offset = new Vector3()
  return {
    get wide() {
      return wide
    },
    toggle() {
      wide = !wide
      reset = true
    },
    home() {
      wide = false
      reset = true
    },
    follow(camera, controls) {
      const { position, yaw, fold } = subject.motion
      const range = bird ? 2.43 - 0.97 * fold : 1.84
      const d = scale * range * (wide ? 2.05 : 1)
      // Camera heading is relative to the animal. Moving the target leaves
      // a user's orbit and dolly in place when the animal changes direction.
      if (reset) {
        const tilt = wide ? 0.28 : bird ? 0.11 : 0.069
        const side = wide ? -1.89 : bird ? 0.63 : 0.98
        offset.setFromSphericalCoords(d, Math.PI / 2 - tilt, yaw + side)
        reset = false
      } else
        offset
          .subVectors(camera.position, controls.target)
          .applyAxisAngle(up, yaw - lastYaw)
          .multiplyScalar(d / previousDistance)
      controls.target.copy(position).multiplyScalar(scale)
      controls.target.y += scale * (bird ? 0.02 : 0.325)
      const center = bird ? 0 : -0.04
      controls.target.x += scale * center * Math.sin(yaw)
      controls.target.z += scale * center * Math.cos(yaw)
      camera.position.copy(controls.target).add(offset)
      lastYaw = yaw
      previousDistance = d
    },
  }
}

export function addWildlife(world, focus, edits = new Map()) {
  const selected = Object.hasOwn(definitions, focus) ? focus : null
  const actors = {}
  // Keep the focused anatomy first in the definition picker.
  for (const species of selected === 'gull' ? ['gull', 'fox'] : ['fox', 'gull']) {
    actors[species] = animal(world, species, species, edits.get(species) ?? definitions[species], false)
  }
  for (const species of ['fox', 'gull']) {
    const id = species + 'Street'
    actors[id] = animal(world, id, species, edits.get(species) ?? definitions[species], true)
  }
  const flockLayer = world.add('wharfBirds', new Group())
  flockLayer.scale.setScalar(scale)
  const flock = wharfFlock(flockLayer)
  const clearing = world.add('meadow', meadow())
  clearing.scale.setScalar(scale)
  const subject = actors[selected]
  const camera = subject ? tracker(subject) : null
  const threat = {}
  world.wildlife = { actors, subject, camera, flock, focus: selected }
  world.animate((t, dt) => {
    const dragon = world.objects.get('dragon')
    const giant =
      world.crumble &&
      world.objects.get('crumble')?.visible &&
      world.character.anatomy.program.visibleGroups.length > 0
    const seen = giant || (dragon?.visible && world.dragon?.anatomy.program.visibleGroups.length > 0)
    if (giant) {
      const {
        position: { x, y, z },
        alert,
        impact,
      } = world.crumble
      Object.assign(threat, { x, y, z, fire: Math.max(alert, impact) })
    } else if (seen) {
      const p = dragon.position
      Object.assign(threat, {
        x: p.x / scale,
        y: p.y / scale,
        z: p.z / scale,
        fire: world.fieldView().pose.fire,
      })
    }
    for (const creature of Object.values(actors)) creature.step(dt, seen ? threat : null)
    if (flockLayer.visible) flock.step(t, dt, seen ? threat : null)
  })
  if (!subject) return null
  world.character = {
    get anatomy() {
      return subject.anatomy
    },
    getGraph: subject.getGraph,
    setGraph(doc) {
      subject.setGraph(doc)
      actors[selected + 'Street'].setGraph(doc)
    },
  }
  const pos = subject.motion.position.clone().multiplyScalar(scale)
  return {
    camera: pos
      .clone()
      .add(new Vector3(0.14, 0.05, 0.16))
      .toArray(),
    target: pos.toArray(),
    ground: subject.species === 'gull' ? 0.838 : 0.39,
    near: 0.0018,
    far: 550,
    min: 0.051,
    max: 22,
    fov: 42,
    portraitZoom: 34,
  }
}
