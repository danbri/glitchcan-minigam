import * as T from 'three'
import { AgentControls } from '../engine/agent-control.js'
import { random } from '../engine/nature.js'

const { cos, sin, PI } = Math
const count = 150,
  sites = 6,
  spacing = 76
const period = sites * spacing

// Local +Z is the bill. A clipped crescent wing swings on its shoulder.
// A half turn around the spine supplies the opposite wing with positive scale.
function shapes() {
  function triangles(faces) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(faces.flat(2), 3))
    g.computeVertexNormals()
    return g
  }
  const a = [0.015, 0, 0.055],
    b = [0.15, 0.006, 0.096],
    c = [0.35, 0.004, 0.036]
  const d = [0.59, 0, -0.183],
    e = [0.285, -0.004, -0.055],
    f = [0.12, 0, -0.049],
    g = [0.015, 0, -0.083]
  const wing = triangles([
    [a, b, f],
    [b, c, e],
    [c, d, e],
    [e, f, b],
    [a, f, g],
  ])
  const bill = [0, 0.015, 0.193],
    rump = [0, 0, -0.16]
  const ring = [
    [0.06, 0, 0.045],
    [0, 0.057, 0.045],
    [-0.06, 0, 0.045],
    [0, -0.052, 0.045],
  ]
  const faces = []
  for (let i = 0; i < 4; i++) {
    const u = ring[i],
      v = ring[(i + 1) % 4]
    faces.push([bill, u, v], [rump, v, u])
  }
  for (const side of [-1, 1])
    faces.push([
      [side * 0.038, 0, -0.07],
      [side * 0.084, 0.017, -0.285],
      [0, 0, -0.175],
    ])
  return { body: triangles(faces), wing }
}

export function addFlock(world) {
  const root = world.add('swifts', new T.Group())
  const controls = (world.controls = new AgentControls({ budget: 24 }))
  const rand = random(58405)
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.87 })
  const shape = shapes()
  function batch(geometry, n) {
    const mesh = new T.InstancedMesh(geometry, material, n)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return mesh
  }
  const bodies = batch(shape.body, count),
    wings = batch(shape.wing, count * 2)
  const pose = new T.Object3D(),
    flap = new T.Matrix4()
  const pilot = { x: 0, z: 0, lookX: 0, lookY: 0 }
  const circles = Array.from({ length: sites }, (_, i) => ({
    x: 0,
    z: -51 - i * spacing,
    base: -51 - i * spacing,
    fade: 1,
  }))
  const birds = Array.from({ length: count }, (_, i) => {
    const phase = rand() * PI * 2
    const bird = {
      phase,
      orbit: phase,
      site: circles[i % sites],
      radius: 6 + 6 * rand(),
      height: 24 + 11 * rand(),
      rate: (0.73 + 0.42 * rand()) * ((i % sites) % 2 ? -1 : 1),
      span: 0.74 + 0.44 * rand(),
      beats: 2.85 + 1.3 * rand(),
      effort: 1,
      target: 1,
      speed: 1,
      desired: 1,
      dx: 0,
      dz: 0,
      lift: 0,
      bank: 0,
    }
    const color = new T.Color(i === 0 ? '#ebae65' : '#212235').multiplyScalar(0.7 + 0.75 * rand())
    bodies.setColorAt(i, color)
    wings.setColorAt(i * 2, color)
    wings.setColorAt(i * 2 + 1, color)
    const driver = {
      // Individual foraging decisions at 4 Hz. Keep the glide between ticks.
      idle() {
        const wave = sin(world.time * (1.1 + 0.08 * bird.beats) + phase)
        bird.target = wave < -0.26 ? 0.08 : 1
        bird.desired = 1 + 0.13 * wave
      },
    }
    if (i === 0)
      Object.assign(driver, {
        sense() {
          const m = bodies.instanceMatrix.array
          return {
            state: bird.effort > 0.4 ? 'Flapping' : 'Gliding',
            position: [m[12] + ox, m[13], m[14] + oz],
            effort: bird.effort,
            steering: [bird.dx, bird.dz],
            lift: bird.lift,
            bank: bird.bank,
          }
        },
        move(x, z) {
          pilot.x = x
          pilot.z = z
        },
        look(x, y) {
          pilot.lookX = x
          pilot.lookY = y
        },
        release(key) {
          if (key === 'look') pilot.lookX = pilot.lookY = 0
        },
      })
    controls.register('swift-' + i, driver, { hz: 4, remote: i === 0 })
    return bird
  })

  // The analytic orbit stays continuous even when decisions are delayed.
  // The pilot can bias the lead bird's path within the safe part of its circle.
  let ox = 0,
    oz = 0
  function fly(t, dt) {
    const follow = -Math.expm1(-4 * dt)
    for (let i = 0; i < count; i++) {
      const b = birds[i]
      b.speed += (b.desired - b.speed) * follow
      b.effort += (b.target - b.effort) * follow
      b.orbit += dt * b.rate * b.speed
      if (i === 0) {
        b.dx += (5 * pilot.x - b.dx) * follow
        b.dz += (5 * pilot.z - b.dz) * follow
        b.lift += (4 * pilot.lookY - b.lift) * follow
        b.bank += (pilot.lookX - b.bank) * follow
      }
      const a = b.orbit,
        r = b.radius
      const drift = 0.42 * t + b.phase
      const stroke = 2 * PI * b.beats * t + b.phase
      const beat = sin(stroke) * b.effort
      pose.position.set(
        b.site.x - ox + r * cos(a) + b.dx,
        b.height + 2.7 * sin(drift) + 1.9 * cos(2 * a + b.phase) + b.lift - 0.028 * beat,
        b.site.z - oz + 1.34 * r * sin(a) + b.dz,
      )
      const yaw = Math.atan2(-b.rate * sin(a), 1.34 * b.rate * cos(a))
      const pitch = 0.22 * sin(2 * a + b.phase) * Math.sign(b.rate) - 0.1 * cos(drift)
      const roll = 0.61 * b.rate + 0.15 * cos(a) + 0.36 * b.bank
      pose.rotation.set(pitch, yaw + 0.35 * b.bank, roll, 'YXZ')
      pose.scale.setScalar(b.span * b.site.fade)
      pose.updateMatrix()
      bodies.setMatrixAt(i, pose.matrix)
      const angle = 0.13 + 0.73 * beat
      wings.setMatrixAt(2 * i, flap.makeRotationZ(angle).premultiply(pose.matrix))
      wings.setMatrixAt(2 * i + 1, flap.makeRotationZ(PI - angle).premultiply(pose.matrix))
    }
    bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true
  }
  const flock = (world.flock = {
    count,
    // Recycle distant sites behind the pilot, keeping the current render
    // origin in double precision until the final instance matrix write.
    rebase(origin, eye, river) {
      let dirty = ox !== origin.x || oz !== origin.z
      ox = origin.x
      oz = origin.z
      for (const site of circles) {
        const z = site.base + Math.round((eye.z - site.base) / period) * period
        const x = river(z)
        if (site.x !== x || site.z !== z) dirty = true
        // Taper subpixel silhouettes before a distant site wraps around.
        site.fade = Math.max(0.001, T.MathUtils.smoothstep(period / 2 - Math.abs(z - eye.z), 0, 45))
        site.x = x
        site.z = z
      }
      if (dirty) fly(world.time, 0)
    },
  })
  fly(world.time, 0)
  world.animate((t, dt) => {
    controls.update(dt)
    fly(t, dt)
  })
  world.cleanup(() => controls.dispose())
  return flock
}
