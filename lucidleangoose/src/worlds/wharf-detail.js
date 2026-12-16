// Illustrated fittings, in metres, aligned to the supplied outlines, heights
// and street centrelines. All objects share the district's transform.
import * as T from 'three'
import { random } from '../engine/nature.js'
import { patrolRoute } from './patrol-route.js'
import { planeTrees } from './londonLandscape.js'

const iron = 0x273241,
  nickel = 0xa4acb0,
  stone = 0xacaba2,
  gold = 0xe0a759,
  white = 0xe1e0d3
const { sin, cos, hypot, atan2, PI } = Math
const quay = 3.8
const clamp01 = (x) => Math.min(1, Math.max(0, x))

function footprint(path) {
  const points = []
  for (let i = 0; i < path.length; i += 2) points.push([path[i] / 10, path[i + 1] / 10])
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1])
  const west = Math.min(...xs),
    east = Math.max(...xs),
    north = Math.min(...zs),
    south = Math.max(...zs)
  function contains(x, z) {
    if (x < west || x > east || z < north || z > south) return false
    let inRing = false
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [a, b] = points[j],
        [c, d] = points[i]
      if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inRing = !inRing
    }
    return inRing
  }
  return { points, contains }
}

function segment(x, z, a, b) {
  const length = hypot(a - x, b - z)
  const u = (a - x) / (length || 1),
    v = (b - z) / (length || 1)
  return {
    x,
    z,
    length,
    yaw: -atan2(v, u),
    distance(px, pz) {
      const dx = px - x,
        dz = pz - z
      const s = length * clamp01((dx * u + dz * v) / length)
      return hypot(dx - u * s, dz - v * s)
    },
  }
}

// The face of each wayfinding totem carries the actual district plan.
function districtMap(data) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#152c3e'
  ctx.fillRect(0, 0, 256, 512)
  ctx.fillStyle = '#f7c34f'
  ctx.fillRect(0, 0, 256, 42)
  ctx.font = 'bold 25px sans-serif'
  ctx.fillStyle = '#142e46'
  ctx.fillText('CANARY WHARF', 12, 30)
  ctx.fillStyle = '#ecf4ed'
  ctx.font = 'bold 22px sans-serif'
  ctx.fillText('E14   /   Docklands', 12, 83)
  ctx.save()
  ctx.beginPath()
  ctx.rect(10, 106, 236, 345)
  ctx.clip()
  ctx.fillStyle = '#237690'
  ctx.fillRect(10, 106, 236, 345)
  ctx.translate(128, 244)
  ctx.scale(0.023, 0.023)
  function path(rings, colour) {
    ctx.beginPath()
    for (const p of rings) {
      ctx.moveTo(p[0], p[1])
      for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
      ctx.closePath()
    }
    ctx.fillStyle = colour
    ctx.fill('evenodd')
  }
  for (const p of data.land) path(p, '#647886')
  for (const p of data.parks) path(p, '#86ad82')
  for (const [h, , , , p] of data.buildings) if (h > 12) path([p], h >= 185 ? '#ffce62' : '#bdcbd0')
  ctx.restore()
  ctx.font = '16px sans-serif'
  ctx.fillStyle = '#cad6de'
  ctx.fillText('N ↑', 13, 486)
  ctx.fillText('0', 77, 486)
  ctx.fillRect(96, 479, 46, 3)
  ctx.fillText('200 m', 155, 486)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Four rows of staggered granite setts. Bevel highlights and chipped
// edges are baked into a repeating metre-scale patch, including in Node.
function granite() {
  const rand = random(17719)
  const pixels = new Uint8ClampedArray(512 * 256 * 4)
  const tones = Array.from({ length: 20 }, () => rand() * 19 - 9)
  for (let z = 0; z < 256; z++)
    for (let x = 0; x < 512; x++) {
      const row = z >> 6
      const u = (x + (row & 1) * 51.2) % 512
      const slab = Math.floor(u / 102.4)
      const dx = u - slab * 102.4,
        dz = z % 64
      const joint = Math.min(dx, 102.4 - dx, dz, 64 - dz)
      const coarse = 4 * Math.sin(x * 0.067 + Math.sin(z * 0.1)) + 3 * Math.cos(z * 0.31 - x * 0.18)
      const grit = (rand() - 0.5) * 21 + coarse
      const seam = joint < 0.94 + rand() * 0.48 ? -58 : dx < 2.6 || dz < 2.6 ? 19 : joint < 2.8 ? -14 : 0
      const value =
        150 + tones[5 * row + slab] + grit + seam - 16 * Math.exp(-Math.min(z, 255 - z) * 0.119)
      const i = 4 * (z * 512 + x)
      pixels[i] = value + 2
      pixels[i + 1] = value
      pixels[i + 2] = value + 1
      pixels[i + 3] = 255
    }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), 512, 256)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshStandardMaterial({ map, roughness: 0.83 })
}

