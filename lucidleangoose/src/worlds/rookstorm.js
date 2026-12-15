import * as T from 'three'
import { london } from './london.js'
import { createArcs } from './rook-arcs.js'
import { createDuel } from './rook-duel.js'
import { duelShots } from './rook-views.js'
import { createWizard, rivalColors } from './rook-wizard.js'
import { createFlight, roosts, roof } from './rook-flight.js'
import { createRookAudio } from './rook-audio.js'
import { random } from '../engine/nature.js'

const { sin, cos, exp, PI } = Math
const white = new T.Color(0xffffff)
const colors = [0x49dbff, 0xff8542]
const point = new T.Vector3()
function lit(material) {
  material.fog = false
  material.userData.nightLit = true
  return material
}
function aureole() {
  const n = 96,
    pixels = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const d = Math.hypot(((i % n) + 0.5) / n - 0.5, (Math.floor(i / n) + 0.5) / n - 0.5) * 2
    pixels.set(
      [
        255,
        255,
        255,
        Math.min(255, 255 * (exp(-d * d * 155) + 0.57 * exp(-d * d * 13) + 0.11 * exp(-d * d * 4))),
      ],
      4 * i,
    )
  }
  const map = new T.DataTexture(pixels, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
function flare(map, color) {
  return new T.Sprite(
    lit(
      new T.SpriteMaterial({
        map,
        color,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )
}

// Broken arcs, brass graduations and a stellar knot. All marks in one mesh.
function dial(color) {
  const points = []
  function chord(x, y, u, v, w) {
    const a = Math.atan2(v - y, u - x),
      dx = w * sin(a),
      dy = -w * cos(a)
    points.push(
      x - dx,
      y - dy,
      0,
      x + dx,
      y + dy,
      0,
      u - dx,
      v - dy,
      0,
      u - dx,
      v - dy,
      0,
      x + dx,
      y + dy,
      0,
      u + dx,
      v + dy,
      0,
    )
  }
  function link(a, r, b, s, w) {
    chord(cos(a) * r, sin(a) * r, cos(b) * s, sin(b) * s, w)
  }
  const d = PI / 72
  for (let i = 0; i < 144; i++) {
    const a = i * d
    link(a, 0.96, a + d, 0.96, 0.007)
    if (i % 12 < 8) link(a, 1, a + d, 1, 0.004)
    if (i % 2 === 0) link(a, 0.917, a, i % 6 === 0 ? 0.829 : 0.887, 0.007)
    if (i % 18 === 0) {
      link(a, 0.804, a + 54 * d, 0.804, 0.005)
      link(a, 0.82, a + 2 * d, 0.68, 0.009)
      link(a, 0.82, a - 2 * d, 0.68, 0.009)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  return new T.Mesh(
    geo,
    lit(
      new T.MeshBasicMaterial({
        color,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    ),
  )
}
function charms(i, map, color = colors[i]) {
  const root = new T.Group()
  const glow = flare(map, color),
    halo = flare(map, color),
    ward = dial(color),
    ring = dial(color)
  const pad = new T.Mesh(
    new T.CylinderGeometry(0.54, 0.57, 0.134, 56),
    lit(new T.MeshBasicMaterial({ color: 0x192235 })),
  )
  pad.position.y = -0.065
  ring.rotation.x = -PI / 2
  ring.scale.setScalar(0.5)
  ring.position.y = 0.005
  halo.position.y = 0.53
  ward.position.set(0, 0.635, 0.51)
  const fire = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    lit(
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
    112,
  )
  fire.frustumCulled = false
  const m = new T.Matrix4(),
    rand = random(777 + i)
  const seeds = Array.from({ length: 112 }, () => [rand(), rand(), rand()])
  root.add(pad, glow, halo, ward, ring, fire)
  return {
    root,
    pad,
    ring,
    update(time, tip, c, hit, lite) {
      glow.position.copy(tip)
      const pulse = 0.5 + 0.5 * sin(c.chargePhase ?? 0)
      const load = c.energy ?? 0
      const energy = 0.56 * c.charge + c.cast + load * (0.34 + 0.53 * pulse)
      glow.scale.setScalar(0.58 + energy * 0.8)
      glow.material.opacity = 0.76 + 0.19 * sin(time * 10) + energy * 0.65
      halo.scale.setScalar(1.49 + hit * 0.75)
      halo.material.opacity = 0.095 + 0.11 * energy + 0.28 * hit
      ring.rotation.z = time * 0.21 + (c.spin ?? 0) * 0.18
      ring.material.color.setHex(color).lerp(white, load * 0.48)
      ring.material.opacity = 0.63 + 0.23 * energy + 0.16 * hit
      ward.rotation.set(0.14, -0.11, time * -0.62)
      ward.scale.setScalar(0.51 + 0.32 * hit)
      ward.visible = hit > 0.012
      ward.material.opacity = 0.89 * hit
      fire.count = lite ? 40 : 112
      for (let k = 0; k < fire.count; k++) {
        const [s, t, r] = seeds[k]
        const progress = (s + time * (0.62 + 0.46 * r)) % 1
        const a = t * 2 * PI + progress * 4.2
        const ray = k % 3 !== 0
        const radius = ray ? 0.021 + (0.16 + 0.25 * t) * progress : 0.25 + 0.23 * r
        const size = (0.003 + r * 0.009) * sin(progress * PI) * (1 + 0.58 * load)
        m.makeScale(size, size * (ray ? 1.3 : 2.6), size)
        if (ray)
          m.setPosition(
            tip.x + radius * sin(a),
            tip.y + radius * cos(a) + progress * (0.39 + 0.31 * c.charge),
            tip.z + progress * (0.13 + c.cast * 1.7),
          )
        else m.setPosition(radius * sin(a), progress * (1.19 + 0.64 * hit), radius * cos(a))
        fire.setMatrixAt(k, m)
      }
      fire.instanceMatrix.needsUpdate = true
    },
  }
}

const mid = roosts[0].clone().lerp(roosts[1], 0.5)
export const shots = [
  {
    label: 'Rooftops',
    camera: [-2.18, 16.34, 33.31],
    target: [-3.3, 17.05, mid.z],
    fov: 40,
    portraitZoom: 53,
  },
  {
    label: 'Frost',
    camera: [-4.42, 16.51, 27.21],
    target: [-5.89, 16.38, 25.44],
    fov: 42,
    portraitZoom: 32,
  },
  {
    label: 'Ember',
    camera: [-2.88, 16.47, 27.52],
    target: [-1.18, 16.39, 26.12],
    fov: 42,
    portraitZoom: 32,
  },
  {
    label: 'Above',
    camera: [-4.62, 24.5, 28.58],
    target: [mid.x, 16.84, mid.z],
    fov: 53,
    portraitZoom: 41,
  },
]
export async function rookstorm(world, sun, viewpoint, watch = false) {
  await london(world, sun, false, true, true)
  // Keep the night windows, geographic footprints and aerial imagery.
  // Water is far below and only needs the sky reflection at this altitude.
  world.preset = {
    ...world.preset,
    skyReflection: true,
    moonrise: true,
    planet: [-0.316, 0.335, -1],
    skySize: 768,
    top: [0.034, 0.046, 0.12],
    middle: [0.136, 0.235, 0.401],
    horizon: [0.59, 0.52, 0.525],
    ambient: 1.05,
    light: 1.1,
  }
  const battle = rookBattle(world, { watch })
  battle.viewIndex = Math.max(
    0,
    battle.shots.findIndex((s) => s.label.toLowerCase() === viewpoint),
  )
  return {
    min: 0.79,
    max: 80,
    near: 0.025,
    far: 700,
    ground: roof + 0.19,
    minScale: 0.62,
    ...battle.shots[battle.viewIndex],
  }
}

/**
 * The battle itself, in the Docklands frame at 0.1 world unit a metre (the London world's
 * and #moglob's frame): the two wizards on the roofs of Bank East, their charms, the
 * flocks (drawn by gpu-rooks.js from world.rooks) and the clash. watch: the duel game is
 * left out (the flight runs alone). `world` is a world or a placed scene's sub-world
 * (worlds/placed.js): add, animate, cleanup, scene, revision. Sets world.rooks.
 */
export function rookBattle(world, { watch = false } = {}) {
  let storage
  try {
    storage = globalThis.localStorage
  } catch {}
  const duel = watch ? null : createDuel(storage)
  const flight = duel ?? createFlight()
  const map = aureole()
  const wizards = [0, 1].map((i) => ({ root: world.add(i ? 'ember' : 'frost', new T.Group()) }))
  const layers = ['frostFlock', 'emberFlock'].map((id) => world.add(id, new T.Group()))
  const burst = world.add('confluence', flare(map, 0xffefce))
  burst.position.copy(mid)
  burst.position.y += 1.9
  const claimed = duel && world.add('claimed', new T.Group())
  const target = duel && dial(colors[0])
  if (target) world.scene.add(target)
  const arcs = duel && createArcs(map)
  if (arcs) {
    world.scene.add(arcs.root)
    world.cleanup(arcs.dispose)
  }
  const audio = createRookAudio()
  world.cleanup(() => audio.dispose())
  world.animate((time, dt) => flight.step(time, dt))
  function stage() {
    const level = duel?.level ?? 0
    const pair = duel?.roosts ?? roosts
    const scale = duel?.scale ?? 1
    battle.shots = level ? duelShots(duel) : shots
    if (duel) {
      duel.clouds[0].tint.setHex(colors[0])
      duel.clouds[1].tint.setHex(rivalColors[level])
      battle.rim = new T.Color(rivalColors[level]).lerp(new T.Color(0xffffff), 0.076).toArray()
      // Leave a rune on each older roof. The current duel still has only two casters.
      const owned = duel.owned
      while (claimed.children.length < owned.length) {
        const mark = dial(colors[0])
        mark.position.copy(owned[claimed.children.length].position)
        mark.position.y -= 0.064
        mark.rotation.x = -PI / 2
        mark.scale.setScalar(0.52)
        claimed.add(mark)
      }
      claimed.children.forEach((m, i) => (m.visible = i !== level && i !== level + 1))
    }
    wizards.forEach((actor, i) => {
      const { root } = actor
      const variant = i ? level : 0
      if (actor.variant !== variant) {
        if (actor.wizard) {
          actor.wizard.dispose()
          actor.fx.root.traverse((o) => {
            if (o.isInstancedMesh) o.dispose()
            if (!o.isSprite) o.geometry?.dispose()
            o.material?.dispose()
          })
          root.clear()
        }
        actor.variant = variant
        actor.wizard = createWizard(i, variant)
        actor.fx = charms(i, map, i ? rivalColors[variant] : colors[0])
        root.add(actor.wizard.root, actor.fx.root)
      }
      const other = pair[1 - i]
      root.position.copy(pair[i])
      root.rotation.y = Math.atan2(other.x - root.position.x, other.z - root.position.z)
      root.scale.setScalar(1.1 * scale)
      if (duel) {
        actor.fx.pad.scale.set(0.85 / scale, 1 / scale, 0.85 / scale)
        actor.fx.ring.scale.setScalar(0.43 / scale)
      }
    })
    world.revision++
  }
  const battle = (world.rooks = {
    flight,
    layers,
    audio,
    duel,
    immersive: false,
    advance(level) {
      if (!duel || !(level === undefined ? duel.advance() : duel.start(level))) return false
      stage()
      this.viewIndex = 0
      return true
    },
    prepare(camera, lite, height) {
      const scale = duel?.scale ?? 1
      const clouds = flight.clouds
      if (duel) {
        burst.position.copy(duel.collision)
        target.visible = duel.charging
        if (target.visible) {
          target.position.copy(duel.aimPoint)
          target.quaternion.copy(camera.quaternion)
          target.scale.setScalar((0.64 - 0.22 * duel.power) * scale)
          target.material.color.setHex(duel.aimValid ? 0x8ffff2 : 0xff665f)
          target.material.opacity = 0.81
        }
      }
      burst.scale.setScalar((0.2 + 3.1 * flight.flash) * scale)
      burst.material.opacity = flight.flash
      wizards.forEach(({ wizard, root, fx }, i) => {
        const c = clouds[i],
          hit = clouds[1 - i].hit
        const hide = !i && this.immersive && !this.screenMode
        const wake = i && duel ? duel.wake : 1
        const sink =
          duel?.ended && !duel.hp[i] ? T.MathUtils.smoothstep(duel.time - duel.result, 0.12, 1.6) : 0
        wizard.root.visible = !hide && sink < 1
        wizard.root.position.y = -(1 - wake + sink) * 1.18
        fx.root.visible = !hide
        const distance = camera.position.distanceTo(root.position)
        const far =
          lite ||
          (height * 0.5 * camera.projectionMatrix.elements[5] * scale) / Math.max(0.01, distance) < 74
        wizard.update(flight.time, c.charge, c.cast, hit, far)
        point.copy(wizard.tip).add(wizard.root.position)
        if (duel) {
          if (hide) c.socket.copy(duel.anchor)
          else
            c.socket.copy(point).multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
        }
        fx.update(
          flight.time,
          point,
          c,
          Math.max(hit, duel?.spells[i].ward > 0 ? 0.99 : 0, 1 - wake),
          far,
        )
        point.copy(c.center).applyMatrix4(camera.matrixWorldInverse)
        c.pan = Math.min(1, Math.max(-1, point.x / Math.max(0.55, -point.z * 0.49)))
        c.near = Math.min(1, (3.5 * scale) / Math.max(0.1, point.length()))
      })
      arcs?.update(flight, lite, this.immersive && !this.screenMode, camera, this.head, layers)
    },
  })
  stage()
  return battle
}
