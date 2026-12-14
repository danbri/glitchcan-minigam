import * as T from 'three'
import { TileStream, tileOrigin } from '../engine/streaming.js'

// Every sample, including the prop scatter, uses absolute metres. No random
// sequence is shared between tiles, so revisiting an evicted tile is exact.
const { sin, cos, abs, floor, max, min } = Math
const smooth = (a, b, v) => T.MathUtils.smoothstep(v, a, b)
function hash(x, z, seed = 0) {
  let h = Math.imul(x, 0x1f1f1f1f) ^ Math.imul(z, 0x41c64e6d) ^ seed
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(x, z, s) {
  const i = floor(x / s),
    j = floor(z / s),
    u = smooth(0, 1, x / s - i),
    v = smooth(0, 1, z / s - j)
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  )
}
const river = (z) => 52 * sin(z / 151) - 32 * sin(z / 68) + 17 * sin(z / 45)
const width = (z) => 19 + 5 * sin(z / 38) + 2 * cos(z / 15)
function relief(x, z) {
  const near = noise(x, z, 15),
    rough = noise(x, z, 6),
    macro = noise(x, z, 127)
  const valley = abs(x - river(z)) - width(z) + 4 * near + 2 * rough - 3
  const foot = valley + 12 * near + 60 * noise(x, z, 77) - 66
  const cut = smooth(2, 45, foot)
  const mesa = 14 + 41 * smooth(0.22, 0.68, macro) + 32 * smooth(0.43, 0.65, noise(x, z, 52))
  const raw =
    smooth(-6, 4, valley) * 7 - 4 + smooth(1, 38, valley) * (7 + 9 * near + 4 * rough) + cut * mesa
  // Different erosion rates across alternating hard and soft strata.
  return (
    raw + smooth(4, 21, raw) * (1.8 * sin(raw * 0.46) + 0.65 * sin(1.23 * raw) + 2.4 * (rough - 0.5))
  )
}

const adobe = new T.Color('#bf5745'),
  rose = new T.Color('#853642'),
  honey = new T.Color('#ffae60')
const ochre = new T.Color('#ef9255'),
  sand = new T.Color('#ffce82'),
  water = new T.Color('#2896a8')
const foam = new T.Color('#95ecdb'),
  dusk = new T.Color('#283a5b')
