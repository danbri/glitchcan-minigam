import * as T from 'three'
import { sparDebris } from './spar-debris.js'
import { perlin } from './spar-noise.js'
import { random } from '../engine/nature.js'

const { cos, sin, min, max, exp, hypot, PI } = Math
const tau = PI * 2
const fade = T.MathUtils.smoothstep
const tint = (c, factor = 1) => new T.Color(c).multiplyScalar(factor)
const basic = (opts) => new T.MeshBasicMaterial({ fog: false, side: T.DoubleSide, ...opts })

// Bake only the very distant tree line. The bark, roots, fronds and fallen
// leaves in the clearing move in parallax as the viewer follows a fox.
function paint(w, h, fn) {
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
  if (!canvas) return null
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  fn(ctx)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), w, h)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.flipY = true
  map.needsUpdate = true
  return map
}

function farWoods() {
  const r = random(7346)
  const w = 2048,
    h = 512
  // One radian spans 326 px. The low winter sun sits immediately behind
  // the hazel boughs, roughly 10 degrees above the local horizon.
  const sx = w * 0.47,
    sy = 314
  const map = paint(w, h, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    for (const [p, col] of [
      [0, '#203241'],
      [0.34, '#535d61'],
      [0.65, '#acafa3'],
      [0.8, '#d8be94'],
      [1, '#39322f'],
    ])
      sky.addColorStop(p, col)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    function haze(x, y, span, c, edge) {
      const grad = ctx.createRadialGradient(x, y, 0, x, y, span)
      grad.addColorStop(0, c)
      grad.addColorStop(1, edge)
      ctx.fillStyle = grad
      ctx.fillRect(x - span, y - span, 2 * span, 2 * span)
    }
    function spot(x, y, size) {
      ctx.beginPath()
      ctx.arc(x, y, size, 0, tau)
      ctx.fill()
    }
    function branch(x, y, a, l, b, depth) {
      const u = x + l * sin(a),
        v = y - l * cos(a)
      ctx.lineWidth = b
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x * 0.46 + u * 0.54 + (r() - 0.5) * l * 0.13, y * 0.46 + v * 0.54, u, v)
      ctx.stroke()
      if (depth <= 0) return
      branch(u, v, a + (r() - 0.5) * 0.63, l * 0.74, b * 0.64, depth - 1)
      branch(
        u,
        v,
        a + (r() > 0.5 ? 1 : -1) * (0.31 + r() * 0.62),
        l * (0.31 + r() * 0.55),
        b * 0.34,
        depth - 1,
      )
    }
    const layers = [
      ['#6f7773', '#919989', '#9b9279'],
      ['#565754', '#646a59', '#93633f'],
      ['#29363e', '#353e3b', '#7c482d'],
    ]
    ctx.lineCap = 'round'
    for (let i = 0; i < 3; i++) {
      const [wood, shade, sun] = layers[i]
      ctx.globalAlpha = 0.7
      ctx.strokeStyle = wood
      for (let j = 0; j < 120 - i * 28; j++) {
        const x = w * r()
        const b = (1.2 + r() ** 2 * 5) * (1 + i)
        const y = 391 + i * 11 + sin(x * 0.017) * 7 + 11 * r()
        branch(x, y, (r() - 0.5) * 0.42, 68 + 82 * r(), b, 4)
        for (let k = 0; k < 26; k++) {
          ctx.fillStyle = r() < 0.82 ? shade : sun
          spot(x + 65 * (r() - 0.5), y - 175 - 98 * r(), 2 + r() * 14)
        }
      }
      ctx.fillStyle = shade
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w; x += 2)
        ctx.lineTo(x, 385 + 13 * i + 0.7 * (sin(x * 0.029) * 8 + cos(x * 0.07) * 5) + r() * 3)
      ctx.lineTo(w, h)
      ctx.fill()
      for (let j = 0; j < 2000; j++) {
        ctx.fillStyle = r() > 0.32 ? shade : sun
        const x = w * r()
        spot(x, 385 + 13 * i - 14 * r() + sin(x * 0.04) * 6, 2 + r() * 8)
      }
      ctx.globalAlpha = 0.74
      const fog = ctx.createLinearGradient(0, 200, 0, h)
      fog.addColorStop(0, '#7994ac00')
      fog.addColorStop(0.55, i === 2 ? '#3955708d' : '#9aadb4c7')
      fog.addColorStop(0.73, '#596469a9')
      fog.addColorStop(1, '#243339')
      ctx.fillStyle = fog
      ctx.fillRect(0, 0, w, h)
      haze(sx, sy, 246, '#ffdb96', '#df702700')
    }
    ctx.globalAlpha = 1
    for (let i = 0; i < 1250; i++) {
      const x = r() * w,
        y = 172 + r() * 226
      ctx.fillStyle = r() < 0.8 ? '#fac17635' : '#f5f3bd6f'
      spot(x, y, 0.45 + r() ** 3 * 2.85)
    }
    for (let i = 0; i < 310; i++) {
      const x = sx + (r() - 0.5) * 445,
        y = 202 + 174 * r()
      ctx.fillStyle = r() < 0.82 ? '#ffa83f45' : '#ffd886aa'
      spot(x, y, 0.4 + r() ** 3 * 4)
    }
    ctx.fillStyle = '#ffe8be12'
    for (let i = 0; i < 40; i++) {
      const x = sx + (r() - 0.5) * 118
      ctx.beginPath()
      ctx.moveTo(x, sy - 42)
      ctx.lineTo(x + 60, sy + 142)
      ctx.lineTo(x + 60 + r() ** 2 * 30, sy + 142)
      ctx.fill()
    }
    haze(sx, sy + 8, 116, '#ffd694f0', '#ff993300')
    haze(sx, sy, 48, '#ffe5b6', '#ffad4600')
    haze(sx, sy, 14, '#ffffe9', '#fffcd100')
    ctx.fillStyle = '#ffffe6'
    spot(sx, sy, 4.4)
    // A small defocus softens the distant silhouettes.
    const tmp = document.createElement('canvas')
    tmp.width = w >> 1
    tmp.height = h >> 1
    tmp.getContext('2d', { willReadFrequently: true }).drawImage(ctx.canvas, 0, 0, tmp.width, tmp.height)
    ctx.drawImage(tmp, 0, 0, w, h)
  })
  const geo = new T.CylinderGeometry(19, 19, 29.85, 80, 1, true)
  // Three cylinder U=0 is +Z, U=.5 is -Z. Looking north, increasing
  // azimuth runs west, so reverse U to put sunlight on the left.
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
  const mesh = new T.Mesh(geo, basic({ map, color: map ? 0xffffff : 0xc3a886 }))
  mesh.position.y = 7.85
  mesh.name = 'Woodland · distant canopy'
  return mesh
}

