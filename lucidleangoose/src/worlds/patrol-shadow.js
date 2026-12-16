import {
  AlphaFormat,
  DataTexture,
  LinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three'

// Composite all projected footprints into one plane. Maximum coverage keeps
// the intersections of the hundreds of overlapping fields from going black.
// Texture U follows the projected sun direction, so the contact patches have
// the same resolution and softness throughout a turn.
const density = 7
const width = 44 * density,
  height = 26 * density
const sun = new Vector3(0.77, 0.43, -0.67).normalize()
const slope = Math.hypot(sun.x, sun.z) / sun.y
const up = new Vector3(0, 1, 0)
const origin = 13 * density
const worldU = sun.clone().setY(0).normalize().negate()
const worldV = new Vector3().crossVectors(up, worldU)

// The two landing outlines are public/london/map.json records 147 and 248
// (decimetres, © OpenStreetMap contributors, see public/london/credits.txt).
// Keep the same light-space axes as the shadow so a turn never rotates the
// receiver. The maintenance deck occupies the actual crown, not its base.
function project(x, z) {
  return [(x * worldU.x + z * worldU.z) * density, (x * worldV.x + z * worldV.z) * density]
}
function roof(points) {
  return points.map(([x, z]) => project(x / 10, z / 10))
}
const cos = Math.cos(-0.1386),
  sin = Math.sin(-0.1386)
const receivers = {
  pavilion: roof([
    [569, 2034],
    [585, 2167],
    [664, 2127],
    [758, 2191],
    [814, 2070],
    [820, 1944],
    [715, 1901],
    [609, 1910],
  ]),
  tower: roof([
    [663, 1207],
    [1402, 1312],
    [1490, 709],
    [752, 603],
  ]),
  crown: [
    [-4.5, -5],
    [4.5, -5],
    [4.5, 5],
    [-4.5, 5],
  ].map(([x, z]) => project(1.375 + x * cos + z * sin, -3.275 - x * sin + z * cos)),
}
const ascending = (a, b) => a - b

export function patrolShadow(actor) {
  const coverage = new Uint8Array(width * height)
  const map = new DataTexture(coverage, width, height, AlphaFormat)
  map.magFilter = map.minFilter = LinearFilter
  const ground = new Mesh(
    new PlaneGeometry(width / density, height / density),
    new MeshBasicMaterial({ map, transparent: true, depthTest: true, depthWrite: false, fog: false }),
  )
  ground.name = 'Squibb · contact and sunlight'
  ground.renderOrder = -2
  ground.visible = false
  actor.add(ground)

  const u = new Vector3(),
    v = new Vector3(),
    normal = new Vector3(),
    position = new Vector3(),
    scale = new Vector3(),
    axis = new Vector3()
  const basis = new Matrix4(),
    turn = new Quaternion()
  let elevation = 0
  const cuts = []
  function clipToRoof(outline) {
    // Clear spans outside the footprint. A scanline can cross the concave
    // pavilion more than twice. Shrink each interval by half a texel to
    // keep bilinear sampling from bleeding past the parapet.
    const offsetU = origin - (position.dot(worldU) + elevation * slope) * density
    const offsetV = origin - position.dot(worldV) * density
    const pixel = (x) => Math.max(0, Math.min(width, x))
    for (let row = 0; row < height; row++) {
      const z = row + 0.5 - offsetV
      cuts.length = 0
      let prev = outline.at(-1)
      for (const cur of outline) {
        if (prev[1] > z !== cur[1] > z) {
          const f = (z - prev[1]) / (cur[1] - prev[1])
          cuts.push(prev[0] + f * (cur[0] - prev[0]) + offsetU)
        }
        prev = cur
      }
      if (cuts.length > 1) cuts.sort(ascending)
      let start = row * width
      for (let i = 0; i < cuts.length; i += 2) {
        coverage.fill(0, start, row * width + pixel(Math.ceil(cuts[i])))
        start = row * width + pixel(Math.floor(cuts[i + 1]))
      }
      coverage.fill(0, start, (row + 1) * width)
    }
  }

  // A broad penumbra for an elevated surface and a sharper core at ground
  // contact. Coordinates here are in the light-aligned plane, in metres.
  function oval(x, z, a, b, alpha, core) {
    const cx = origin + x * density - 0.5,
      cy = origin + z * density - 0.5
    const rx = a * density,
      ry = b * density
    const left = Math.max(0, Math.ceil(cx - rx)),
      right = Math.min(width - 1, Math.floor(cx + rx))
    const low = Math.max(0, Math.ceil(cy - ry)),
      high = Math.min(height - 1, Math.floor(cy + ry))
    const falloff = 1 / (1 - core)
    const peak = Math.floor(alpha)
    for (let row = low; row <= high; row++) {
      const y = (row - cy) / ry
      let index = row * width + left
      for (let col = left; col <= right; col++, index++) {
        if (coverage[index] >= peak) continue
        const x = (col - cx) / rx
        const k = Math.min(1, (1 - y * y - x * x) * falloff)
        if (k > 0) coverage[index] = Math.max(coverage[index], alpha * k * k * (3 - 2 * k))
      }
    }
  }
  function sample(x, y, z, r) {
    const a = x * u.x + y * u.y + z * u.z,
      b = x * v.x + y * v.y + z * v.z,
      h = x * normal.x + y * normal.y + z * normal.z
    const gap = Math.max(0, h + elevation - r)
    const blur = 0.085 + gap * 0.115
    const opacity = (125 * r) / (r + blur * 0.6)
    // Project the ball along the oblique sunlight, then soften it by height.
    oval(a + slope * h, b, r / sun.y + blur, r + blur, opacity, (r * 0.42) / (r + blur))
    if (gap < 2.5 && gap < 7 * r) {
      const spread = r + 0.14 + 0.62 * gap
      oval(a - slope * elevation, b, spread, spread, (210 * r) / (r + 0.08 + gap * 2.35), 0.04)
    }
  }

  return function update(signals, flight = null) {
    const anatomy = actor.children.find((child) => child.program)
    const program = anatomy?.program
    ground.visible = !!(
      actor.visible &&
      anatomy?.visible &&
      !program.soloLayer &&
      program.visibleGroups.length
    )
    if (!ground.visible) return
    actor.updateWorldMatrix(true, false)
    actor.matrixWorld.decompose(position, turn, scale)
    // The road mesh sits 18 cm above the quay. Roof elevations already
    // include the quay. Move the shadow along the ray as the actor rises.
    position.divideScalar(scale.x)
    elevation = position.y - (flight?.floor ?? 3.98)
    const receiver = receivers[flight?.surface]
    if (!Number.isFinite(elevation) || elevation < -0.05 || elevation >= 9) {
      ground.visible = false
      return
    }
    ground.material.opacity = 1 - MathUtils.smoothstep(elevation, 3, 9)
    turn.invert()
    u.copy(worldU).applyQuaternion(turn)
    v.copy(worldV).applyQuaternion(turn)
    normal.copy(up).applyQuaternion(turn)
    ground.quaternion.setFromRotationMatrix(basis.makeBasis(u, v, normal))
    ground.position
      .copy(u)
      .multiplyScalar(width / (2 * density) - origin / density + elevation * slope)
      .addScaledVector(normal, (receiver ? 0.015 : 0.025) - elevation)

    coverage.fill(0)
    // Read the evaluated field, including the current gait, head tracking
    // and tail dynamics. A hidden layer contributes no contact or cast.
    for (const group of program.visibleGroups) {
      const count = group.op === 'subtract' || group.op === 'smoothSubtract' ? 1 : group.shapes.length
      for (let j = 0; j < count; j++) {
        const s = group.shapes[j]
        const { center: c, size: d } = s
        if (s.type === 'taper') {
          const radius = Math.max(d.x, d.z)
          if ((radius < 0.105 && c.y > 0.68) || (radius < 0.19 && c.y > 1.35)) continue
          axis.set(0, d.y, 0).applyQuaternion(s.quat)
          const n = Math.max(1, Math.ceil((2 * d.y) / Math.max(0.27, radius)))
          for (let i = 0; i <= n; i++) {
            const f = i / n,
              k = 2 * f - 1
            sample(c.x + axis.x * k, c.y + axis.y * k, c.z + axis.z * k, d.x + (d.z - d.x) * f)
          }
        } else if (s.type === 'sweep') {
          // Quadratic sweeps drive the large curved muscles and spars.
          const radius = Math.max(d.x, d.y, d.z)
          if (radius < 0.14) continue
          const n = Math.min(
            16,
            Math.ceil((s.a.distanceTo(s.b) + s.b.distanceTo(s.c)) / Math.max(0.38, radius)) || 1,
          )
          for (let i = 0; i <= n; i++) {
            const f = i / n,
              a = (1 - f) ** 2,
              b = 2 * f * (1 - f),
              e = f * f
            axis.copy(s.a).multiplyScalar(a).addScaledVector(s.b, b).addScaledVector(s.c, e)
            sample(axis.x, axis.y, axis.z, a * d.x + b * d.y + e * d.z)
          }
        } else if (s.type === 'ellipsoid') {
          const radius = Math.cbrt(d.x * d.y * d.z)
          if (radius > 0.115) sample(c.x, c.y, c.z, radius)
        } else if (s.type === 'membrane' && s.layerId?.startsWith('/Wings/')) {
          // Translucent sail bays interrupt some of the light between spars.
          axis
            .copy(s.a)
            .add(s.b)
            .add(s.c)
            .multiplyScalar(1 / 3)
          oval(axis.dot(u) + slope * axis.dot(normal), axis.dot(v), 1.76, 0.86, 52, 0.06)
        }
      }
    }
    if (receiver) clipToRoof(receiver)
    map.needsUpdate = true
  }
}