// Seamless grain, sediment layers, hairline cracks. A single mipmapped
// texture is shared by every LOD. Water stretches it into narrow ripples.
function strataTexture() {
  const n = 256,
    pixels = new Uint8Array(n * n * 4)
  function field(x, z, s, sx = 1, sz = 1) {
    const i = floor(x / s),
      j = floor(z / s),
      u = smooth(0, 1, x / s - i),
      v = smooth(0, 1, z / s - j)
    const mx = n / s / sx - 1,
      mz = n / s / sz - 1
    return (
      (hash(i & mx, j & mz) * (1 - u) + hash((i + 1) & mx, j & mz) * u) * (1 - v) +
      (hash(i & mx, (j + 1) & mz) * (1 - u) + hash((i + 1) & mx, (j + 1) & mz) * u) * v
    )
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const w = field(i, j, 32),
        grain = field(i, j, 4)
      const v = j + 6 * w + 1.7 * grain
      const strata = field(i * 0.125, v, 2, 8)
      const ridge = smooth(0.66, 0.9, field(i * 0.25, w * 4 + j, 4, 4))
      const crack = smooth(0.7, 0.91, field(i + 0.9 * grain, j * 0.5, 8, 1, 2))
      const k = min(
        1,
        0.49 + 0.29 * strata + 0.2 * grain + 0.16 * hash(i, j) - 0.34 * ridge - 0.24 * crack,
      )
      pixels.set([255 * k, 250 * k, 245 * k, 255], (j * n + i) * 4)
    }
  const tex = new T.DataTexture(pixels, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

function landscape(tile, mat) {
  const { minX, minZ, size, centerX, centerZ } = tile
  // A regular 24 × 24 grid on a kilometre-wide root can skip the entire
  // riverbed. Refine only the corridor on these coarse levels. At >150m
  // from X=0 the channel and both banks are always outside the cell.
  const grid = 24,
    step = size / grid
  const xs = []
  for (let k = 0; k < grid; k++) {
    const west = minX + k * step
    const count = west < 150 && west + step > -150 ? max(1, Math.ceil(step / 5.34)) : 1
    for (let i = 0; i < count; i++) xs.push(west + (i * step) / count)
  }
  xs.push(minX + size)
  const stride = xs.length,
    cols = stride - 1,
    rows = cols > grid ? max(grid, size / 8) : grid
  const pos = [],
    rgb = [],
    uv = [],
    index = [],
    color = new T.Color()
  // Compute UVs in tile-local units with a small wrapping world offset.
  // They must stay aligned after a floating-origin shift or a parent swap.
  const x0 = minX % 256,
    z0 = minZ % 256
  function quad(a, b, c, d) {
    index.push(a, c, b, c, d, b)
  }
  const waterCells = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const x = xs[i],
        z = minZ + (j * size) / rows,
        y = relief(x, z),
        n = j * stride + i
      pos.push(x - centerX, y, z - centerZ)
      const u = x0 + (x - minX),
        v = z0 + (z - minZ)
      uv.push(u / 32 + v / 64, y / 22 + v / 128 - u / 256 + 0.05 * sin(z / 64))
      const band = y + 4 * sin(z / 79) + 2 * sin(x / 53)
      const wash = 0.5 + 0.5 * sin(0.49 * band)
      color
        .copy(rose)
        .lerp(adobe, 0.25 + 0.74 * wash)
        .lerp(ochre, 0.43 * smooth(19, 92, y))
      color.lerp(honey, 0.9 * smooth(0.58, 1, wash) * smooth(0.45, 1, sin(band * 0.17)))
      color
        .lerp(sand, 1 - smooth(3, 14, y))
        .multiplyScalar(0.96 + 0.62 * noise(x, z, 4) + 0.18 * sin(band * 1.8))
      rgb.push(color.r, color.g, color.b)
      if (i && j) {
        const a = n - stride - 1,
          b = n - stride,
          c = n - 1
        quad(a, b, c, n)
        if (min(y, pos[3 * a + 1], pos[3 * b + 1], pos[3 * c + 1]) < 0.16) waterCells.push(n)
      }
    }
  // Duplicate the top rim so normals do not turn down at a LOD seam.
  for (const [start, inc, len] of [
    [0, 1, cols],
    [cols, stride, rows],
    [stride * (rows + 1) - 1, -1, cols],
    [stride * rows, -stride, rows],
  ]) {
    for (let i = 0; i <= len; i++) {
      const q = start + inc * i,
        p = 3 * q,
        n = pos.length / 3
      pos.push(pos[p], pos[p + 1], pos[p + 2], pos[p], pos[p + 1] - 170, pos[p + 2])
      uv.push(uv[2 * q], uv[2 * q + 1], uv[2 * q], uv[2 * q + 1] - 170 / 22)
      rgb.push(rgb[p], rgb[p + 1], rgb[p + 2], 0.05, 0.02, 0.028)
      if (i) index.push(n - 2, n, n - 1, n - 1, n, n + 1)
    }
  }
  const wet = new Map()
  function waterVertex(q) {
    if (wet.has(q)) return wet.get(q)
    const i = pos.length / 3
    wet.set(q, i)
    const dx = pos[3 * q],
      dz = pos[3 * q + 2],
      x = centerX + dx,
      z = centerZ + dz
    const bank = abs(x - river(z)) / width(z),
      ripple = noise(x * 0.54, z * 2.6, 2)
    const eddy = sin(0.21 * x + 0.62 * noise(x, z, 7))
    pos.push(dx, 0.115 * ripple, dz)
    uv.push((x - minX + x0) / 64, (z - minZ + z0) / 16 + 0.019 * eddy)
    color
      .copy(water)
      .lerp(dusk, 0.44 * noise(x, z, 32))
      .lerp(foam, 0.79 * smooth(0.68, 1, bank))
    color.multiplyScalar(0.93 + 0.81 * ripple)
    rgb.push(color.r, color.g, color.b)
    return i
  }
  for (const n of waterCells)
    quad(waterVertex(n - stride - 1), waterVertex(n - stride), waterVertex(n - 1), waterVertex(n))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return new T.Mesh(g, mat)
}

// A high desert rail crossing made from one instanced box batch per bridge.
// The crown clears the flight path and the piers extend below the riverbed.
function crossing(tile, z, assets) {
  const group = new T.Group()
  const center = river(z)
  group.position.set(center - tile.centerX, 0, z - tile.centerZ)
  const blocks = [],
    m = new T.Object3D()
  const brass = '#d9894d',
    iron = '#343247',
    clay = '#80483e',
    jade = '#499695'
  const light = new T.Color(1.4, 3.9, 3.2)
  function place(x, y, z, w, h, d, c, a = 0) {
    m.position.set(x, y, z)
    m.rotation.z = a
    m.scale.set(w, h, d)
    m.updateMatrix()
    blocks.push([m.matrix.clone(), new T.Color(c)])
  }
  place(0, 72, 0, 360, 4, 8, iron)
  place(0, 74, 0, 360, 0.65, 9, brass)
  for (const side of [-1, 1]) {
    place(0, 75, side * 3, 360, 1, 0.55, jade)
    for (let n = 0; n < 5; n++) {
      const x = side * (65 + n * 24)
      place(x, 32, 0, 5, 79, 7, clay)
      place(x, 65, 0, 8.5, 10, 8.5, iron)
      place(x, 69, 0, 11, 1, 10, brass)
    }
    for (let j = -16; j < 16; j++) {
      const angle = (j * Math.PI) / 32
      const next = angle + Math.PI / 32
      const x = 65 * sin(angle),
        y = 3 + 65 * cos(angle)
      const dx = 65 * sin(next) - x,
        dy = 3 + 65 * cos(next) - y
      place(x + dx * 0.5, y + dy * 0.5, side * 3, 6.85, 3, 1.6, brass, Math.atan2(dy, dx))
      if (j % 2 === 0) place(x, (y + 71) * 0.5, side * 3, 1.4, 71 - y, 1.6, iron)
    }
    const x = side * 65
    place(x, 81, 0, 11, 16, 10, clay)
    place(x, 89, 0, 15, 3, 13, brass)
    place(x, 93, 0, 10, 5, 10, jade)
    place(x, 94, 0, 10.5, 1.1, 10.5, light)
    place(x, 96, 0, 13, 2, 12, iron)
    place(x, 100, 0, 5, 7, 6, brass)
    place(x, 111, 0, 0.7, 19, 0.7, iron)
    place(x, 121, 0, 1.6, 2, 1.6, light)
  }
  for (let x = -160; x <= 160; x += 8) place(x, 72, 4.1, 1.4, 0.7, 0.3, light)
  const mesh = new T.InstancedMesh(assets.box, assets.bridge, blocks.length)
  blocks.forEach(([matrix, color], i) => {
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, color)
  })
  group.add(mesh)
  return group
}

