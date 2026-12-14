// A follicle belongs to a particular occurrence of a Lucid primitive, even
// when the same template is mirrored and each side has a different pose.
import { Group, Vector3, Quaternion } from 'three'
import { createSplats, FLOATS_PER_SPLAT } from '../engine/splats.js'
import { finishes } from '../engine/field-program.js'
import { sampleField } from '../engine/field-sample.js'
import { perlin } from './spar-noise.js'
import { random } from '../engine/nature.js'

const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const Z = new Vector3(0, 0, 1)
const { sin, cos, sqrt, max, min } = Math
const clamp = (x) => max(0, min(1, x))

// Count, typical guard hair length in metres, direction along the sweep.
// The muzzle and lids stay clear. Both coats inherit the live field pigments.
function pattern(part, shape) {
  const { type, size } = shape
  if (type === 'ellipsoid') {
    if (part === 'Mantle') return [360, 0.031, 0]
    if (part === 'Mask') return [136, 0.009, 0]
  }
  if (type !== 'sweep') return
  switch (part) {
    case 'Brush':
      return [296, 0.046, 1]
    case 'Collar':
      return size.z < 0.01 ? [120, 0.038, 1] : [240, 0.037, -1]
    case 'Mask':
      return [76, 0.019, 1]
    case 'Ear':
      return [24, 0.009, 1]
    case 'Mantle':
      return size.x > 0.09 ? [340, 0.034, -1] : [80, 0.027, 0]
    case 'Foreleg':
    case 'Hindleg':
      return size.x > 0.027 ? [56, 0.017, 1] : [16, 0.008, 1]
  }
}

function bind(program, seed, surface) {
  const rand = random(seed)
  const patches = []
  // Duplicating a template in the editor must not grow the dynamic
  // upload without bound. All patch counts are multiples of four.
  let remaining = 8192
  for (const group of program.groups) {
    for (const shape of group.shapes) {
      if (!remaining) return patches
      if (shape.finish !== finishes.indexOf('fur')) continue
      const part = shape.layerId.split('/').pop()
      const settings = pattern(part, shape)
      if (!settings) continue
      const [desired, length, lay] = settings
      const count = min(remaining, desired)
      remaining -= count
      const follicles = []
      const phase = rand() * 2 * Math.PI
      // Each packet of four Gaussians is two short locks and one curved,
      // tapered guard hair. Lite retains the first lock of every packet.
      const roots = (count * 3) / 4
      for (let j = 0; j < roots; j++) {
        const t = (j + rand()) / roots
        const angle = phase + j * 2.39996323 + 0.34 * rand()
        const x = cos(angle),
          y = sin(angle)
        const guard = j % 3 === 2
        // Share a comb direction and colour streak among neighbouring roots.
        // This noise lives in attachment space, so it never swims over the skin.
        const wave = 0.62 * sin(5 * x + 3 * y + 9 * t + phase) + 0.38 * sin(7 * y - 4 * x - 14 * t)
        const variation = rand()
        follicles.push({
          x,
          y,
          t,
          guard,
          side: 0.15 * wave + 0.19 * (rand() - 0.5),
          rise: (guard ? 0.36 : 0.22) + 0.11 * wave + 0.16 * rand(),
          length:
            length * (guard ? 1.08 + 0.19 * variation : 0.5 + 0.29 * variation) * (1 + 0.13 * wave),
          width: sqrt(length) * (guard ? 0.0043 + 0.0015 * rand() : 0.0055 + 0.003 * rand()),
          tone: (guard ? 1.028 : 0.955) + 0.068 * wave + 0.18 * (rand() - 0.5),
          alpha: (guard ? 0.42 : 0.34) + 0.2 * rand(),
        })
      }
      const patch = { shape, follicles, count, part, lay, length }
      if (group.op === 'smoothUnion' && group.k >= 0.01) surface(patch, group, rand)
      patches.push(patch)
    }
  }
  return patches
}

