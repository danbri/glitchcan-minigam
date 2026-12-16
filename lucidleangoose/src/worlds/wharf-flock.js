import * as T from 'three'
import { random } from '../engine/nature.js'

// This flock supplies the small, distant silhouettes around the detailed
// SDF gull. Positions use local metres, +Z is forward, +Y is up.
const { sin, cos, PI, atan2, hypot, exp } = Math
const tau = 2 * PI

function plumage() {
  const white = new T.Color(0xfffef9),
    mantle = new T.Color(0xbac5d1)
  const tip = new T.Color(0x242b3b),
    gold = new T.Color(0xf3b53a)
  const positions = [],
    indices = [],
    colors = []
  function vertex(x, y, z, color) {
    color.toArray(colors, colors.length)
    positions.push(x, y, z)
  }
  function mesh() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices.slice())
    g.computeVertexNormals()
    positions.length = indices.length = colors.length = 0
    return g
  }

  // Cross-sections from the rump to the hooked bill. A narrow trailing
  // fan and dark cap on the primaries remain readable from below.
  let offset = 0
  for (const [z, y, w, h] of [
    [-0.21, 0.018, 0.036, 0.022],
    [-0.105, 0.013, 0.061, 0.062],
    [0.024, 0, 0.076, 0.082],
    [0.105, 0.001, 0.061, 0.064],
    [0.16, 0.024, 0.043, 0.05],
    [0.214, 0.036, 0.05, 0.054],
    [0.249, 0.032, 0.038, 0.039],
    [0.252, 0.031, 0.021, 0.018],
    [0.306, 0.022, 0.007, 0.011],
    [0.315, 0.015, 0.002, 0.003],
  ]) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * tau) / 8
      vertex(
        w * cos(angle),
        y + h * sin(angle),
        z,
        z > 0.25 ? gold : z < 0.1 && sin(angle) > 0.6 ? mantle : white,
      )
      if (offset) {
        const a = offset + i,
          b = offset + ((i + 1) % 8)
        indices.push(a - 8, b - 8, a, b - 8, b, a)
      }
    }
    offset += 8
  }
  vertex(-0.043, 0.025, -0.13, white)
  vertex(0.043, 0.025, -0.13, white)
  vertex(0.104, 0.006, -0.299, white)
  vertex(-0.104, 0.006, -0.299, white)
  indices.push(80, 81, 82, 80, 82, 83)
  const body = mesh()
  // The wrist of the outboard panel occupies the same chord as the arm.
  // Keep left and right geometries separate to avoid mirrored normal matrices.
  function panel(side, rows) {
    for (const [x, top, y, rear, col] of rows) {
      const i = positions.length / 3
      vertex(side * x, y, top, col)
      vertex(side * x, y + 0.015, top * 0.58 + rear * 0.42, col)
      vertex(side * x, y - 0.018, rear, col === mantle ? white : col)
      if (i) {
        for (let j = i; j < i + 2; j++) {
          const a = j - 3,
            b = j - 2
          if (side > 0) indices.push(a, j, b, b, j, j + 1)
          else indices.push(a, b, j, b, j + 1, j)
        }
      }
    }
    return mesh()
  }
  const arm = [
    [0, 0.092, 0.005, -0.103, mantle],
    [0.17, 0.092, 0.032, -0.135, mantle],
    [0.305, 0.126, 0.024, -0.076, mantle],
    [0.363, 0.137, 0, -0.048, mantle],
  ]
  const hand = [
    [0, 0.137, 0, -0.048, mantle],
    [0.135, 0.074, 0.002, -0.091, mantle],
    [0.214, 0.011, -0.01, -0.127, mantle],
    [0.23, -0.003, -0.013, -0.136, tip],
    [0.317, -0.085, -0.028, -0.167, tip],
    [0.327, -0.097, -0.03, -0.171, white],
    [0.348, -0.121, -0.033, -0.179, white],
    [0.354, -0.13, -0.035, -0.181, tip],
    [0.389, -0.176, -0.045, -0.198, tip],
  ]
  return { body, arms: [1, -1].map((s) => panel(s, arm)), hands: [1, -1].map((s) => panel(s, hand)) }
}

