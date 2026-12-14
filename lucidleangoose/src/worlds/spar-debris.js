import * as T from 'three'
import { random } from '../engine/nature.js'
import { createSplats, FLOATS_PER_SPLAT } from '../engine/splats.js'
import { perlin } from './spar-noise.js'

const { cos, sin, min, max, exp, hypot, sqrt } = Math
const fade = T.MathUtils.smoothstep
const tau = 2 * Math.PI
const pool = (n) => Array.from({ length: n }, () => ({ start: -10 }))
const Z = new T.Vector3(0, 0, 1)

// A little soil on the underside, a ragged edge of leaves on top. One
// instanced draw for both moss-covered divots and smaller bare crumbs.
function divots(n) {
  const g = new T.IcosahedronGeometry(1, 0)
  const p = g.attributes.position
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const scale = 0.91 + 0.22 * sin(x * 5 + y * 7 + z * 4)
    p.setXYZ(i, x * scale, y * scale, z * scale)
    const l = 0.56 + 0.46 * y - 0.14 * z
    colors.push(l, l * (y > 0 ? 1 : 0.43), l * (y > 0 ? 1 : 0.65))
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial({ vertexColors: true }), n)
  mesh.name = 'Glade · moss and soil'
  mesh.frustumCulled = false
  return mesh
}