// Local +X follows a kerb or parapet. Each family uses a single instanced
// draw, with fixed per-instance tint and a full local-to-district matrix.
function batches(root, data, rooftops, maxDistance, paving) {
  const lit = new T.MeshStandardMaterial({ roughness: 0.72 })
  const light = new T.MeshBasicMaterial()
  const solid = new T.BoxGeometry()
  const sets = []
  const map = rooftops ? null : districtMap(data)
  const board = new T.MeshBasicMaterial({ map, color: map ? 0xffffff : 0x234057 })
  const add = (name, geometry, material = lit) => {
    const rows = []
    sets.push({ name, geometry, material, rows })
    return rows
  }
  const boxes = add('Street and rooftop fittings', solid)
  // Cap the upper face. All lower faces meet a plinth or planting bed.
  const tube = new T.CylinderGeometry(0.5, 0.5, 1, 8)
  tube.setIndex(Array.from(tube.index.array.slice(0, 72)))
  tube.clearGroups()
  const rods = add('Posts and cooling fans', tube)
  const panels = add('Pedestrian maps', new T.PlaneGeometry(), board)
  const lamps = add('Illuminated panels', solid, light)
  const globes = add('Amber crossing beacons', new T.IcosahedronGeometry(0.5, 0), light)
  const trees = [],
    shrubs = []
  const ground = new T.PlaneGeometry().rotateX(-PI / 2)
  const paint = add('Crosswalks and road paint', ground)
  const slabs = add('Granite paving', ground, rooftops ? lit : granite())

  function frame(x, y, z, yaw) {
    const u = cos(yaw),
      v = -sin(yaw)
    const point = (s, d) => [x + s * u - d * v, z + s * v + d * u]
    const place =
      (rows, walkable = false) =>
      (s, h, d, w, height, depth, tint, turn = 0) => {
        const [px, pz] = point(s, d)
        rows.push([px, y + h, pz, w, height, depth, tint, yaw + turn])
        if (walkable) paving?.add(px, y + h + (rows === boxes ? height / 2 : 0), pz, w, depth, yaw + turn)
      }
    return {
      point,
      box: place(boxes),
      rod: place(rods),
      light: place(lamps),
      leaf: place(shrubs),
      tree: place(trees),
      globe: place(globes),
      board: place(panels),
      paint: place(paint),
      bed: place(boxes, true),
      pave: place(slabs, true),
    }
  }
  function build() {
    planeTrees(root, trees, shrubs)
    const matrix = new T.Matrix4(),
      size = new T.Vector3(),
      color = new T.Color()
    for (const { name, geometry, material, rows } of sets) {
      if (!rows.length) continue
      const mesh = new T.InstancedMesh(geometry, material, rows.length)
      mesh.name = name
      if (rows === boxes) mesh.userData.staticInstances = true
      if (maxDistance) mesh.userData.maxDistance = maxDistance
      // Flat on the ground or a roof: from the water mirror's camera, below, the
      // surface under it hides it, so the reflection pass skips it (gpu-mesh.js).
      if (geometry === ground) mesh.userData.reflect = false
      rows.forEach(([x, y, z, w, h, d, tint, yaw], i) => {
        matrix
          .makeRotationY(yaw)
          .scale(size.set(w, h, d))
          .setPosition(x, y, z)
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color.set(tint))
      })
      root.add(mesh)
    }
  }
  return { frame, build }
}