function humus() {
  const r = random(735),
    n = 512
  const map = paint(n, n, (ctx) => {
    const image = ctx.createImageData(n, n)
    const grid = Float32Array.from({ length: 256 * 256 }, () => r() - 0.5)
    function noise(x, z, p) {
      x = x * p
      z = z * p
      const row = (i, j) => grid[(i & (p - 1)) + 256 * (j & (p - 1))]
      const a = Math.floor(x),
        b = Math.floor(z)
      const u = x - a,
        v = z - b
      return (
        (1 - v) * ((1 - u) * row(a, b) + u * row(a + 1, b)) +
        v * ((1 - u) * row(a, b + 1) + u * row(a + 1, b + 1))
      )
    }
    for (let z = 0; z < n; z++)
      for (let x = 0; x < n; x++) {
        const u = x / n,
          v = z / n
        const patch = noise(u, v, 8)
        const b =
          0.9 +
          patch * 0.2 +
          noise(u, v, 32) * 0.32 +
          noise(u, v, 64) * 0.32 +
          noise(u, v, 128) * 0.27 +
          noise(u, v, 256) * 0.26 +
          r() * 0.17
        const moss = fade(patch, 0.01, 0.34)
        const idx = 4 * (z * n + x)
        image.data[idx] = (139 - moss * 51) * b
        image.data[idx + 1] = (94 + moss * 8) * b
        image.data[idx + 2] = (57 - moss * 7) * b
        image.data[idx + 3] = 255
      }
    ctx.putImageData(image, 0, 0)
    const petals = [
      '#71391c',
      '#3e281e',
      '#5f3e26',
      '#bf7d37',
      '#552414',
      '#c36026',
      '#bd883b',
      '#787435',
      '#9d5425',
    ]
    ctx.lineCap = 'round'
    for (let j = 0; j < 6000; j++) {
      const x = n * r(),
        y = n * r(),
        a = r() * tau
      const d = 1 + r() ** 2 * 10,
        w = d * (0.12 + 0.32 * r())
      const c = petals[Math.floor(r() * petals.length)]
      ctx.globalAlpha = 0.5 + r() * 0.42
      for (const u of [x, x > n / 2 ? x - n : x + n])
        for (const v of [y, y > n / 2 ? y - n : y + n]) {
          if (u < -15 || u > n + 15 || v < -15 || v > n + 15) continue
          ctx.save()
          ctx.translate(u, v)
          ctx.rotate(a)
          ctx.fillStyle = '#2a170f8c'
          ctx.fillRect(-w * 0.7, -d * 0.4, w, d)
          ctx.fillStyle = c
          ctx.beginPath()
          ctx.moveTo(-w * 0.48, d * 0.05)
          ctx.lineTo(-w * 0.2, -d * 0.34)
          ctx.lineTo(0, -d * 0.6)
          ctx.lineTo(w * 0.58, d * 0.05)
          ctx.lineTo(w * 0.45, d * 0.24)
          ctx.lineTo(0, d * 0.5)
          ctx.fill()
          ctx.fillStyle = '#fad38574'
          ctx.fillRect(0, -d * 0.35, 0.58, d * 0.92)
          ctx.restore()
        }
    }
  })
  if (map) map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

// Directional bands of light between trunks. Keep the central path brighter
// and fade into blue shadow around the roots.
function light(x, z) {
  const a = x - 0.23 * z
  const band =
    sin(7.4 * a + sin(z * 1.4)) +
    0.44 * sin(a * 19.4 + 2.7 * z) +
    0.47 * cos(x * 24 - z * 13) +
    0.2 * sin(a * 73)
  const open = fade(band, -0.51, 0.86)
  return (0.37 + 0.77 * open + 0.21 * cos(z * 2.8)) * (1 - 0.7 * fade(hypot(x, z), 1.15, 4.2)) + 0.07
}
// The terrain round a placed glade (sparClearing lift: metres above the glade's centre), blended in from 4 m out
// so that the floor's edge meets the real slope while the ring where the foxes fight stays flat (their solver's
// floor is y = 0). Set while one glade is built; one glade exists at a time.
let lift = null
let liftAt0 = 0
const slope = (x, z) => (lift ? fade(hypot(x, z), 4, 12.5) * (lift(x, z) - liftAt0) : 0)
/** The real ground under (x, z) round a placed glade, metres above its centre (0 without a slope). */
export const gladeTerrain = (x, z) => (lift ? lift(x, z) - liftAt0 : 0)
const groundY = (x, z) =>
  slope(x, z) -
  0.001 +
  fade(hypot(x, z), 2.53, 6) *
    (0.21 + 0.22 * cos(x * 1.1 + z * 0.4) + 0.094 * cos(z * 3.2 + x * 1.4) + 0.28 * (1 + sin(z * 0.9)))
function floor() {
  const g = new T.PlaneGeometry(26, 26, 164, 164).rotateX(-PI / 2)
  const { position, uv } = g.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    position.setY(i, groundY(x, z))
    uv.setXY(i, x / 1.58, z / 1.58)
    const c = light(x, z) * (1 - 0.63 * fade(hypot(x, z), 1.68, 3.32))
    colors.push(0.14 + 1.1 * c, 0.21 + 0.81 * c, 0.4 + 0.42 * c)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const ground = new T.Mesh(g, basic({ map: humus(), vertexColors: true }))
  ground.name = 'Glade · oak litter and moss'
  return ground
}

function facets() {
  const xyz = [],
    rgb = [],
    faces = []
  return {
    point(x, y, z, c) {
      const i = xyz.length / 3
      xyz.push(x, y, z)
      rgb.push(c.r, c.g, c.b)
      return i
    },
    tri(a, b, c) {
      faces.push(a, b, c)
    },
    end() {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
      g.setIndex(faces)
      return g
    },
  }
}

function grove(root, r) {
  const m = facets(),
    boughs = []
  const up = new T.Vector3(0, 1, 0)
  const v = (x, y, z) => new T.Vector3(x, y, z)
  const warm = tint(0xefab66),
    cold = tint(0x6c8793)
  function limb(a, b, bottom, top, stacks, fac, c, air, haze, warmth) {
    const axis = b.clone().sub(a)
    const side = axis
      .clone()
      .cross(Math.abs(axis.y) > Math.abs(axis.x) ? v(1, 0, 0) : up)
      .normalize()
    const fwd = side.clone().cross(axis).normalize()
    const phase = r() * tau
    const bark = Array.from({ length: fac }, () => 0.65 + r() * 0.67)
    let prior
    const n = v(0, 0, 0)
    for (let j = 0; j <= stacks; j++) {
      const u = j / stacks
      const o = a.clone().lerp(b, u)
      const rad = top * u + bottom * (1 - u)
      if (stacks > 2) {
        o.x += sin(u * 7 + phase) * 0.085 * u
        o.z += cos(u * 5 + phase) * 0.13 * u
      }
      const ring = []
      for (let i = 0; i < fac; i++) {
        const ang = (tau * i) / fac + phase + 0.13 * sin(5 * u)
        n.copy(side).multiplyScalar(cos(ang)).addScaledVector(fwd, sin(ang))
        const radius = rad * (0.83 + 0.19 * bark[i] + (r() - 0.5) * 0.045)
        const glow = max(0, -n.z - 0.22 * n.x + 0.3 * n.y)
        const rim = max(0, 1 - Math.abs(n.z + 0.27 * n.x))
        const color = tint(c, (0.55 + glow * 0.85 + 0.26 * rim + 0.19 * u) * bark[i])
        color.lerp(warm, (0.18 * glow ** 2 + 0.05 * rim ** 6) * warmth)
        color.lerp(air, haze)
        ring.push(m.point(o.x + n.x * radius, o.y + n.y * radius, o.z + n.z * radius, color))
      }
      if (prior)
        for (let k = 0; k < fac; k++) {
          const next = (k + 1) % fac
          m.tri(prior[k], prior[next], ring[k])
          m.tri(ring[k], prior[next], ring[next])
        }
      prior = ring
    }
  }
  for (let i = 0; i < 67; i++) {
    const angle = i * 2.39996323 + 0.41
    const d = 4.9 + 9.9 * r()
    const x = sin(angle) * d,
      z = -cos(angle) * d
    const warmSide = exp(-(sin(angle * 0.5 + 0.09) ** 2) * 10)
    if (warmSide > 0.957 && d < 10) continue
    const h = groundY(x, z) - 0.12
    const width = (r() ** 2 * 0.33 + 0.074) * (d < 6 ? 1.28 : 1)
    const a = v(x, h, z),
      b = v(x + r() * 1.2 - 0.6, 8 + 2 * r(), z + r() - 0.5)
    const air = cold.clone().lerp(warm, warmSide)
    const haze = (0.015 + 0.51 * fade(d, 5.5, 17)) * (0.57 + 0.78 * warmSide)
    const color = r() < 0.73 ? 0x41312a : 0x493c34
    limb(a, b, width, width * 0.55, 9, 15, color, air, haze, 0.61 + 0.39 * warmSide)
    for (let k = 0; k < 4; k++) {
      const p = angle + k * 1.58 + r() * 0.32
      const q = width * (1.9 + 2 * r())
      const foot = v(x + cos(p) * q, 0, z + sin(p) * q)
      foot.y = groundY(foot.x, foot.z) - 0.04
      limb(v(x, h + 0.18 + 1.3 * width, z), foot, 0.56 * width, 0.022, 2, 6, color, air, haze, 0.22)
    }
    for (let k = 0; k < 3; k++) {
      const y = 0.15 + r() * 0.46
      const t = a.clone().lerp(b, y)
      const p = angle + PI * k * 0.74
      const e = t.clone().add(v(1.46 * cos(p), 0.48 + r(), 1.55 * sin(p)))
      limb(t, e, width * 0.43, width * 0.18, 2, 6, color, air, haze, 0.65)
      for (const side of [1, -1]) {
        const u = p + side * (0.44 + r() * 0.25)
        const tip = e.clone().add(v(0.72 * cos(u), r() * 0.7 - 0.21, 0.9 * sin(u)))
        limb(e, tip, width * 0.19, 0.011, 1, 4, color, air, haze, 0.79)
        boughs.push({ tip, air, haze })
      }
    }
  }
  const trunks = new T.Mesh(m.end(), basic({ vertexColors: true }))
  trunks.name = 'Glade · oak and hazel'
  root.add(trunks)
  const leaves = facets()
  for (const { tip, air, haze } of boughs) {
    const tintLeaf = r() < 0.3 ? 0x394333 : r() < 0.5 ? 0x7b4121 : 0x8d551e
    for (let j = 0; j < 27; j++) {
      const dx = r() - 0.5,
        dz = r() - 0.5
      const c = tint(tintLeaf, 0.46 + 1.15 * r()).lerp(air, haze)
      const w = 0.027 + r() * 0.157
      const x = tip.x + dx * 1.4,
        y = tip.y + r() * 0.38 - 0.23 - (dx * dx + dz * dz) * 0.74,
        z = tip.z + dz * 1.42
      const a = leaves.point(x, y, z, c)
      const angle = r() * tau
      const X = w * cos(angle),
        Z = w * sin(angle)
      const b = leaves.point(x + X * 0.62 + Z * 0.46, y - 0.036, z + Z * 0.62 - X * 0.46, c)
      const e = leaves.point(x + X * 0.45 - Z * 0.38, y - 0.016, z + Z * 0.45 + X * 0.38, c)
      const d = leaves.point(x + X, y - 0.096 * r(), z + Z, c.multiplyScalar(1.38))
      leaves.tri(a, b, e)
      leaves.tri(b, e, d)
    }
  }
  const crowns = new T.Mesh(leaves.end(), basic({ vertexColors: true }))
  crowns.name = 'Glade · russet canopy'
  root.add(crowns)
}

function grass() {
  const m = facets()
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4,
      dx = sin(a),
      dz = cos(a),
      d = 0.06 * j
    const x = dx * d,
      z = dz * d,
      h = 0.55 + 0.42 * cos(j * 1.3)
    const c = tint(0x534d45),
      w = 0.046
    const base = m.point(x, -0.13, z, c),
      u = m.point(x + 0.11 * dx + w * dz, h * 0.55, z + 0.11 * dz - w * dx, tint(0xd6bc75))
    const v = m.point(x + 0.11 * dx - w * dz, h * 0.56, z + 0.11 * dz + w * dx, tint(0xb0b08f))
    const tip = m.point(x + 0.43 * dx + 0.26, h, z + 0.43 * dz, tint(0xfff3bf))
    m.tri(base, u, v)
    m.tri(u, v, tip)
  }
  return m.end()
}