export function sparCoat(index) {
  const root = new Group()
  root.name = (index ? 'Silver' : 'Red') + ' fox · guard hairs'
  const p = new Vector3(),
    n = new Vector3(),
    tangent = new Vector3()
  const u = new Vector3(),
    v = new Vector3(),
    axis = new Vector3()
  const rotation = new Quaternion(),
    color = new Vector3()
  const sun = new Vector3(),
    visible = new Set()
  let attached, patches, mesh, rows
  function dispose() {
    if (!mesh) return
    mesh.removeFromParent()
    mesh.geometry.dispose()
    mesh.material.dispose()
    mesh = rows = undefined
  }

  // Recover the same quadratic spine and radius profile as the SDF. The
  // envelope normal tilts against the radius derivative on tapered strokes.
  function attach({ shape, part, lay }, f) {
    const { size, a, b, c } = shape
    const t = f.t,
      s = 1 - t
    if (shape.type === 'ellipsoid') {
      const r = sqrt(4 * t * s)
      p.set(f.x * r, f.y * r, 2 * t - 1)
      n.copy(p).divide(size).normalize().applyQuaternion(shape.quat)
      p.multiply(size).applyQuaternion(shape.quat).add(shape.center)
      tangent.set(0, -0.31, -1).applyQuaternion(shape.quat)
      v.crossVectors(n, tangent)
      return
    }
    p.copy(a)
      .multiplyScalar(s * s)
      .addScaledVector(b, 2 * t * s)
      .addScaledVector(c, t * t)
    tangent.subVectors(b, a).multiplyScalar(s).addScaledVector(u.subVectors(c, b), t)
    const speed = tangent.length()
    if (speed < 1e-7) tangent.copy(Z)
    else tangent.multiplyScalar(1 / speed)
    // Use lateral as the reference for the brush, vertical for the cheeks.
    const reference = part === 'Mask' ? Y : X
    v.crossVectors(tangent, reference)
    if (v.lengthSq() < 1e-8) v.crossVectors(tangent, Z)
    v.normalize()
    u.crossVectors(v, tangent)
    const slope = max(
      -0.95,
      min(0.95, (s * (size.y - size.x) + t * (size.z - size.y)) / max(speed, 1e-7)),
    )
    n.copy(u)
      .multiplyScalar(f.x)
      .addScaledVector(v, f.y)
      .multiplyScalar(sqrt(1 - slope * slope))
      .addScaledVector(tangent, -slope)
    p.addScaledVector(n, s * s * size.x + 2 * t * s * size.y + t * t * size.z)
    if (lay) tangent.multiplyScalar(lay)
    else tangent.set(0, -0.52, -1)
  }

  // Smooth joins can bury a large fraction of roots. Sample the local
  // field once when binding. Redistribute the deepest roots around exposed
  // areas of the same primitive and retain the resulting attachment.
  function surface(patch, group, rand) {
    const field = { groups: [group] },
      candidates = []
    for (const f of patch.follicles) {
      attach(patch, f)
      const depth = -sampleField(field, p)
      if (depth < 0.014) {
        f.offset = clamp(depth / 0.014) * 0.011
        candidates.push(f)
      }
    }
    if (candidates.length < 4) return
    for (const f of patch.follicles) {
      if (f.offset !== undefined) continue
      const source = candidates[Math.floor(rand() * candidates.length)]
      const angle = Math.atan2(source.y, source.x) + (rand() - 0.5) * 0.25
      f.x = cos(angle)
      f.y = sin(angle)
      f.t = clamp(source.t + (rand() - 0.5) * 0.047)
      f.offset = source.offset
      f.side = 0.75 * source.side + 0.25 * f.side
    }
  }

  function strand(j, width, span, tone, alpha) {
    p.toArray(rows, j)
    rotation.setFromUnitVectors(Z, axis).toArray(rows, j + 3)
    rows[j + 7] = rows[j + 8] = width
    rows[j + 9] = span
    rows[j + 10] = min(1, color.x * tone)
    rows[j + 11] = min(1, color.y * tone)
    rows[j + 12] = min(1, color.z * tone)
    rows[j + 13] = alpha
    return j + FLOATS_PER_SPLAT
  }

  function update(actor, channels, params, program, lite) {
    if (attached !== program) {
      patches = bind(program, 19853 + index, surface)
      attached = program
    }
    const stride = lite ? 3 : 1
    const count = patches.reduce((n, patch) => n + patch.count, 0) / (lite ? 4 : 1)
    const length = min(2, max(0, params.furLength ?? 1))
    root.visible = length > 0 && count > 0 && program.visibleGroups.length > 0
    if (!root.visible) {
      if (mesh) mesh.visible = false
      return
    }
    if (mesh?.splatCount !== count) {
      dispose()
      rows = new Float32Array(count * FLOATS_PER_SPLAT)
      mesh = createSplats(rows)
      mesh.name = root.name
      root.add(mesh)
    }
    mesh.visible = true
    visible.clear()
    for (const g of program.visibleGroups) for (const shape of g.shapes) visible.add(shape)
    const yaw = actor.yaw ?? 0
    const sy = sin(yaw),
      cy = cos(yaw)
    // The dusk key is fixed in world space. Splats store sRGB directly,
    // so shade the live linear pigment here as the animal turns.
    sun.set(-0.32 * cy + 0.85 * sy, 0.48, -0.32 * sy - 0.85 * cy).normalize()
    const hackles = clamp(channels.hackles ?? actor.alert ?? 0)
    const brace = clamp(actor.brace ?? 0)
    const lateral = actor.velocity ? actor.velocity.x * cy - actor.velocity.z * sy : 0
    const vertical = (actor.velocity?.y ?? 0) * 0.12 - 0.27 * (actor.landing ?? 0)
    const wake = max(-1, min(1, (actor.speed ?? 0) * 0.33))
    // A breeze across the glade combs both coats in the same world direction.
    // Decompose in the local frame so the brushes do not sway in unison.
    const wind = perlin((actor.time ?? 0) * 0.63, 116) * 0.25
    let j = 0
    for (const patch of patches) {
      const { shape, follicles, part } = patch
      if (!visible.has(shape)) {
        const end = j + (patch.count / (lite ? 4 : 1)) * FLOATS_PER_SPLAT
        rows.fill(0, j, end)
        j = end
        continue
      }
      const contact = part === 'Collar' || part === 'Mask' || part === 'Foreleg'
      const compression = contact ? 0.75 * brace : 0
      const brush = part === 'Brush'
      const mantle = part === 'Mantle'
      const bend = (brush ? 0.29 : 0.13) * wake + 0.3 * compression
      const raise = mantle || part === 'Collar' ? 0.39 * hackles : 0
      // Longer coats gain density and hang down. The close fur of the
      // face, paws and ears grows appreciably less than the tail and ruff.
      const resistance = patch.length < 0.02 ? 2.6 : 0.7
      const growth = (length * (1 + resistance)) / (1 + resistance * length)
      const softness = clamp((patch.length - 0.009) * 37)
      const droop = (0.045 + 0.25 * clamp(length - 1)) * softness
      for (let k = 0; k < follicles.length; k += stride) {
        const f = follicles[k]
        attach(patch, f)
        const lift = raise * clamp(n.y + 0.1)
        axis.copy(tangent).addScaledVector(v, f.side)
        axis.x += (wind * cy - 0.12 * lateral) * softness
        axis.y -= vertical * softness + 0.38 * droop
        axis.z += (wind * sy - bend) * softness
        axis.addScaledVector(n, -axis.dot(n))
        const align = clamp((tangent.lengthSq() - tangent.dot(n) ** 2) * 4)
        const rise = (f.rise + lift) * (1 - compression)
        axis.normalize().addScaledVector(n, rise).normalize()
        const span = growth * f.length * (0.65 + 0.35 * align) * (1 - 0.4 * compression)
        const width = min(f.width * 1.21, span * 0.051) * (lite ? 1.42 : 1)
        const loft = (mantle ? 0.0028 : 0.001) + (f.offset ?? 0)
        p.addScaledVector(n, loft)
        color.copy(shape.color)
        if (shape.endColor) color.lerp(shape.endColor, f.t)
        const direct = max(0, n.dot(sun)),
          sky = 0.5 + 0.5 * n.y
        const halo = 0.062 * direct * sky
        color.set(
          sqrt(max(0, color.x * (0.35 + 0.25 * sky + 0.9 * direct) + halo)),
          sqrt(max(0, color.y * (0.3 + 0.38 * sky + 0.67 * direct) + 0.58 * halo)),
          sqrt(max(0, color.z * (0.29 + 0.49 * sky + 0.39 * direct) + 0.25 * halo)),
        )
        const tone = f.tone * (0.62 + 0.38 * clamp(p.y * 6))
        const alpha = f.alpha * min(1, length * 3) * (1.08 + 0.23 * clamp(length - 1))
        if (f.guard) {
          // The root lifts clear of the coat. The distal half lies flatter
          // and tapers, with a touch of gravity and a soft sunlit tip.
          p.addScaledVector(axis, 0.23 * span)
          j = strand(j, width, 0.159 * span, tone * 0.96, alpha)
          p.addScaledVector(axis, 0.21 * span)
          axis.addScaledVector(n, -0.77 * rise)
          axis.y -= droop + 0.09
          axis.normalize()
          p.addScaledVector(axis, 0.21 * span)
          j = strand(j, width * 0.59, 0.142 * span, tone * 1.035, alpha * 0.68)
        } else {
          p.addScaledVector(axis, 0.36 * span)
          j = strand(j, width, 0.238 * span, tone, alpha)
        }
      }
    }
    mesh.setData(rows)
  }
  return { root, update, dispose }
}
