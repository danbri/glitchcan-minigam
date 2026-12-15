// Sun shadows for a globe world (#moglob): one shadow map from the real sun
// (sun-sky.js world.sky.sun), fitted round the eye and pushed ahead of it, and
// drawn again only when the fit, the sun or the scene changes. The mesh shader
// (gpu-mesh.js sunShadow) reads it with a 4-tap filtered compare (soft edges)
// or one tap on the quest tier. Casters: the opaque lit meshes inside the
// light's box (gpu-mesh.js draw phase 'shadow'); the terrain, ground layers,
// unlit ribbons and transparent things do not cast.
// Options: ?shadowsize=<texels>, ?shadowfar=<m>, ?shadowdebug. On or off: the compositor's layers node
// (world.shadows; docs/compositor-20261215.md), not a URL flag.
// Design and measurements: docs/beauty-20261215.md.
import { Matrix4, Vector3 } from 'three'
import { relativeViewProjection } from './floating-origin.js'
import { DEPTH_CLEAR, REVERSED_Z, depthCompare, reverseDepth } from './depth.js'

/** The shadow options of a tier (governor.js) and a query string. */
export function shadowOptions(
  search = globalThis.location?.search ?? '',
  hash = globalThis.location?.hash ?? '',
  tier = '',
) {
  const q = new URLSearchParams(search)
  const h = new URLSearchParams(hash.split('?')[1] ?? '')
  const get = (k) => q.get(k) ?? h.get(k)
  const small = /quest|phone/.test(tier ?? '')
  return {
    on: true,
    // Texels on a side; half the box's side in metres near the ground; metres toward the sun that casters may stand.
    size: Number(get('shadowsize')) || (small ? 1024 : 2048),
    half: small ? 45 : 110,
    reach: Number(get('shadowfar')) || (small ? 700 : 2400),
    taps: small ? 1 : 4,
    // ?shadowdebug: tint shadowed surfaces red (gpu-mesh.js).
    debug: get('shadowdebug') != null,
  }
}

const Q_SUN = 512 // sun direction quantum: 1/512 per component (about 0.1 degree)

/**
 * The light's view-projection (absolute world units, standard depth: 0 on the
 * sun's side) for a sun direction, an eye and its view direction.
 *   sun, up, eye, forward   unit vectors / points (arrays or {x, y, z})
 *   half      half the box side, world units; reach  world units toward the sun
 *   size      texels on a side (the centre snaps to whole steps of `step` texels)
 * Returns { matrix (16, column-major), texel (world units), key } or null when the sun is down.
 */
export function fitShadow({ sun, up, eye, forward, half, reach, size, step = 64, behind = null }) {
  const v = (a) => (Array.isArray(a) ? a : [a.x, a.y, a.z])
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const norm = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1
    return [a[0] / l, a[1] / l, a[2] / l]
  }
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
  let L = norm(v(sun).map((x) => Math.round(x * Q_SUN) / Q_SUN))
  const U = norm(v(up))
  if (dot(L, U) < 0.012) return null
  // Light axes: z toward the sun; x level with the ground (stable as the eye turns).
  const ref = Math.abs(dot(L, [0, 0, 1])) < 0.9 ? [0, 0, 1] : [1, 0, 0]
  const X = norm(cross(ref, L)),
    Y = cross(L, X)
  const E = v(eye),
    F = v(forward)
  // Push the box ahead of the eye along the ground: most of it is in view.
  const along = F.map((x, i) => x - U[i] * dot(F, U))
  const fl = Math.hypot(...along) || 1
  const C = E.map((x, i) => x + (along[i] / fl) * half * 0.55)
  const texel = (2 * half) / size
  const quantum = texel * step
  const cx = Math.round(dot(C, X) / quantum) * quantum,
    cy = Math.round(dot(C, Y) / quantum) * quantum
  const cz = Math.round(dot(C, L) / quantum) * quantum
  const top = cz + reach,
    bottom = cz - (behind ?? half * 1.5)
  const R = top - bottom
  // Rows: X/half, Y/half, -L/R (depth 0 at `top`), w = 1.
  const m = new Matrix4().set(
    X[0] / half,
    X[1] / half,
    X[2] / half,
    -cx / half,
    Y[0] / half,
    Y[1] / half,
    Y[2] / half,
    -cy / half,
    -L[0] / R,
    -L[1] / R,
    -L[2] / R,
    top / R,
    0,
    0,
    0,
    1,
  )
  return {
    matrix: m,
    texel,
    depthRange: R,
    key: [cx, cy, cz, half, ...L].map((x) => x.toFixed(5)).join(','),
  }
}

/**
 * GPU side. meshes: createMeshGPU's result (its shadowLayout and draw).
 * prepare(encoder, view) draws the map when needed and sets view.shadowGroup.
 */