function fern() {
  const m = facets()
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      w = cos(a),
      d = sin(a),
      l = 0.67 + 0.076 * i
    function frond(u, off, c) {
      const dist = u * l
      return m.point(
        w * dist - d * off,
        l * (2.1 * u - 1.69 * u * u) - 0.29 * Math.abs(off),
        d * dist + w * off,
        c,
      )
    }
    for (let j = 0; j < 10; j++) {
      const q = 0.1 * j,
        t = 0.12 * sin(PI * q) ** 0.7
      const c = tint(0xbcbd66, 0.31 + q * 0.74)
      const a = frond(q, -0.014, c),
        b = frond(q, 0.014, c)
      const h = frond(q + 0.12, 0, c)
      m.tri(a, b, h)
      if (j)
        for (const sign of [1, -1]) {
          const edge = frond(q + 0.091, t * sign, tint(0xf3d98a, 0.78 + q * 0.49))
          m.tri(sign === 1 ? a : b, h, edge)
        }
    }
  }
  return m.end()
}

function leaf() {
  const m = facets(),
    a = m.point(0, 0, -0.5, tint(0x896e5c)),
    b = m.point(-0.31, 0.085, 0.03, tint(0xfbe3b4))
  const c = m.point(0, 0.025, 0.49, tint(0xffffff)),
    d = m.point(0.32, 0.11, 0.03, tint(0xc9c9c9))
  const e = m.point(0, -0.012, 0, tint(0xa68c79))
  m.tri(a, b, e)
  m.tri(b, c, e)
  m.tri(e, c, d)
  m.tri(a, e, d)
  return m.end()
}