export function sparDebris(root, arena, groundY, light) {
  const dirt = pool(80),
    locks = pool(34)
  const clumps = divots(dirt.length)
  const rows = new Float32Array(locks.length * 3 * FLOATS_PER_SPLAT)
  const hair = createSplats(rows)
  hair.name = 'Glade · loose fur'
  root.add(clumps, hair)
  const seen = [{}, {}]
  const mat = new T.Matrix4(),
    size = new T.Vector3(),
    euler = new T.Euler(),
    color = new T.Color()
  const point = new T.Vector3(),
    axis = new T.Vector3(),
    q = new T.Quaternion()
  let r, soilCursor, furCursor, clock
  function reset() {
    r = random(52209)
    clock = soilCursor = furCursor = 0
    for (const a of seen) Object.assign(a, { catch: false, land: false, release: null, scrape: -1 })
    for (const p of dirt) p.start = -10
    for (const p of locks) p.start = -10
    clumps.visible = hair.visible = false
    clumps.count = 0
  }
  reset()

  // Sample the posed pad locations from the same mirrored offsets as the
  // field. On a fall the shoulder ploughs up a wider band than a single pad.
  function tear(fox, power, fall) {
    const { actor: a, channels } = fox
    const count = Math.ceil((3 + power * (fall ? 16 : 6)) * (arena.lite ? 0.53 : 1))
    const speed = hypot(a.velocity.x, a.velocity.z)
    const heading = speed > 0.1 ? Math.atan2(a.velocity.x, a.velocity.z) : a.yaw
    for (let i = 0; i < count; i++) {
      const d = dirt[soilCursor++ % dirt.length]
      const side = r() > 0.5 ? 'left' : 'right'
      const fore = channels[side + 'ForePaw'],
        hind = channels[side + 'HindPaw']
      const front = fore[1] + 0.025 * (r() - 0.5) < hind[1]
      const pad = front ? fore : hind
      const x = (side === 'left' ? 1 : -1) * (0.06 + pad[0])
      const z = fall ? (r() - 0.5) * 0.44 : (front ? 0.21 : -0.215) + pad[2]
      const angle = heading + (r() - 0.5) * 3.54
      const spread = 0.29 + power * r() * 1.9
      d.x = a.position.x + x * cos(a.yaw) + z * sin(a.yaw)
      d.z = a.position.z - x * sin(a.yaw) + z * cos(a.yaw)
      d.start = clock
      d.vx = a.velocity.x * 0.32 + sin(angle) * spread
      d.vz = a.velocity.z * 0.32 + cos(angle) * spread
      d.vy = 0.48 + r() ** 1.18 * (0.72 + power * (fall ? 3.38 : 2.7))
      d.roll = r() * tau
      d.moss = r() > 0.53
      d.radius = 0.007 + (0.012 + 0.024 * power) * r() ** 1.6
      d.tone = 0.45 + 0.78 * r()
    }
  }

  function shed(fox, origin, power, amount, time) {
    if (!fox.parent.visible || !fox.coat.root.visible || !origin) return
    const { furLength, coat, bib } = fox.anatomy.lucidState.params
    if (coat?.length !== 3 || !(furLength > 0)) return
    const count = Math.ceil(amount * min(1.2, furLength) * (arena.lite ? 0.5 : 1))
    const v = fox.actor.velocity
    for (let i = 0; i < count; i++) {
      const f = locks[furCursor++ % locks.length]
      const angle = r() * tau,
        spread = 0.74 + power * 3.68 * r()
      f.start = time
      f.x = (origin.x ?? origin[0]) + 0.068 * (r() - 0.5)
      f.y = (origin.y ?? origin[1]) + 0.046 * (r() - 0.5)
      f.z = (origin.z ?? origin[2]) + 0.068 * (r() - 0.5)
      f.vx = 0.61 * v.x + sin(angle) * spread
      f.vz = 0.61 * v.z + cos(angle) * spread
      f.vy = 1.1 + max(0, v.y) * 0.41 + power * 4.32 * r()
      f.drag = 4.8 + 5.1 * r()
      f.span = (0.019 + 0.027 * r()) * sqrt(furLength)
      f.phase = r() * tau
      f.owner = fox
      f.rgb = r() > 0.72 && bib?.length === 3 ? bib : coat
    }
  }

  function disturb(fox, i) {
    const { actor: a } = fox
    const prev = seen[i]
    const caught = a.caught > 0.22
    const release = a.release
    const landing = a.landing > 0.24
    if (root.visible && fox.parent.visible) {
      if (caught && !prev.catch) shed(fox, a.grabPoint, 0.36, 4, clock)
      if (release && release.id !== prev.release && clock - release.time < 0.65) {
        const power = min(1, 0.36 + 0.16 * release.speed)
        // At separation loose fibres leave both coats. Each tuft inherits
        // its own animal's momentum and pigment at the contact point.
        shed(fox, release.point, power, release.broken ? 5 : 15, release.time)
        shed(arena.actors[1 - i], release.point, power * 0.78, release.broken ? 2 : 9, release.time)
      }
      if (a.position.y < 0.025) {
        const skid = max(a.skid, a.tumble ?? 0) * hypot(a.velocity.x, a.velocity.z)
        const fall = landing && !prev.land && (a.tumble > 0.15 || skid > 0.8)
        if (fall || (skid > 0.49 && clock - prev.scrape > 0.076)) {
          const load = min(1.25, (skid * 0.24 + (fall ? a.landing * 0.85 : 0)) * sqrt(a.mass / 6))
          tear(fox, load, fall)
          prev.scrape = clock
          if (fall) {
            point.copy(a.position)
            point.y += 0.16
            shed(fox, point, load * 0.71, 7, clock)
          }
        }
      }
    }
    prev.catch = caught
    prev.land = landing
    prev.release = release?.id
  }

  function ground() {
    let n = 0
    for (const d of dirt) {
      const t = clock - d.start
      if (t < 0 || t > 1.28) continue
      const flight = (2 * d.vy) / 9.81,
        bounce = max(0, t - flight)
      const age = min(t, flight) + 0.31 * min(bounce, flight * 0.26)
      const shift = (1 - exp(-1.65 * age)) / 1.65
      const x = d.x + d.vx * shift,
        z = d.z + d.vz * shift
      const y = t < flight ? t * (d.vy - 4.905 * t) : max(0, bounce * (d.vy * 0.26 - 4.905 * bounce))
      const spin = d.roll + age * 23
      const u = d.radius * (1 - fade(t, 0.82, 1.28))
      mat
        .makeRotationFromEuler(euler.set(spin * 1.35, spin, d.roll))
        .scale(size.set(u * 1.36, u * 0.64, u * 0.87))
        .setPosition(x, groundY(x, z) + y + u * 0.42, z)
      clumps.setMatrixAt(n, mat)
      const exposure = 0.37 + 0.51 * light(x, z) + 0.5 * min(1, y * 4)
      clumps.setColorAt(
        n++,
        color.setHex(d.moss ? 0xacb742 : 0x794a28).multiplyScalar(d.tone * exposure),
      )
    }
    clumps.count = n
    clumps.visible = n > 0
    if (n) clumps.instanceMatrix.needsUpdate = clumps.instanceColor.needsUpdate = true
  }

  // Exact linear-drag flight with gravity. Three tapering Gaussians share
  // a root, turn together in the airflow and settle much later than soil.
  function drift() {
    let j = 0
    const wind = perlin(clock * 0.63, 116) * 0.26
    for (const f of locks) {
      const t = clock - f.start
      if (t < 0 || t > 1.45 || !f.owner.coat.root.visible || !f.owner.parent.visible) continue
      const shift = (1 - exp(-f.drag * t)) / f.drag
      const x = f.x + shift * f.vx + wind * (t - shift),
        z = f.z + shift * f.vz
      const y = f.y + shift * f.vy - (9.81 * (t - shift)) / f.drag
      if (y < groundY(x, z)) continue
      const roll = f.phase + shift * 13 + t * 4
      const width = 0.149 * f.span
      for (let b = 0; b < 3; b++) {
        const a = roll + 0.31 * b
        axis.set(cos(a), sin(a * 0.87), cos(a * 0.66)).normalize()
        point
          .set(x, y, z)
          .addScaledVector(axis, (b - 1) * f.span * 0.48)
          .toArray(rows, j)
        q.setFromUnitVectors(Z, axis).toArray(rows, j + 3)
        rows[j + 7] = rows[j + 8] = width * (1 - 0.23 * b)
        rows[j + 9] = f.span * 0.31
        for (let k = 0; k < 3; k++)
          rows[j + 10 + k] = min(1, sqrt(max(0, f.rgb[k])) * (0.85 + 0.16 * b) + 0.068)
        rows[j + 13] = (0.87 - 0.14 * b) * (1 - fade(t, 1, 1.45))
        j += FLOATS_PER_SPLAT
      }
    }
    hair.visible = j > 0
    if (j) {
      rows.fill(0, j)
      hair.setData(rows)
    }
  }
  function update() {
    const now = arena.actors[0].actor.time
    if (now < clock) reset()
    if (now === clock) return
    clock = now
    arena.actors.forEach(disturb)
    ground()
    drift()
  }
  return { update, reset }
}