function generate(tile, assets) {
  const node = new T.Group()
  node.name = tile.id
  node.add(landscape(tile, assets.land))
  const { minX, minZ, size, level, centerX, centerZ } = tile
  for (let i = Math.ceil((minZ + 157) / 481); i * 481 - 157 < minZ + size; i++) {
    const z = i * 481 - 157,
      x = river(z)
    if (x >= minX && x < minX + size) node.add(crossing(tile, z, assets))
  }
  if (level < 2 && (minX > 160 || minX + size < -160)) return node
  const rocks = [],
    m = new T.Object3D()
  function stone(x, y, z, w, h, d, c, a, tip) {
    m.position.set(x - centerX, y, z - centerZ)
    m.rotation.set(tip, a, -tip * 0.43)
    m.scale.set(w, h, d)
    m.updateMatrix()
    rocks.push([m.matrix.clone(), c])
  }
  // Scatter from a fixed grid independent of tile depth. Large formations
  // survive every nearby LOD change, gravel is admitted only under the camera.
  for (const cell of level >= 4 ? [32, 8] : [32]) {
    for (let ix = minX / cell; ix < (minX + size) / cell; ix++)
      for (let iz = minZ / cell; iz < (minZ + size) / cell; iz++) {
        if (level < 2 && abs(ix * cell) > 192) continue
        const r = (seed) => hash(ix, iz, seed + cell)
        if (r(1) < 0.45) continue
        const x = (ix + r(2)) * cell,
          z = (iz + r(3)) * cell,
          y = relief(x, z)
        if (y < -0.7 || abs(relief(x + 2, z + 2) - y) > 4) continue
        const s = (0.05 + r(5) * 0.18) * cell
        const angle = r(4) * Math.PI
        const c = adobe
          .clone()
          .lerp(ochre, r(6))
          .multiplyScalar(0.63 + r(7) * 0.5)
        if (cell === 8 && y > 0.3 && y < 5.6 && r(14) > 0.38) {
          const leaf = new T.Color('#567960').lerp(new T.Color('#bb9b42'), r(16))
          stone(x, y + 0.38, z, 1.47, 1.2, 1, leaf, angle, 0.23)
          stone(x + 0.87, y + 0.4, z - 0.57, 0.84, 1.53, 0.72, leaf, angle, 0.11)
          stone(x - 0.58, y + 0.27, z + 0.42, 0.96, 0.86, 0.84, leaf, angle, 0.06)
        } else if (cell === 32 && r(8) > 0.53 && y > 7) {
          const h = 12 + 32 * r(9),
            w = 5 + 7 * r(10)
          stone(x, y, z, w * 1.37, h * 0.66, w, c, angle, 0.12)
          stone(x, y + 0.22 * h, z, w, h * 0.74, w * 0.86, c, angle, 0.05)
          stone(x, y + 0.47 * h, z, 1.16 * w, 0.17 * h, w * 0.98, ochre, angle, 0.04)
          stone(x, y + h * 0.79, z, 0.89 * w, h * 0.27, w * 0.78, c, angle, 0.07)
          stone(x, y + h * 0.94, z, w, h * 0.125, w * 0.8, honey, angle, 0.05)
        } else {
          stone(x, y, z, s, s * (0.56 + r(9)), 0.74 * s, c, angle, 0.48 * r(10))
          stone(x + s, y, z - s * 0.3, s * 0.5, s * 0.48, s * 0.47, c, angle + 0.4, 0.22)
        }
      }
  }
  if (rocks.length) {
    const boulders = new T.InstancedMesh(assets.rock, assets.stone, rocks.length)
    rocks.forEach(([matrix, color], i) => {
      boulders.setMatrixAt(i, matrix)
      boulders.setColorAt(i, color)
    })
    node.add(boulders)
  }
  return node
}