function undergrowth(root, r, world) {
  const matrix = new T.Matrix4(),
    size = new T.Vector3(),
    color = new T.Color()
  function batch(name, geometry, n, paint) {
    const mesh = new T.InstancedMesh(geometry, basic({ vertexColors: !!geometry.attributes.color }), n)
    mesh.name = 'Glade · ' + name
    const put = (i, x, z, s, h, hex, l = 1, y = groundY(x, z), a = r() * tau) => {
      matrix
        .makeRotationY(a)
        .scale(size.set(s, h, s))
        .setPosition(x, y, z)
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color.setHex(hex).multiplyScalar(l))
    }
    for (let i = 0; i < n; i++) paint(i, put)
    root.add(mesh)
    return mesh
  }
  const leaves = [0xf2ac32, 0xb84f18, 0x804620, 0x843927, 0xb1833a, 0xe77d21]
  batch('beech litter', leaf(), 1300, (i, put) => {
    const a = r() * tau,
      d = 0.24 + r() ** 0.7 * 4.5
    const x = cos(a) * d,
      z = sin(a) * d
    const u = 0.031 + 0.057 * r()
    put(
      i,
      x,
      z,
      u,
      u,
      leaves[i % leaves.length],
      light(x, z) * (0.43 + 0.7 * r()),
      groundY(x, z) + 0.004,
    )
  })
  batch('bent grass', grass(), 4900, (i, put) => {
    const a = r() * tau,
      d = i < 1200 ? 0.49 + r() * 2.5 : 1.62 + 4 * r() ** 1.34
    const x = cos(a) * d,
      z = sin(a) * d
    const u =
      (0.043 + 0.23 * r() ** 2) *
      (0.12 + fade(d, 2.05, 2.85)) *
      (0.6 + 0.6 * fade(sin(x * 3 + z * 6), -0.5, 0.65))
    put(i, x, z, u, u, r() < 0.5 ? 0xb6ad65 : 0x919048, light(x, z) * (0.69 + r() * 0.85))
  })
  const stone = new T.DodecahedronGeometry(1)
  const lights = []
  for (let i = 0; i < stone.attributes.normal.count; i++) {
    const n = stone.attributes.normal
    const l = 0.48 + 0.54 * n.getY(i) - 0.18 * n.getZ(i)
    lights.push(l, l, 0.15 + l * 0.81)
  }
  stone.setAttribute('color', new T.Float32BufferAttribute(lights, 3))
  batch('shale', stone, 256, (i, put) => {
    const a = r() * tau,
      d = r() * 5 + 2.39
    const x = cos(a) * d,
      z = sin(a) * d
    const u = 0.028 + (0.065 + 0.24 * fade(d, 2.7, 4.1)) * r() ** 3
    put(i, x, z, u, 0.67 * u, 0xa88c72, light(x, z) * 0.86)
  })
  batch('bracken', fern(), 173, (i, put) => {
    const a = r() * tau,
      d = 2.32 + 4 * r()
    const x = cos(a) * d,
      z = sin(a) * d
    const u = 0.12 + r() * (0.16 + 0.45 * fade(d, 2.35, 3.1))
    put(i, x, z, u, u * (0.69 + 0.43 * r()), r() < 0.48 ? 0xda8535 : 0x99994a, light(x, z) * 1.14)
  })
  // Soft, tree-coloured shadows sit directly under the larger clusters.
  // Fade all edges to zero to hide intersections on the rolling bank.
  const shadeFacets = facets()
  const shadeRGB = tint(0x151720)
  const alphas = []
  for (const mesh of root.children) {
    if (!mesh.isInstancedMesh) continue
    const stones = mesh.name.endsWith('shale')
    const fronds = mesh.name.endsWith('bracken')
    if (!stones && !fronds && !mesh.name.endsWith('litter')) continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const e = matrix.elements
      const x = e[12],
        z = e[14]
      const u = hypot(e[0], e[2]) * (stones ? 1.83 : fronds ? 1.04 : 0.68)
      const center = shadeFacets.point(x, groundY(x, z) + 0.003, z, shadeRGB)
      alphas.push(stones ? 0.83 : fronds ? 0.69 : 0.51)
      const n = stones || fronds ? 10 : 5
      for (let k = 0; k < n; k++) {
        const a = (tau * k) / n
        const X = x + u * cos(a),
          Z = z + u * sin(a)
        shadeFacets.point(X, groundY(X, Z) + 0.003, Z, shadeRGB)
        alphas.push(0)
        shadeFacets.tri(center, center + 1 + k, center + 1 + ((k + 1) % n))
      }
    }
  }
  const shadeGeo = shadeFacets.end()
  const rgba = new Float32Array(alphas.length * 4)
  for (let i = 0; i < alphas.length; i++) {
    shadeRGB.toArray(rgba, 4 * i)
    rgba[4 * i + 3] = alphas[i]
  }
  shadeGeo.setAttribute('color', new T.BufferAttribute(rgba, 4))
  const shade = new T.Mesh(shadeGeo, basic({ vertexColors: true, transparent: true, depthWrite: false }))
  shade.name = 'Glade · ambient occlusion'
  shade.renderOrder = -2
  root.add(shade)
  const floating = batch('falling leaves', leaf(), 26, (i, put) =>
    put(i, 0, 0, 1, 1, leaves[i % leaves.length]),
  )
  floating.frustumCulled = false
  const euler = new T.Euler()
  // Reuse one small instance buffer for litter displaced by takeoff and
  // landing. Never spawn from a hidden animal, or from a paused pose.
  const scuff = batch('disturbed leaves', leaf(), 40, (i, put) =>
    put(i, 0, 0, 0, 0, leaves[i % leaves.length]),
  )
  scuff.frustumCulled = false
  const debris = Array.from({ length: scuff.count }, () => ({ start: -10 }))
  const previous = [0, 0]
  const scraped = [-1, -1]
  const arena = world.sparring
  const debrisFX = sparDebris(root, arena, groundY, light)
  let cursor, last
  arena.resetDebris = () => {
    previous.fill(0)
    scraped.fill(-1)
    cursor = last = 0
    for (const f of debris) f.start = -10
    scuff.visible = false
    debrisFX.reset()
  }
  arena.resetDebris()
  function scatter(t, actor, pressure, slip = false) {
    const { position: p, yaw } = actor
    const load = min(1.4, slip ? pressure : (pressure * actor.mass) / 6)
    for (let i = 0; i < 4 + load * 7; i++) {
      const f = debris[cursor++ % debris.length]
      const a =
        (slip ? Math.atan2(actor.velocity.x, actor.velocity.z) : yaw + Math.PI) + (r() - 0.5) * 2.7
      const scatter = 0.4 + load * r() * 1.05
      f.start = t
      const root = slip ? (r() - 0.5) * 0.52 : -0.21
      f.x = p.x + root * sin(yaw) + (r() - 0.5) * 0.23
      f.z = p.z + root * cos(yaw) + (r() - 0.5) * 0.23
      f.vx = sin(a) * scatter
      f.vz = cos(a) * scatter
      f.vy = 0.45 + r() * min(1.7, load * 1.5)
      f.roll = r() * tau
      f.size = 0.025 + r() * 0.038
    }
  }
  function stir(t) {
    if (t < last) arena.resetDebris()
    if (t === last) return
    last = t
    debrisFX.update()
    arena.actors.forEach(({ actor: a, parent }, i) => {
      const kick = a.velocity.y > 0 ? a.velocity.y * 0.42 : a.landing
      if (root.visible && parent.visible && kick > 0.28 && previous[i] < 0.14) scatter(t, a, kick)
      previous[i] = kick
      const slip = a.skid * hypot(a.velocity.x, a.velocity.z)
      if (
        root.visible &&
        parent.visible &&
        slip > 0.37 &&
        t - scraped[i] > 0.105 &&
        a.position.y < 0.02
      ) {
        scatter(t, a, min(1.05, slip * 0.74), true)
        scraped[i] = t
      }
    })
    let any = false
    for (let i = 0; i < debris.length; i++) {
      const f = debris[i],
        dt = t - f.start
      if (dt >= 0.75) {
        matrix.makeScale(0, 0, 0)
        scuff.setMatrixAt(i, matrix)
        continue
      }
      any = true
      const shift = (1 - exp(-3.5 * dt)) / 3.5
      const x = f.x + f.vx * shift,
        z = f.z + f.vz * shift
      const y = max(0, dt * (f.vy - 4.905 * dt))
      const spin = f.roll + shift * 23
      matrix
        .makeRotationFromEuler(euler.set(sin(spin) * min(1, y * 19), spin, cos(spin) * min(1, y * 13)))
        .scale(size.setScalar(f.size * (1 - fade(dt, 0.42, 0.75))))
        .setPosition(x, groundY(x, z) + 0.009 + y, z)
      scuff.setMatrixAt(i, matrix)
    }
    scuff.visible = any
    if (any) scuff.instanceMatrix.needsUpdate = true
  }
  function drift(t) {
    stir(arena.actors[0].actor.time)
    const gust = perlin(t * 0.63, 116) * 0.32
    for (let i = 0; i < floating.count; i++) {
      const s = 0.052 + 0.016 * cos(1.5 * i)
      const y = 3.5 - ((t * (0.31 + 0.084 * sin(i)) + i * 1.17) % 3.5)
      const a = t * 2 + i * 2.4
      matrix
        .makeRotationFromEuler(euler.set(a * 0.93, cos(a * 0.83), a * 0.42))
        .scale(size.setScalar(s * min(1, y * 5)))
        .setPosition(
          2.6 * cos(i * 2.4) + sin(a) * 0.23 + 0.22 * sin(t + i) + gust * y,
          y,
          -1.67 + 1.4 * sin(3 * i) + 0.17 * cos(a * 0.74),
        )
      floating.setMatrixAt(i, matrix)
    }
    floating.instanceMatrix.needsUpdate = true
  }
  drift(0)
  world.animate(drift)
}
// backdrop: the painted far woods (a 19 m cylinder round the glade). A glade placed on Earth
// (worlds/placed.js) leaves it out: the real terrain, trees and sky are round it there.
export function sparClearing(world, { backdrop = true, lift: terrain = null } = {}) {
  lift = terrain
  liftAt0 = terrain ? terrain(0, 0) : 0
  const root = new T.Group()
  root.name = 'Autumn glade'
  if (backdrop) root.add(farWoods())
  root.add(floor())
  grove(root, random(6644))
  undergrowth(root, random(521), world)
  world.add('glade', root)
}
