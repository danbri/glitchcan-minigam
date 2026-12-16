// A follicle belongs to a particular occurrence of a Lucid primitive, even
// when the same template is mirrored and each side has a different pose.
import { Group, Vector3 } from 'three'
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

// ---- the per-frame pass: no objects (every vector a slot of W), and only the patches whose inputs moved
// (dirty ranges: splats.js setRange, gpu-splats.js uploads them alone). docs/fox-body-20261216.md, section 4.
// W: p 0-2, n 3-5, tangent 6-8, v 9-11, u 12-14, axis 15-17, colour 18-20, width 21, span 22, tone 23, alpha 24,
// a vector to turn 25-27.
// Module-level functions (not closures per coat): a call site with one target is inlined, so no double is boxed.
const W = new Float64Array(28)
// Follicles packed once per binding (F_* offsets of one follicle's record in a patch's Float64Array).
const FX = 0,
  FY = 1,
  FT = 2,
  FGUARD = 3,
  FSIDE = 4,
  FRISE = 5,
  FLEN = 6,
  FWIDTH = 7,
  FTONE = 8,
  FALPHA = 9,
  FOFF = 10,
  FN = 11
function pack(patches) {
  for (const patch of patches) {
    const f = patch.follicles
    const a = (patch.packed = new Float64Array(f.length * FN))
    for (let k = 0; k < f.length; k++) {
      const o = k * FN,
        r = f[k]
      a[o + FX] = r.x
      a[o + FY] = r.y
      a[o + FT] = r.t
      a[o + FGUARD] = r.guard ? 1 : 0
      a[o + FSIDE] = r.side
      a[o + FRISE] = r.rise
      a[o + FLEN] = r.length
      a[o + FWIDTH] = r.width
      a[o + FTONE] = r.tone
      a[o + FALPHA] = r.alpha
      a[o + FOFF] = r.offset ?? 0
    }
    // what the patch was last written from: shape (SIG_SHAPE values) and the coat's inputs (SIG_COAT); NaN: never
    patch.sig = new Float64Array(SIG).fill(NaN)
    const sh = patch.shape
    patch.extent = sh.type === 'ellipsoid' ? max(sh.size.x, sh.size.y, sh.size.z) : sh.a.distanceTo(sh.c) + sh.size.y
  }
}
// the follicle's root, normal, comb (tangent) and side vector into W (attach above, without objects)
function attachW(shape, part, lay, a, o) {
  const t = a[o + FT],
    s = 1 - t,
    fx = a[o + FX],
    fy = a[o + FY]
  const size = shape.size
  if (shape.type === 'ellipsoid') {
    const r = sqrt(4 * t * s)
    const px = fx * r,
      py = fy * r,
      pz = 2 * t - 1
    W[25] = px / size.x
    W[26] = py / size.y
    W[27] = pz / size.z
    rot(shape.quat, 3)
    norm(3)
    W[25] = px * size.x
    W[26] = py * size.y
    W[27] = pz * size.z
    rot(shape.quat, 0)
    W[0] += shape.center.x
    W[1] += shape.center.y
    W[2] += shape.center.z
    W[25] = 0
    W[26] = -0.31
    W[27] = -1
    rot(shape.quat, 6)
    crossW(3, 6, 9)
    return
  }
  const A = shape.a,
    B = shape.b,
    C = shape.c
  const ss = s * s,
    ts = 2 * t * s,
    tt = t * t
  W[0] = A.x * ss + B.x * ts + C.x * tt
  W[1] = A.y * ss + B.y * ts + C.y * tt
  W[2] = A.z * ss + B.z * ts + C.z * tt
  W[6] = (B.x - A.x) * s + (C.x - B.x) * t
  W[7] = (B.y - A.y) * s + (C.y - B.y) * t
  W[8] = (B.z - A.z) * s + (C.z - B.z) * t
  const speed = sqrt(W[6] * W[6] + W[7] * W[7] + W[8] * W[8])
  if (speed < 1e-7) (W[6] = 0), (W[7] = 0), (W[8] = 1)
  else (W[6] /= speed), (W[7] /= speed), (W[8] /= speed)
  // v = tangent x reference (Y for the cheeks, else X); if parallel, tangent x Z
  if (part === 'Mask') (W[9] = -W[8]), (W[10] = 0), (W[11] = W[6])
  else (W[9] = 0), (W[10] = W[8]), (W[11] = -W[7])
  if (W[9] * W[9] + W[10] * W[10] + W[11] * W[11] < 1e-8) (W[9] = W[7]), (W[10] = -W[6]), (W[11] = 0)
  norm(9)
  crossW(9, 6, 12)
  const slope = max(-0.95, min(0.95, (s * (size.y - size.x) + t * (size.z - size.y)) / max(speed, 1e-7)))
  const k = sqrt(1 - slope * slope)
  for (let i = 0; i < 3; i++) W[3 + i] = (W[12 + i] * fx + W[9 + i] * fy) * k - W[6 + i] * slope
  const radius = ss * size.x + ts * size.y + tt * size.z
  W[0] += W[3] * radius
  W[1] += W[4] * radius
  W[2] += W[5] * radius
  if (lay) (W[6] *= lay), (W[7] *= lay), (W[8] *= lay)
  else (W[6] = 0), (W[7] = -0.52), (W[8] = -1)
}
function rot(q, o) {
  // v + 2 q.xyz x (q.xyz x v + w v), v in W[25..27]
  const x = W[25],
    y = W[26],
    z = W[27]
  const qx = q.x,
    qy = q.y,
    qz = q.z,
    qw = q.w
  const tx = qy * z - qz * y + qw * x,
    ty = qz * x - qx * z + qw * y,
    tz = qx * y - qy * x + qw * z
  W[o] = x + 2 * (qy * tz - qz * ty)
  W[o + 1] = y + 2 * (qz * tx - qx * tz)
  W[o + 2] = z + 2 * (qx * ty - qy * tx)
}
function norm(o) {
  const l = sqrt(W[o] * W[o] + W[o + 1] * W[o + 1] + W[o + 2] * W[o + 2]) || 1
  W[o] /= l
  W[o + 1] /= l
  W[o + 2] /= l
}
function crossW(a, b, o) {
  const x = W[a + 1] * W[b + 2] - W[a + 2] * W[b + 1],
    y = W[a + 2] * W[b] - W[a] * W[b + 2],
    z = W[a] * W[b + 1] - W[a + 1] * W[b]
  W[o] = x
  W[o + 1] = y
  W[o + 2] = z
}
// one Gaussian at W's root along W's axis: the quaternion turning +Z onto the axis (Quaternion.setFromUnitVectors)
function strand(rows, j) {
  rows[j] = W[0]
  rows[j + 1] = W[1]
  rows[j + 2] = W[2]
  const ax = W[15],
    ay = W[16],
    az = W[17]
  let qx, qy, qz, qw
  const r = az + 1
  if (r < 1e-8) (qx = 0), (qy = -1), (qz = 0), (qw = 0)
  else (qx = -ay), (qy = ax), (qz = 0), (qw = r)
  const l = sqrt(qx * qx + qy * qy + qz * qz + qw * qw) || 1
  rows[j + 3] = qx / l
  rows[j + 4] = qy / l
  rows[j + 5] = qz / l
  rows[j + 6] = qw / l
  rows[j + 7] = rows[j + 8] = W[21]
  rows[j + 9] = W[22]
  const tone = W[23]
  rows[j + 10] = min(1, W[18] * tone)
  rows[j + 11] = min(1, W[19] * tone)
  rows[j + 12] = min(1, W[20] * tone)
  rows[j + 13] = W[24]
  return j + FLOATS_PER_SPLAT
}