export function createShadowGPU(device, meshes, options = shadowOptions()) {
  const size = options.size
  const map = device.createTexture({
    label: 'Sun shadow map',
    size: [size, size],
    format: 'depth32float',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  })
  const mapView = map.createView()
  // Lit where the receiver is nearer the sun than the caster: 'less' in standard Z.
  const sampler = device.createSampler({
    compare: depthCompare('less'),
    magFilter: 'linear',
    minFilter: 'linear',
  })
  const uniform = device.createBuffer({
    size: 96,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const group = device.createBindGroup({
    layout: meshes.shadowLayout,
    entries: [
      { binding: 0, resource: { buffer: uniform } },
      { binding: 1, resource: mapView },
      { binding: 2, resource: sampler },
    ],
  })
  const data = new Float32Array(24)
  const lightVP = new Matrix4(),
    relative = new Matrix4(),
    forward = new Vector3()
  let lastKey = '',
    lastRevision = -1,
    age = 0
  const stats = { renders: 0, frames: 0, on: false, half_m: 0, texel_m: 0, draws: 0, triangles: 0 }

  function off(view) {
    lastKey = ''
    data.fill(0)
    device.queue.writeBuffer(uniform, 0, data)
    view.shadowGroup = group
    stats.on = false
  }

  function prepare(encoder, view) {
    const { world, camera, eye } = view
    const sky = world?.sky
    const globe = world?.globe
    stats.frames++
    // world.shadows = false turns them off at run time (A/B measurements: scripts/beauty-browser.mjs).
    if (!options.on || world.shadows === false || !globe || !sky?.sun || view.mirrored) return off(view)
    const k = globe.scale
    // Height above the frame's ground under the eye (world units): the box grows with it, up to 1 km.
    const altitude = Math.max(
      0,
      globe.tangent([eye.x / k, eye.y / k, eye.z / k]).h - (globe.frame.origin.h ?? 0),
    )
    if (altitude > 2500) return off(view)
    const half = Math.min(1000, Math.max(options.half, altitude * 1.4)) * k
    camera.getWorldDirection(forward)
    const fit = fitShadow({
      sun: sky.sun,
      up: sky.up ?? [0, 1, 0],
      eye,
      forward,
      half,
      reach: options.reach * k,
      size,
    })
    if (!fit) return off(view)
    // The engine's depth convention (depth.js): reversed Z, the sun's side at 1.
    reverseDepth(lightVP.copy(fit.matrix))
    // Drawn again when the fit or the sun moves, when the scene changed (streaming; at most every
    // 20 frames, so a stream of small changes does not redraw it every frame), and every 240 frames.
    age++
    const changed = fit.key !== lastKey || (world.revision !== lastRevision && age >= 20) || age > 240
    if (changed) {
      lastKey = fit.key
      lastRevision = world.revision
      age = 0
      stats.renders++
      const pass = encoder.beginRenderPass({
        label: 'Sun shadow map',
        colorAttachments: [],
        depthStencilAttachment: {
          view: mapView,
          depthClearValue: DEPTH_CLEAR,
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
        },
      })
      const made = meshes.draw(
        pass,
        { ...view, vp: lightVP, mirrored: false, shadowCaster: true },
        'shadow',
      )
      stats.draws = made.draws
      stats.triangles = Math.round(made.triangles)
      pass.end()
    }
    relativeViewProjection(lightVP, view.origin ?? { x: 0, y: 0, z: 0 }, relative).toArray(data)
    // on, normal offset (world units), depth bias, texel in uv; taps, fade start, instant mode, -
    data[16] = 1
    data[17] = fit.texel * 1.2
    // Depth bias toward the sun, signed for the depth convention (the shader subtracts it).
    data[18] = ((0.06 * k) / fit.depthRange + 1.5e-5) * (REVERSED_Z ? -1 : 1)
    data[19] = 1 / size
    data[20] = options.taps
    data[21] = 0.82
    // At an instant the bake's shadows (for the look's sun) are wrong outside the map: none there.
    data[22] = sky.mode === 'instant' ? 1 : 0
    data[23] = options.debug ? 1 : 0
    device.queue.writeBuffer(uniform, 0, data)
    view.shadowGroup = group
    Object.assign(stats, {
      on: true,
      half_m: Math.round(half / k),
      texel_m: +(fit.texel / k).toFixed(3),
    })
  }
  return {
    prepare,
    stats: () => ({ ...stats, size, taps: options.taps }),
    /** Draw the map again on the next frame. */
    redraw() {
      lastKey = ''
    },
    dispose() {
      map.destroy()
      uniform.destroy()
    },
  }
}