function flightPanel(flight) {
  if (typeof document === 'undefined') return { draw() {}, dispose() {} }
  const ui = document.createElement('div')
  ui.id = 'frontier-flight'
  ui.innerHTML = `<button class="glass" title="Toggle automatic river flight">Follow river</button><button class="glass" title="Hold to fly forward. Drag to steer. WASD to travel, Q / E for altitude.">↑ Hold to fly</button><output></output>`
  const [follow, fly] = ui.querySelectorAll('button'),
    output = ui.querySelector('output')
  const keys = flight.keys
  follow.onclick = () => flight.follow(!flight.auto)
  fly.onpointerdown = (e) => {
    fly.setPointerCapture(e.pointerId)
    flight.follow(false)
    keys.add('Forward')
  }
  fly.onlostpointercapture = () => keys.delete('Forward')
  function onKey(e) {
    if (e.type === 'keyup') {
      keys.delete(e.code)
      return
    }
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.matches?.('input,select,textarea,[contenteditable]') ||
      document.querySelector('dialog[open]')
    )
      return
    if (/^Key[WASDQE]$/.test(e.code)) {
      flight.follow(false)
      keys.add(e.code)
    }
  }
  const blur = () => keys.clear()
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', onKey)
  window.addEventListener('blur', blur)
  document.querySelector('footer .title')?.append(ui)
  document.querySelector('#tags')?.before(output)
  return {
    draw(stats) {
      const label = stats.visible + ' tiles · L' + stats.depth
      if (label !== output.textContent) output.textContent = label
      follow.setAttribute('aria-pressed', String(flight.auto))
      fly.setAttribute('aria-pressed', String(!!keys.size))
    },
    dispose() {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', blur)
      output.remove()
      ui.remove()
    },
  }
}