// The comb of one patch (constants of the coat and patch in K), from float offset j of rows; returns the next j.
// K: 0 sun x, 1 sun y, 2 sun z, 3 wind, 4 cy, 5 sy, 6 lateral, 7 vertical, 8 softness, 9 droop, 10 bend, 11 raise,
// 12 compression, 13 growth, 14 length, 15 lite, 16 mantle, 17 stride
const K = new Float64Array(18)
function combPatch(rows, patch, j) {
  const { shape, part, lay } = patch
  const a = patch.packed
  const sunX = K[0],
    sunY = K[1],
    sunZ = K[2],
    wind = K[3],
    cy = K[4],
    sy = K[5],
    lateral = K[6],
    vertical = K[7],
    softness = K[8],
    droop = K[9],
    bend = K[10],
    raise = K[11],
    compression = K[12],
    growth = K[13],
    length = K[14],
    lite = K[15],
    mantle = K[16],
    stride = K[17]
  const c0 = shape.color,
    c1 = shape.endColor
  const n = patch.follicles.length
  for (let k = 0; k < n; k += stride) {
    const o = k * FN
    attachW(shape, part, lay, a, o)
    const lift = raise * clamp(W[4] + 0.1)
    // axis = tangent + side v; wind, lateral slip, vertical, droop, bend; then off the normal and lifted by rise
    const side = a[o + FSIDE]
    let ax = W[6] + W[9] * side,
      ay = W[7] + W[10] * side,
      az = W[8] + W[11] * side
    ax += (wind * cy - 0.12 * lateral) * softness
    ay -= vertical * softness + 0.38 * droop
    az += (wind * sy - bend) * softness
    const nx = W[3],
      ny = W[4],
      nz = W[5]
    const d = ax * nx + ay * ny + az * nz
    ax -= nx * d
    ay -= ny * d
    az -= nz * d
    const tn = W[6] * nx + W[7] * ny + W[8] * nz
    const align = clamp((W[6] * W[6] + W[7] * W[7] + W[8] * W[8] - tn * tn) * 4)
    const rise = (a[o + FRISE] + lift) * (1 - compression)
    let l = sqrt(ax * ax + ay * ay + az * az) || 1
    ax = ax / l + nx * rise
    ay = ay / l + ny * rise
    az = az / l + nz * rise
    l = sqrt(ax * ax + ay * ay + az * az) || 1
    W[15] = ax / l
    W[16] = ay / l
    W[17] = az / l
    const span = growth * a[o + FLEN] * (0.65 + 0.35 * align) * (1 - 0.4 * compression)
    const width = min(a[o + FWIDTH] * 1.21, span * 0.051) * (lite ? 1.42 : 1)
    const loft = (mantle ? 0.0028 : 0.001) + a[o + FOFF]
    W[0] += nx * loft
    W[1] += ny * loft
    W[2] += nz * loft
    const t = a[o + FT]
    let r = c0.x,
      g = c0.y,
      b = c0.z
    if (c1) (r += (c1.x - r) * t), (g += (c1.y - g) * t), (b += (c1.z - b) * t)
    const direct = max(0, nx * sunX + ny * sunY + nz * sunZ),
      sky = 0.5 + 0.5 * ny
    const halo = 0.062 * direct * sky
    W[18] = sqrt(max(0, r * (0.35 + 0.25 * sky + 0.9 * direct) + halo))
    W[19] = sqrt(max(0, g * (0.3 + 0.38 * sky + 0.67 * direct) + 0.58 * halo))
    W[20] = sqrt(max(0, b * (0.29 + 0.49 * sky + 0.39 * direct) + 0.25 * halo))
    const tone = a[o + FTONE] * (0.62 + 0.38 * clamp(W[1] * 6))
    const alpha = a[o + FALPHA] * min(1, length * 3) * (1.08 + 0.23 * clamp(length - 1))
    if (a[o + FGUARD]) {
      // The root lifts clear of the coat. The distal half lies flatter
      // and tapers, with a touch of gravity and a soft sunlit tip.
      for (let i = 0; i < 3; i++) W[i] += W[15 + i] * 0.23 * span
      W[21] = width
      W[22] = 0.159 * span
      W[23] = tone * 0.96
      W[24] = alpha
      j = strand(rows, j)
      for (let i = 0; i < 3; i++) W[i] += W[15 + i] * 0.21 * span
      W[15] -= nx * 0.77 * rise
      W[16] -= ny * 0.77 * rise + droop + 0.09
      W[17] -= nz * 0.77 * rise
      norm(15)
      for (let i = 0; i < 3; i++) W[i] += W[15 + i] * 0.21 * span
      W[21] = width * 0.59
      W[22] = 0.142 * span
      W[23] = tone * 1.035
      W[24] = alpha * 0.68
      j = strand(rows, j)
    } else {
      for (let i = 0; i < 3; i++) W[i] += W[15 + i] * 0.36 * span
      W[21] = width
      W[22] = 0.238 * span
      W[23] = tone
      W[24] = alpha
      j = strand(rows, j)
    }
  }
  return j
}