function roofs(buildings, frame) {
  const towers = buildings.filter((b) => b.h >= 45)
  for (const { h, min, style, ring } of towers) {
    if (style === 'spire' || min > 85) continue
    const points = ring.points
    const x = points.reduce((n, p) => n + p[0], 0) / points.length
    const z = points.reduce((n, p) => n + p[1], 0) / points.length
    // Keep equipment off the pyramid, setbacks and overlapping upper floors.
    if (
      hypot(x, z) > 1120 ||
      !ring.contains(x, z) ||
      towers.some((t) => t.h > h && t.ring.contains(x, z))
    )
      continue
    const edges = points
      .map(([a, b], i) => segment(a, b, ...points[(i + 1) % points.length]))
      .filter((e) => e.length > 0.1)
    if (!edges.length) continue
    const radius = Math.min(...edges.map((e) => e.distance(x, z)))
    if (radius < 4.5) continue
    const longest = edges.reduce((a, b) => (a.length > b.length ? a : b))
    const y = quay + h
    const { box, rod, light } = frame(x, y, z, longest.yaw)
    const size = Math.min(1, radius / 11)
    const kit = h > 100 ? 0x7f919c : 0x627180
    // An access core with sill, louvred screen, projecting cap and aerial.
    box(-2 * size, 0.14, 0, 9 * size, 0.27, 11 * size, iron)
    box(-2 * size, 1.67, 0, 8 * size, 3, 9.4 * size, kit)
    box(-2 * size, 3.24, 0, 8.44 * size, 0.19, 9.84 * size, nickel)
    for (let i = 0; i < 4; i++)
      box(-2 * size, 0.68 + i * 0.52, 0, 8.08 * size, 0.175, 9.52 * size, 0x435365)
    if (h > 95 && h < 200) {
      rod(-3 * size, 6, 1, 0.14, 5.5, 0.14, nickel)
      box(-3 * size, 6.6, 1, 1.42, 0.068, 0.13, iron)
      light(-3 * size, 8.8, 1, 0.22, 0.2, 0.22, 0xff3823)
    }
    // Bank of fan coils on plinths with recessed grilles and spindle caps.
    for (const d of [-3.54, 0, 3.54]) {
      box(4.85 * size, 0.67, d * size, 4.2 * size, 1.29, 3.21 * size, nickel)
      rod(4.85 * size, 1.34, d * size, 2.79 * size, 0.16, 2.79 * size, iron)
      rod(4.85 * size, 1.46, d * size, 0.69 * size, 0.2, 0.69 * size, kit)
      if (h > 90)
        for (let i = 0; i < 3; i++)
          box(4.85 * size, 1.44, d * size, 2.65 * size, 0.05, 0.078, kit, (i * PI) / 3)
    }
    if (h > 72)
      for (const edge of edges) {
        if (edge.length < 3) continue
        const parapet = frame(edge.x, y, edge.z, edge.yaw)
        parapet.box(edge.length / 2, 0.38, 0, edge.length, 0.76, 0.24, 0x637387)
        parapet.box(edge.length / 2, 0.81, 0, edge.length + 0.05, 0.12, 0.32, nickel)
      }
  }
}

function tree(site, s, d, rand) {
  const h = 5.5 + rand() * 2
  site.box(s, -0.046, d, 1.46, 0.346, 1.46, iron)
  const y = h + 1.36,
    w = y * (0.75 + rand() * 0.23)
  site.tree(s, 0.124, d, w, y, w, rand() > 0.45 ? 0xffeeca : 0xdcf0e1, rand() * 6.28)
}

function bench({ box, leaf }, s, d, sign) {
  for (const side of [-1, 1]) box(s + side * 0.71, 0.341, d, 0.095, 0.46, 0.52, iron)
  for (let i = 0; i < 4; i++)
    box(s, 0.591, d + (i - 1.5) * 0.142, 1.95, 0.062, 0.124, i % 2 ? 0xa96641 : 0x9c5531)
  for (const side of [-1, 1]) box(s + side * 0.71, 0.794, d + sign * 0.262, 0.063, 0.55, 0.064, iron)
  for (let i = 0; i < 2; i++) box(s, 0.81 + i * 0.165, d + sign * 0.256, 1.95, 0.146, 0.072, 0xb67a52)
  box(s + 2.02, 0.431, d, 1.19, 0.63, 0.93, 0x525664)
  box(s + 2.02, 0.748, d, 1.21, 0.069, 0.97, nickel)
  for (let i = 0; i < 3; i++)
    leaf(s + 1.69 + 0.34 * i, 0.481, d, 0.92, 0.685, 0.94, i === 1 ? 0xffea99 : 0xbedaae, i * 2.4)
}