const altitude = (z) => 43 + 10 * cos(z / 104)
const yaw = (z) => Math.atan2(river(z - 87) - river(z), 87)
export function frontier(world, sun) {
  const map = strataTexture()
  const assets = {
    map,
    land: new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.94, side: T.DoubleSide }),
    bridge: new T.MeshStandardMaterial({ roughness: 0.82 }),
    stone: new T.MeshStandardMaterial({ map, roughness: 0.87, color: new T.Color(1.25, 1.25, 1.25) }),
    rock: new T.DodecahedronGeometry(1, 0),
    box: new T.BoxGeometry(),
  }
  const { position, uv } = assets.rock.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) * 0.32 + position.getZ(i) * 0.23, position.getY(i) * 0.68)
  const root = world.add('terrain', new T.Group())
  const stream = new TileStream({
    load: (tile) => generate(tile, assets),
    unload(node) {
      node.removeFromParent()
      node.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        else if (o.isMesh) o.geometry.dispose()
      })
    },
    radius: 1050,
    tileBudget: 168,
    maxLevel: 5,
    refine: 1.34,
    cacheSize: 64,
    loadsPerFrame: 12,
    frameBudgetMs: Infinity,
  })
  // Prime just the coarse horizon so the first presented frame has coverage.
  stream.update({ x: 0, y: altitude(0), z: 0 })
  stream.loadsPerFrame = 6
  stream.frameBudgetMs = 4
  let origin = tileOrigin({ x: 0, z: 0 }),
    tourZ = 0,
    align = false
  const flight = {
    auto: true,
    keys: new Set(),
    follow(auto) {
      if (auto === flight.auto) return
      flight.auto = auto
      align = auto
    },
  }
  const panel = flightPanel(flight)
  const up = new T.Vector3(0, 1, 0)
  const forward = new T.Vector3(),
    right = new T.Vector3(),
    pos = new T.Vector3()
  world.stream = {
    tiles: stream,
    stats: stream.stats,
    reset() {
      origin = tileOrigin({ x: 0, z: 0 })
      tourZ = 0
      flight.keys.clear()
      flight.auto = true
      align = false
    },
    update(camera, controls, dt = 0) {
      const { target } = controls
      const keys = flight.keys
      forward.subVectors(target, camera.position)
      pos.copy(camera.position)
      pos.x += origin.x
      pos.z += origin.z
      if (flight.auto) {
        if (align && dt > 0) {
          tourZ = pos.z
          const ease = 1 - Math.exp(-2 * dt)
          const angle = yaw(tourZ)
          pos.x += (river(tourZ) - pos.x) * ease
          pos.y += (altitude(tourZ) - pos.y) * ease
          right.set(sin(angle), -0.103, -cos(angle)).normalize().multiplyScalar(forward.length())
          forward.lerp(right, ease)
          align =
            abs(pos.x - river(tourZ)) > 0.7 ||
            abs(pos.y - altitude(tourZ)) > 0.7 ||
            forward.distanceTo(right) > 0.5
        }
        const previous = tourZ
        tourZ -= dt * 23
        pos.x += river(tourZ) - river(previous)
        pos.z += tourZ - previous
        pos.y += altitude(tourZ) - altitude(previous)
        forward.applyAxisAngle(up, yaw(previous) - yaw(tourZ))
      } else {
        const speed = dt * 36
        const move = Number(keys.has('KeyW') || keys.has('Forward')) - Number(keys.has('KeyS'))
        const strafe = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
        right.crossVectors(forward, up).normalize()
        pos.addScaledVector(forward, (move * speed) / max(0.001, forward.length()))
        pos.addScaledVector(right, strafe * speed)
        pos.y += (Number(keys.has('KeyE')) - Number(keys.has('KeyQ'))) * speed
      }
      pos.y = min(480, max(pos.y, relief(pos.x, pos.z) + 9))
      origin = tileOrigin(pos)
      world.flock?.rebase(origin, pos, river)
      camera.position.set(pos.x - origin.x, pos.y, pos.z - origin.z)
      target.copy(camera.position).add(forward)
      camera.lookAt(target)
      const visible = stream.update(pos)
      for (let i = root.children.length - 1; i >= 0; i--) {
        const node = root.children[i]
        if (!visible.has(node.name)) root.remove(node)
      }
      for (const { tile, payload } of visible.values()) {
        if (payload.parent !== root) root.add(payload)
        payload.position.set(tile.centerX - origin.x, 0, tile.centerZ - origin.z)
      }
      panel.draw(stream.stats)
    },
    get origin() {
      return { ...origin }
    },
  }
  world.cleanup(() => {
    panel.dispose()
    stream.dispose()
    Object.values(assets).forEach((o) => o.dispose())
  })
  return {
    camera: [0, altitude(0), 0],
    target: [river(-87), altitude(0) - 9, -87],
    min: 24,
    max: 160,
    near: 0.4,
    far: 1550,
    free: true,
    fov: 59,
    portraitZoom: 14,
  }
}