// Small thermals sit in known clear volumes of the district. The final
// columns are the minimum and maximum radius, airspeed, and direction.
// Each circle has room for an extra 4 m of lateral escape beyond its edge.
const sites = [
  // count, centre X, Z, minimum height, vertical spread, r0, r1, m/s, direction, phase
  [8, 133, 165, 14.4, 5, 14, 21, 8, 1, 0],
  [9, 90, 175, 40, 44, 23, 37, 11, -1, PI / 2],
  [6, 90, 175, 115, 55, 28, 37, 13, 1, PI / 2],
  [17, 1, -4, 244, 16, 29, 53, 12, 1, 0],
  [21, -748, 77, 8, 23, 35, 112, 14, -1, 0],
  [9, 125, 339, 9, 9, 12, 20, 8, 1, 0],
]

/** The plumage's span at scale 1 (m): the two hands' tips, 2 x 0.389. A herring gull's span is 1.3 to 1.5 m. */
export const PLUMAGE_SPAN = 0.778

/**
 * The instanced plumage of n gulls (body, two shoulder panels, two hands): set pose (an Object3D: position, rotation
 * 'YXZ' pitch yaw bank, scale the span), then set(i, beat, effort, phase, sway) for bird i; commit() once a frame.
 * Shared by the district's thermals (wharfFlock) and the rooftop stand's flock (rooftop-stand.js, engine/flock.js).
 * sight(camera, pixels) once a frame before the set() calls: a bird whose span would cover fewer than `minPixels`
 * (12) of a screen `pixels` high (CSS pixels: the window's height) is drawn larger, up to `maxBoost` (6) times, so a
 * flock 150 m away still reads on a phone as specks that turn and scatter (a scale-aware minimum size; the flock's
 * positions are unchanged). Without sight() the birds keep their size.
 */
export function gullMeshes(parent, n, label = 'Herring gulls', { minPixels = 12, maxBoost = 6 } = {}) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 })
  function batch(g, name) {
    const m = new T.InstancedMesh(g, mat, n)
    m.name = label + ' · ' + name
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    parent.add(m)
    return m
  }
  const { body, arms, hands } = plumage()
  const bodies = batch(body, 'body')
  const inner = arms.map((g, i) => batch(g, 'shoulder ' + i))
  const outer = hands.map((g, i) => batch(g, 'primaries ' + i))
  const meshes = [bodies, ...inner, ...outer]
  const pose = new T.Object3D(),
    wing = new T.Matrix4(),
    hand = new T.Matrix4()
  const eye = new T.Vector3(),
    at = new T.Vector3()
  let perRadian = 0,
    parentScale = 1
  const stats = { boosted: 0, minPixels: Infinity }
  return {
    pose,
    meshes,
    stats,
    sight(camera, pixels = globalThis.innerHeight ?? 0) {
      perRadian = 0
      stats.boosted = 0
      stats.minPixels = Infinity
      if (!camera?.isPerspectiveCamera || !(pixels > 0)) return
      camera.updateMatrixWorld()
      parent.updateMatrixWorld()
      eye.setFromMatrixPosition(camera.matrixWorld)
      parentScale = parent.matrixWorld.getMaxScaleOnAxis()
      perRadian = (pixels * (camera.zoom ?? 1)) / (2 * Math.tan((camera.fov * PI) / 360))
    },
    set(i, beat, effort, phase, sway = 1) {
      if (perRadian > 0) {
        at.copy(pose.position).applyMatrix4(parent.matrixWorld)
        const px = (PLUMAGE_SPAN * pose.scale.x * parentScale * perRadian) / Math.max(1e-6, at.distanceTo(eye))
        stats.minPixels = Math.min(stats.minPixels, px)
        if (px < minPixels) {
          pose.scale.multiplyScalar(Math.min(maxBoost, minPixels / px))
          stats.boosted++
        }
      }
      pose.updateMatrix()
      bodies.setMatrixAt(i, pose.matrix)
      // Sweep up from the shoulder and let the wingtips follow later on
      // each stroke. In the glide the two panels hold a shallow gull bend.
      for (let j = 0; j < 2; j++) {
        const side = j === 0 ? 1 : -1
        const flex = 0.21 + 0.63 * beat + side * 0.04 * sway
        wing
          .makeRotationZ(flex * side)
          .setPosition(side * 0.042, 0.019, 0)
          .premultiply(pose.matrix)
        inner[j].setMatrixAt(i, wing)
        const lag = 0.27 * effort * sin(phase - 1.41)
        hand
          .makeRotationZ(side * (lag - 0.23))
          .setPosition(side * 0.363, 0, 0)
          .premultiply(wing)
        outer[j].setMatrixAt(i, hand)
      }
    },
    commit() {
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true
    },
  }
}