function crossing(site, s, free) {
  const { paint, rod, globe, box, point } = site
  for (let i = -2; i <= 2; i++) paint(s, 0.021, i * 1.06, 3.63, 1, 0.53, white)
  for (const side of [-1, 1]) {
    paint(s + side * 2.68, 0.022, side * 1.42, 0.19, 1, 2.74, white)
    box(s, 0.123, side * 3.69, 3.56, 0.014, 1.06, 0xc49076)
    // Black and white striped beacon and amber globe.
    const x = s + side * 1.98,
      d = side * 3.39
    if (!free(...point(x, d))) continue
    rod(x, 1.525, d, 0.107, 2.83, 0.107, iron)
    for (let k = 0; k < 4; k++) rod(x, 0.46 + 0.63 * k, d, 0.114, 0.313, 0.114, white)
    globe(x, 3.039, d, 0.342, 0.342, 0.342, 0xffb02f)
  }
}

function streets(data, buildings, frame) {
  const randomize = random(17064)
  const land = data.land.map((poly) => poly.map(footprint))
  const lots = buildings.filter((b) => b.min < 7)
  // Reserve a corridor for the moving character through Jubilee Place.
  const walk = patrolRoute.getSpacedPoints(144).map((p) => [10 * p.x, 10 * p.z])
  const clear = walk.slice(1).map((p, i) => segment(...walk[i], ...p))
  // The west approach is a pedestrian plaza between the lawns and the dock.
  // A low slate bed keeps the pearl paving flush with the street surface.
  for (const edge of clear) {
    if (edge.x > 0 || edge.z > 169 || edge.z < 47) continue
    const { bed, pave } = frame(edge.x, quay, edge.z, edge.yaw)
    const l = edge.length
    bed(l / 2, 0.073, 0, l + 0.14, 0.162, 5.96, 0x586575)
    for (const side of [-1, 1]) {
      bed(l / 2, 0.157, side * 2.85, l + 0.06, 0.042, 0.22, 0xb99b69)
      pave(l / 2, 0.179, side * 1.37, l - 0.021, 1, 2.691, 0xe4dfcf)
    }
  }
  const streets = []
  for (const [bridge, path] of data.roads)
    for (let i = 2; i < path.length; i += 2) {
      const edge = segment(path[i - 2] / 10, path[i - 1] / 10, path[i] / 10, path[i + 1] / 10)
      if (edge.length > 2 && hypot(edge.x, edge.z) < 510) streets.push({ ...edge, bridge })
    }
  function free(x, z) {
    return (
      !(x > -54 && x < 184 && z > 17 && z < 255 && clear.some((p) => p.distance(x, z) < 13.4)) &&
      !lots.some((b) => b.ring.contains(x, z)) &&
      land.some(([outer, ...holes]) => outer.contains(x, z) && !holes.some((p) => p.contains(x, z)))
    )
  }
  for (const road of streets) {
    const { length, x, z, bridge, yaw } = road
    const site = frame(x, quay + (bridge ? 4 : 0.18), z, yaw)
    const { box, rod, point, light, board } = site
    if (bridge) {
      box(length / 2, -0.315, 0, length, 0.595, 6.42, 0x4c545d)
      for (const side of [-1, 1]) box(length / 2, 0.284, side * 3.11, length, 0.691, 0.218, 0x8693a0)
      continue
    }
    if (length < 15) continue
    const core = hypot(x, z) < 345
    const run = length - 8
    const nearWalk = clear.some((w) => w.distance(...point(length / 2, 0)) < 9)
    for (const side of [-1, 1]) {
      // Flush footway, pale granite kerb and recessed gutter. The ground
      // shader already supplies the lane divider and continuous edge line.
      const mid = length / 2
      site.bed(mid, -0.075, side * 4.21, run, 0.369, 2.36, 0x858587)
      site.bed(mid, -0.038, side * 3.072, run, 0.31, 0.188, stone)
      site.bed(mid, -0.05, side * 2.92, run, 0.112, 0.118, 0x34323b)
      if (core) {
        const sections = Math.max(1, Math.round(run / 4.18))
        const pitch = run / sections
        for (let j = 0; j < sections; j++) {
          const start = 4 + j * pitch
          site.pave(
            start + pitch / 2,
            0.12,
            side * 4.27,
            pitch,
            1,
            2.22,
            j % 3 === 0 ? 0xe2ded9 : 0xf5f4ee,
          )
          if (nearWalk)
            for (let k = 0; k < 4; k++) {
              site.paint(start + k * pitch * 0.25, 0.128, side * 3.075, 0.027, 1, 0.179, 0x645e5b)
            }
        }
        for (let s = 7; s < length - 5; s += 9.6) {
          site.paint(s, 0.019, side * 2.893, 0.54, 1, 0.155, iron)
          if (nearWalk)
            for (let k = 0; k < 5; k++)
              site.paint(s - 0.21 + 0.105 * k, 0.023, side * 2.893, 0.033, 1, 0.153, 0x707573)
        }
      }
      const d = side * (nearWalk ? 14.7 : 3.64)
      for (let s = side === 1 ? 17 : 28; s < length - 5; s += core ? 28 : 43) {
        const [px, pz] = point(s, d)
        if (!free(px, pz) || streets.some((r) => r !== road && !r.bridge && r.distance(px, pz) < 3.5))
          continue
        if (!core) {
          box(s, 3.16, d, 0.155, 6.8, 0.155, iron)
          light(s, 6.58, d, 0.31, 0.125, 0.76, 0xffd99c)
          continue
        }
        rod(s, 3.28, d, 0.131, 7.11, 0.131, iron)
        box(s, 6.78, d - side * 0.642, 0.146, 0.127, 1.42, iron)
        light(s, 6.69, d - side * 1.18, 0.27, 0.079, 0.74, 0xffd99c)
        rod(s, 0.54, d, 0.236, 1.14, 0.236, 0x414958)
        rod(s, 1.13, d, 0.195, 0.085, 0.195, gold)
        const lane = d + side * 0.89
        if (s + 7 < length - 5 && free(...point(s + 7, lane))) tree(site, s + 7, lane, randomize)
        if (!nearWalk && s >= 12 && free(...point(s - 5, lane))) bench(site, s - 5, lane, side)
      }
    }
    if (core && length > 47) {
      crossing(site, 9, free)
      const s = length - 11,
        d = nearWalk ? 14.4 : 4.56
      if (!free(...point(s, d))) continue
      box(s, 1.117, d, 1.128, 2.8, 0.193, iron)
      for (const sign of [-1, 1])
        board(s, 1.439, d + sign * 0.101, 1.016, 2.032, 1, 0xffffff, sign < 0 ? PI : 0)
    }
  }
}