// A patch is rewritten when its shape or the coat's inputs moved past these tolerances (body metres, unit
// quaternions, linear colour, and the inputs' own units); otherwise its splats keep last frame's values and are
// not uploaded. 0.5 mm at the sparring fox's size: 2 mm on a pack fox seen from 10 to 30 m.
const SIG_SHAPE = 26,
  SIG = SIG_SHAPE + 10
const TOL = new Float64Array(SIG)
TOL.fill(5e-4, 0, 15) // a, b, c, size, centre
TOL.fill(2e-3, 15, 19) // quat
TOL.fill(4e-3, 19, 26) // colour, end colour and its flag
// the coat's inputs: sun (sin, cos yaw), hackles, brace, lateral, vertical, wake, wind, length, visible
TOL.set([0.01, 0.01, 0.02, 0.01, 0.03, 0.02, 0.02, 0.01, 0, 0], SIG_SHAPE)
const now = new Float64Array(SIG)
function vec(v, o) {
  now[o] = v.x
  now[o + 1] = v.y
  now[o + 2] = v.z
}
function moved(patch, coat, scale) {
  const shape = patch.shape
  if (shape.type === 'ellipsoid') {
    vec(shape.center, 0)
    now[3] = now[4] = now[5] = now[6] = now[7] = now[8] = 0
  } else {
    vec(shape.a, 0)
    vec(shape.b, 3)
    vec(shape.c, 6)
  }
  vec(shape.size, 9)
  if (shape.center) vec(shape.center, 12)
  const q = shape.quat
  if (q) (now[15] = q.x), (now[16] = q.y), (now[17] = q.z), (now[18] = q.w)
  vec(shape.color, 19)
  if (shape.endColor) vec(shape.endColor, 22)
  now[25] = shape.endColor ? 1 : 0
  now.set(coat, SIG_SHAPE)
  const sig = patch.sig
  // a short sweep turns its hairs more for the same move of its ends: its tolerance is a share of its size
  const own = 0.04 * patch.extent
  let change = false
  for (let i = 0; i < SIG; i++) {
    const d = Math.abs(now[i] - sig[i])
    const tol = i < 15 ? min(TOL[i] * scale, own) : i < 19 ? TOL[i] * scale : TOL[i]
    if (!(d <= tol)) {
      change = true
      break
    }
  }
  if (change) sig.set(now)
  return change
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

  const coatIn = new Float64Array(10)
  let uploaded = 0,
    frame = 0
  /**
   * Comb and shade the coat on the posed field. lite: a quarter of the strands (the encounter's distant pack).
   * tolerance: the factor on the rewrite tolerances (1: 0.5 mm in the body's frame; a pack fox seen from 10 to 30 m
   * takes 4). Only the patches whose shape or inputs moved past them are rewritten and uploaded (uploaded, bytes).
   */
  function update(actor, channels, params, program, lite, tolerance = 1) {
    if (attached !== program) {
      patches = bind(program, 19853 + index, surface)
      pack(patches)
      attached = program
    }
    const stride = lite ? 3 : 1
    let count = 0
    for (const patch of patches) count += patch.count
    count /= lite ? 4 : 1
    const length = min(2, max(0, params.furLength ?? 1))
    uploaded = 0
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
      for (const patch of patches) patch.sig.fill(NaN)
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
    K[0] = sun.x
    K[1] = sun.y
    K[2] = sun.z
    K[3] = wind
    K[4] = cy
    K[5] = sy
    K[6] = lateral
    K[7] = vertical
    K[14] = length
    K[15] = lite ? 1 : 0
    K[17] = stride
    coatIn[0] = sy
    coatIn[1] = cy
    coatIn[2] = hackles
    coatIn[3] = brace
    coatIn[4] = lateral
    coatIn[5] = vertical
    coatIn[6] = wake
    coatIn[7] = wind
    coatIn[8] = length
    // a distant coat (tolerance > 1) combs its body, head and brush patches every other frame, half of them each
    // frame; the legs move fastest under the coat and are combed every frame
    frame++
    let j = 0,
      first = -1,
      last = -1,
      slow = 0
    for (const patch of patches) {
      const { shape, part } = patch
      const end = j + (patch.count / (lite ? 4 : 1)) * FLOATS_PER_SPLAT
      coatIn[9] = visible.has(shape) ? 1 : 0
      const leg = part === 'Foreleg' || part === 'Hindleg'
      const turn = tolerance > 1 && !leg && (slow++ + frame) % 2 === 1 && patch.sig[0] === patch.sig[0]
      if (turn || !moved(patch, coatIn, tolerance)) {
        if (first >= 0) flush(first, last)
        first = -1
        j = end
        continue
      }
      if (first < 0) first = j
      last = end
      if (!coatIn[9]) {
        rows.fill(0, j, end)
        j = end
        continue
      }
      const contact = part === 'Collar' || part === 'Mask' || part === 'Foreleg'
      const compression = contact ? 0.75 * brace : 0
      const brush = part === 'Brush'
      const mantle = part === 'Mantle'
      // Longer coats gain density and hang down. The close fur of the
      // face, paws and ears grows appreciably less than the tail and ruff.
      const resistance = patch.length < 0.02 ? 2.6 : 0.7
      const softness = clamp((patch.length - 0.009) * 37)
      K[8] = softness
      K[9] = (0.045 + 0.25 * clamp(length - 1)) * softness
      K[10] = (brush ? 0.29 : 0.13) * wake + 0.3 * compression
      K[11] = mantle || part === 'Collar' ? 0.39 * hackles : 0
      K[12] = compression
      K[13] = (length * (1 + resistance)) / (1 + resistance * length)
      K[16] = mantle ? 1 : 0
      combPatch(rows, patch, j)
      j = end
    }
    if (first >= 0) flush(first, last)
  }
  // one run of rewritten patches (float offsets in rows) to the splat mesh's pending upload
  function flush(first, last) {
    mesh.setRange(rows, first / FLOATS_PER_SPLAT, (last - first) / FLOATS_PER_SPLAT)
    uploaded += ((last - first) / FLOATS_PER_SPLAT) * 64
  }
  return {
    root,
    update,
    dispose,
    /** The bound patches (shape, part, count): for tests and tools. */
    get patches() {
      return patches
    },
    /** Bytes of fur records changed (and so uploaded) by the last update. */
    get uploaded() {
      return uploaded
    },
  }
}