export function wharfFlock(parent) {
  const rng = random(3551)
  const birds = []
  for (const [count, x, z, base, spread, lo, hi, speed, dir, start] of sites) {
    for (let i = 0; i < count; i++) {
      const radius = T.MathUtils.lerp(lo, hi, rng())
      const phase = ((i + rng() * 0.44) * tau) / count
      birds.push({
        x,
        z,
        y: base + spread * ((i + rng()) / count),
        phase,
        angle: phase + start,
        rate: (dir * speed * (0.86 + 0.25 * rng())) / radius,
        radius,
        frequency: tau * (2.54 + 0.77 * rng()),
        beat: tau * rng(),
        span: 0.92 + 0.16 * rng(),
        alarm: 0,
        rise: 0,
        climb: 0,
        dx: 0,
        dz: 0,
      })
    }
  }

  const n = birds.length
  const draw = gullMeshes(parent, n)
  const pose = draw.pose

  function step(t, dt, threat) {
    draw.sight(globalThis.player?.camera)
    const h = Math.min(0.5, Math.max(0, dt))
    const recovery = exp(-h * 0.68),
      response = 1 - exp(-h * 6.5)
    const offset = 1 - exp(-h * 1.35)
    const reach = 25 + 10 * (threat?.fire ?? 0)
    for (let i = 0; i < n; i++) {
      const b = birds[i]
      let dx = 0,
        dz = 0,
        force = 0
      if (threat) {
        dx = b.x + b.radius * cos(b.angle) - threat.x
        dz = b.z + b.radius * sin(b.angle) - threat.z
        const dy = b.y + b.rise - (threat.y + 4)
        const distance = hypot(dx, dy, dz)
        force = 1 - T.MathUtils.smoothstep(distance, 7, reach)
      }
      b.alarm += (force - b.alarm) * (force > b.alarm ? response : 1 - recovery)
      const push = (force * 3.9) / Math.max(hypot(dx, dz), 0.5)
      b.dx += (dx * push - b.dx) * offset
      b.dz += (dz * push - b.dz) * offset
      // Lift is integrated separately: a startled flock can climb quickly
      // but sheds altitude in a long glide once Squibb has passed.
      const desired = T.MathUtils.clamp(12 * b.alarm - 0.61 * b.rise, -1.9, 6.2)
      b.climb += (desired - b.climb) * (1 - exp(-h * 3.6))
      b.rise += h * b.climb
      const rate = b.rate * (1 + 0.36 * b.alarm)
      b.angle += h * rate
      const a = b.angle,
        drift = 0.74 * t + b.phase
      const speed = Math.abs(rate * b.radius)
      const effort = Math.max(b.alarm, T.MathUtils.smoothstep(sin(0.98 * t + b.beat), -0.45, 0.15))
      const phase = b.frequency * t + b.beat
      const beat = sin(phase) * effort
      pose.position.set(
        b.x + b.radius * cos(a) + b.dx,
        b.y + b.rise + 1.23 * sin(drift) - 0.037 * beat,
        b.z + b.radius * sin(a) + b.dz,
      )
      const yaw = atan2(-rate * sin(a), rate * cos(a))
      const pitch = -atan2(b.climb + 0.91 * cos(drift), speed)
      const bank = atan2(speed * rate, 9.81)
      pose.rotation.set(pitch, yaw, bank, 'YXZ')
      pose.scale.setScalar(b.span)
      draw.set(i, beat, effort, phase, cos(drift))
    }
    draw.commit()
  }
  step(0, 0, null)
  return { count: n, step }
}