export function wharfDetail(data, rooftops = false, maxDistance = null, paving = null) {
  const root = new T.Group()
  root.name = 'Canary Wharf · street furniture and rooftop plant'
  const { frame, build } = batches(root, data, rooftops, maxDistance, paving)
  const buildings = data.buildings.map(([h, min, , style, path]) => ({
    h,
    min,
    style,
    ring: footprint(path),
  }))
  // The rooftop duel never descends to pavement level. Skip street props
  // and leaf geometry entirely, keeping parapets and lift plant in view.
  if (rooftops) {
    root.name = 'Canary Wharf · rooftop plant'
    roofs(
      buildings.filter((b) => b.h > 95),
      frame,
    )
    build()
    return root
  }
  roofs(buildings, frame)
  streets(data, buildings, frame)
  // East approach to Jubilee Park. Keep the trunks outside the folded
  // wings, with just the inner sprays reachable during a threat display.
  const rand = random(472)
  for (const [x, z] of [
    [156.2, 161.2],
    [154.9, 169.9],
    [153.6, 178.3],
    [142.6, 154.1],
    [141.9, 162.5],
    [140.4, 171.1],
    [138.5, 180.4],
  ])
    tree(frame(x, quay + 0.18, z, 0), 0, 0, rand)
  build()
  return root
}
