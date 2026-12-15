import * as T from 'three'
import { random } from '../engine/nature.js'

// The first n crowns correspond to n trunks. The trailing instances
// are clipped shrubs and deliberately stay put. Keep the batch relation
// out of scene JSON. There is no simulation in the ordinary district view.
const crownsByTrunk = new WeakMap()
export function registerTrees(trunks, crowns) {
  crownsByTrunk.set(trunks, crowns)
}

const capacity = 192
const clamp = (x) => Math.max(0, Math.min(1, x))
const tau = 2 * Math.PI

// Folded, five-lobed London plane leaf. The two faces catch light at
// slightly different times as the leaf tumbles. One instanced draw per
// planting layer, so visibility and cleanup follow the parent naturally.
function litter(root) {
  const rand = random(31974)
  const outline = [
    [0, -0.54],
    [-0.52, -0.27],
    [-0.24, -0.12],
    [-0.58, 0.18],
    [-0.2, 0.14],
    [0, 0.66],
    [0.2, 0.14],
    [0.58, 0.18],
    [0.24, -0.12],
    [0.52, -0.27],
  ]
  const vertices = [0, 0, 0.11],
    colors = [1.32, 1.29, 1.03],
    indices = []
  outline.forEach(([x, y], i) => {
    vertices.push(x, y, 0)
    const tone = 0.87 + 0.36 * x + 0.25 * y
    colors.push(tone, tone, 0.83 * tone)
    indices.push(0, 1 + i, 1 + ((i + 1) % outline.length))
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh = new T.InstancedMesh(
    g,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    capacity,
  )
  mesh.name = 'Plane leaves · wing wash'
  mesh.frustumCulled = false
  mesh.count = 0
  root.add(mesh)
  const palette = [0x83a33f, 0xc2c742, 0xe9b542, 0xe89e37, 0xb5be42, 0xf6da73].map((c) => new T.Color(c))
  const pool = Array.from({ length: capacity }, () => ({ p: new T.Vector3(), v: new T.Vector3() }))
  const matrix = new T.Matrix4(),
    rotation = new T.Euler(),
    size = new T.Vector3()
  let count = 0
  function release(x, y, z, h, nx, nz, force) {
    if (count === capacity) return
    const leaf = pool[count++]
    const r = h * (0.09 + 0.16 * rand())
    // Leaves on the inside of the crown detach first. Some ride the
    // pressure front and some are entrained back into the tip vortex.
    const curl = (rand() - 0.5) * h * 0.42
    leaf.p.set(x - r * nx - curl * nz, y + h * (0.5 + 0.41 * rand()), z - r * nz + curl * nx)
    const horizontal = (rand() * 12 - 7) * (0.55 + 0.75 * force)
    const along = 12 * rand() - 5.5
    leaf.v.set(horizontal * nx - along * nz, 1.5 + 6 * rand(), horizontal * nz + along * nx)
    leaf.phase = rand() * tau
    leaf.spin = (rand() > 0.5 ? 1 : -1) * (3 + rand() * 7)
    leaf.width = 0.12 + 0.17 * rand()
    leaf.tint = palette[Math.floor(rand() * palette.length)]
    leaf.age = 0
    leaf.life = 2.2 + rand() * 1.4
    leaf.floor = y + 0.015
  }
  function step(dt, visible) {
    if (!visible) count = mesh.count = 0
    if (!count || !dt) return
    const drag = Math.exp(-1.18 * dt)
    const vertical = Math.exp(-3.7 * dt)
    let n = 0
    for (let i = 0; i < count; i++) {
      const leaf = pool[i]
      const { p, v, phase, spin } = leaf
      leaf.age += dt
      if (leaf.age >= leaf.life || p.y <= leaf.floor) {
        pool[i--] = pool[--count]
        pool[count] = leaf
        continue
      }
      const turn = phase + spin * leaf.age
      v.x = drag * v.x + (1 - drag) * (1.2 + Math.cos(turn) * 2)
      v.z = drag * v.z + (1 - drag) * (0.8 + Math.sin(turn) * 2)
      v.y = v.y * vertical - (1 - vertical) * 2.65
      p.addScaledVector(v, dt)
      p.y = Math.max(leaf.floor, p.y)
      const radius = leaf.width * clamp((leaf.life - leaf.age) * 3)
      matrix.makeRotationFromEuler(
        rotation.set(turn, phase + leaf.age * 3.1, Math.sin(turn * 0.77) * 1.4),
      )
      matrix.scale(size.setScalar(radius)).setPosition(p)
      mesh.setMatrixAt(n, matrix)
      mesh.setColorAt(n++, leaf.tint)
    }
    mesh.count = n
    if (n) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
    }
  }
  return { release, step }
}

function shown(mesh) {
  for (let node = mesh; node; node = node.parent) if (!node.visible) return false
  return true
}

function grove(trunks, crowns) {
  const wood = trunks.instanceMatrix,
    foliage = crowns.instanceMatrix
  const leaves = litter(trunks.parent)
  const active = new Map()
  function lean(i, height, x, z) {
    // Only the up vector of each transform changes. The root, contact
    // patch and yaw stay registered while branches and foliage move as one.
    const scale = height / Math.sqrt(1 + x * x + z * z)
    for (const array of [wood.array, foliage.array]) {
      array[i + 4] = x * scale
      array[i + 5] = scale
      array[i + 6] = z * scale
    }
  }
  return function step(dt, actor, strength) {
    const visible = shown(trunks) && shown(crowns) && shown(actor)
    if (!visible) {
      if (active.size) {
        for (const [i, s] of active) lean(i, s.h, 0, 0)
        active.clear()
        wood.needsUpdate = foliage.needsUpdate = true
      }
      leaves.step(0, false)
      return
    }
    if (!dt) return
    const x = actor.position.x * 10,
      y = actor.position.y * 10,
      z = actor.position.z * 10
    const a = wood.array
    // Only cache state on contact. High flights leave the buffers static.
    if (y < 31) {
      for (let i = 0; i < trunks.count * 16; i += 16) {
        const dx = a[i + 12] - x,
          dz = a[i + 14] - z
        if (dx * dx + dz * dz > 18 ** 2 || active.has(i)) continue
        active.set(i, { h: a[i + 5], x: 0, z: 0, vx: 0, vz: 0, load: 0, debris: 0 })
      }
    }
    const steps = Math.ceil(dt * 45),
      h = dt / steps
    const damping = Math.exp(-4.7 * h)
    const changed = active.size > 0
    for (const [i, s] of active) {
      const px = a[i + 12],
        py = a[i + 13],
        pz = a[i + 14]
      const dx = px - x,
        dz = pz - z
      const radius = Math.max(0.01, Math.hypot(dx, dz)),
        nx = dx / radius,
        nz = dz / radius
      const falloff = 1 - T.MathUtils.smoothstep(radius, 4, 18)
      const vertical = 1 - T.MathUtils.smoothstep(y - py - 0.65 * s.h, 0, 18)
      const load = falloff * vertical * strength
      // The torque of a downstroke is short. Recoil continues independently
      // of the dragon, even after it has climbed out of range.
      const target = load * 0.39
      const spring = 420 / s.h
      for (let j = 0; j < steps; j++) {
        s.vx = (s.vx + h * spring * (nx * target - s.x)) * damping
        s.vz = (s.vz + h * spring * (nz * target - s.z)) * damping
        s.x += s.vx * h
        s.z += s.vz * h
      }
      s.debris += Math.max(0, load - Math.max(0.18, s.load)) * 38 + Math.max(0, load - 0.32) * dt * 7
      while (s.debris >= 1) {
        s.debris--
        leaves.release(px + s.x * s.h * 0.6, py, pz + s.z * s.h * 0.6, s.h, nx, nz, load)
      }
      s.load = load
      if (load < 0.0001 && Math.abs(s.x) + Math.abs(s.z) + Math.abs(s.vx) + Math.abs(s.vz) < 0.001) {
        active.delete(i)
        lean(i, s.h, 0, 0)
      } else lean(i, s.h, s.x, s.z)
    }
    if (changed) wood.needsUpdate = foliage.needsUpdate = true
    leaves.step(dt, true)
  }
}

export function reactiveTrees(scene) {
  const pairs = []
  scene.traverse((mesh) => {
    const crowns = crownsByTrunk.get(mesh)
    if (crowns) pairs.push([mesh, crowns])
  })
  if (!pairs.length) return null
  const groves = pairs.map(([trunks, crowns]) => grove(trunks, crowns))
  let previousBeat, previousHeight
  function step(dt, actor, signals = {}) {
    const { beat = 0, foldWings = 1, gust = 0, fire = 0 } = signals
    const y = actor.position.y
    const push = dt ? clamp((((previousBeat ?? beat) - beat) * 0.22) / dt) : 0
    const dive = dt ? clamp((((previousHeight ?? y) - y) * 0.65) / dt) : 0
    const load = clamp(
      0.1 + Math.max(gust, 0.53 * fire, (1 - foldWings) * (0.23 + 0.75 * push), 0.79 * dive),
    )
    for (const update of groves) update(Math.min(dt, 0.5), actor, load)
    if (dt) {
      previousBeat = beat
      previousHeight = y
    }
  }
  return { step }
}

/**
 * The trunks of the registered tree batches in a scene, for the contact layer (engine/contact.js): the base of each
 * instance in world units, [[x, z, y, height], ...] (the height: the instance's y scale, the tree's height in the
 * batch's units, times the batch's world scale). The shrubs (crowns past the trunk count) have no trunk.
 */
export function trunkPoints(scene) {
  const out = []
  const m = new T.Matrix4(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    k = new T.Vector3(),
    w = new T.Vector3()
  scene.traverse((mesh) => {
    if (!crownsByTrunk.has(mesh)) return
    mesh.updateWorldMatrix(true, false)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      m.decompose(p, q, k)
      p.applyMatrix4(mesh.matrixWorld)
      w.setFromMatrixScale(mesh.matrixWorld)
      out.push([p.x, p.z, p.y, k.y * w.y])
    }
  })
  return out
}
