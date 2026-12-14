// Lightning runs between the same moving guides that steer the flock.
// A single strip batch includes both casters, the hot filaments, their
// coloured falloff and the sparks. Use the shared aureole as a line profile.
import * as T from 'three'
import { squads, liteSquads } from './rook-flight.js'

const { min, max, sin, floor, imul } = Math
const unit = (x) => min(1, max(0, x))
const v = () => new T.Vector3()
const up = new T.Vector3(0, 1, 0),
  side = new T.Vector3(1, 0, 0)
const white = new T.Color(0xffffff)
const row = 5
const shades = [new T.Color(0x79fcd8), new T.Color(0x689bff), new T.Color(0x2dd6fc)]
const fallback = new T.Vector3(-2.18, 16.34, 33.31)

// Stateless noise keeps a discharge identical after a skipped frame or
// a second visit from the other eye. Discrete seeds define each new fork.
function noise(k) {
  k = imul(k ^ (k >>> 16), 0x7feb352d)
  k = imul(k ^ (k >>> 15), 0x846ca68b)
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296
}

function batch(lite) {
  const steps = lite ? 8 : 16,
    arcs = lite ? 3 : 4,
    forks = lite ? 1 : 2,
    tails = lite ? 3 : 6,
    samples = lite ? 14 : 22
  // One main stroke, up to two four-segment forks, and one spark per
  // stroke per arc. Matching buffer sizes keep the WebGPU allocations stable.
  const points =
    2 * tails * (samples + 1) * row + 2 * arcs * ((steps + 1 + forks * 5) * row + 4 * (forks + 1))
  const faces =
    2 * tails * samples * (row - 1) + 2 * arcs * ((steps + 4 * forks) * (row - 1) + forks + 1)
  const geo = new T.BufferGeometry()
  const field = (name, n) => {
    const attr = new T.BufferAttribute(new Float32Array(points * n), n).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, attr)
    return attr
  }
  const pos = field('position', 3),
    uv = field('uv', 2),
    colour = field('color', 4)
  const ix = new T.BufferAttribute(new Uint16Array(6 * faces), 1).setUsage(T.DynamicDrawUsage)
  geo.setIndex(ix)
  geo.setDrawRange(0, 0)
  let size = 0,
    count = 0
  function vertex(p, dx, dy, dz, u, w, rgb, alpha) {
    pos.setXYZ(size, p.x + dx, p.y + dy, p.z + dz)
    colour.setXYZW(size, rgb.r, rgb.g, rgb.b, alpha)
    uv.setXY(size, u, w)
    size++
  }
  function quad(a, b, c, d) {
    const index = ix.array
    index[count++] = a
    index[count++] = b
    index[count++] = c
    index[count++] = c
    index[count++] = b
    index[count++] = d
  }
  function strip(p, normal, tint, core, brightness, join) {
    if (join) for (let j = size; j < size + row - 1; j++) quad(j - row, j + 1 - row, j, j + 1)
    const { x, y, z } = normal
    vertex(p, -x, -y, -z, 0, 0.5, tint, 0)
    vertex(p, -0.135 * x, -0.135 * y, -0.135 * z, 0.42, 0.5, tint, brightness * 0.81)
    vertex(p, 0, 0, 0, 0.5, 0.5, core, brightness)
    vertex(p, 0.135 * x, 0.135 * y, 0.135 * z, 0.58, 0.5, tint, brightness * 0.81)
    vertex(p, x, y, z, 1, 0.5, tint, 0)
  }
  function spark(p, x, y, rgb, brightness) {
    quad(size, size + 1, size + 2, size + 3)
    for (let j = 0; j < 4; j++) {
      const a = j & 1 ? 1 : -1,
        b = j & 2 ? 1 : -1
      vertex(p, a * x.x + b * y.x, a * x.y + b * y.y, a * x.z + b * y.z, j & 1, j >> 1, rgb, brightness)
    }
  }
  function finish() {
    geo.setDrawRange(0, count)
    if (count) pos.needsUpdate = uv.needsUpdate = colour.needsUpdate = ix.needsUpdate = true
    count = size = 0
  }
  return { steps, arcs, forks, tails, samples, geo, strip, spark, finish }
}

export function createArcs(map) {
  const full = batch(false),
    low = batch(true)
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    map,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  material.userData.nightLit = true
  const root = new T.Mesh(full.geo, material)
  root.name = 'Rook · corona'
  root.frustumCulled = false
  root.visible = false
  const tail = Array.from({ length: 23 }, v)
  const line = Array.from({ length: 17 }, v),
    branch = Array.from({ length: 5 }, v)
  const start = v(),
    end = v(),
    x = v(),
    y = v(),
    ray = v(),
    sight = v(),
    prev = v(),
    n = v(),
    tmp = v()
  const core = new T.Color(),
    tint = new T.Color()
  let draw,
    eye,
    scale,
    xr,
    disposed = false
  let lastTime = -1,
    lastEpoch,
    lastMask
  const lastHead = v()
  function jagged(path, steps, seed, roughness) {
    // Repeatedly split the strand. Large kinks persist while the finer
    // structure flickers, so each arc reads as a single travelling fracture.
    ray.subVectors(path[steps], path[0]).normalize()
    x.crossVectors(ray, Math.abs(ray.y) > 0.94 ? side : up).normalize()
    y.crossVectors(ray, x)
    for (let d = steps / 2; d >= 1; d >>= 1) {
      for (let k = d; k < steps; k += d * 2) {
        const key = seed + 23 * k
        path[k]
          .lerpVectors(path[k - d], path[k + d], 0.36 + 0.28 * noise(key))
          .addScaledVector(x, roughness * (noise(key + 1) - 0.5))
          .addScaledVector(y, roughness * (noise(key + 2) - 0.5))
      }
      roughness *= 0.55
    }
  }

  function stroke(points, steps, light, width, age, fork = false) {
    for (let k = 0; k <= steps; k++) {
      const p = points[k],
        f = k / steps
      ray.subVectors(points[min(k + 1, steps)], points[max(0, k - 1)])
      sight.subVectors(eye, p)
      const distance = sight.length() / scale
      n.crossVectors(sight, ray).normalize()
      if (k && n.dot(prev) < 0) n.negate()
      prev.copy(n)
      const taper = fork ? 1 - f : 0.68 + 0.32 * sin(Math.PI * f)
      const radius = scale * min(0.145, 0.018 + 0.009 * distance) * width
      // A common stereo eye avoids different knots and popping at close range.
      const comfort = xr ? unit((distance - 0.23) / 0.59) : unit(distance / 0.4)
      const bright = 0.84 + 0.16 * sin(6.28 * (f - age))
      draw.strip(
        p,
        n.multiplyScalar(radius * taper),
        tint,
        core,
        light * bright * comfort * taper,
        k > 0,
      )
    }
    const p = points[floor(steps * age)]
    sight.subVectors(eye, p)
    const d = sight.length() / scale
    if (xr && d < 0.46) return
    const radius = scale * width * min(0.25, 0.035 + 0.017 * d)
    x.crossVectors(sight, Math.abs(sight.y) > 0.94 * d * scale ? side : up).setLength(radius)
    y.crossVectors(sight, x).setLength(radius * 0.66)
    draw.spark(p, x, y, tint, light * 0.84)
  }

  function wakes(flight, c, sideIndex, power) {
    const flying = c.travel >= 0
    const level = (xr ? 0.53 : 1) * power * (flying ? 0.88 - 0.5 * c.travel : c.gather)
    if (level < 0.04 || !flight.trace) return
    const steps = draw.samples
    for (let j = 0; j < draw.tails; j++) {
      const guide = sideIndex * squads + j
      const age = flying ? min(0.35, flight.spells[sideIndex].t + 0.36 * c.gather) : 0.42
      for (let h = 0; h <= steps; h++) flight.trace(guide, (age * h) / steps, tail[h])
      const colour = sideIndex ? c.tint : shades[j % 3]
      core.copy(colour).lerp(white, 0.36)
      const pulse = 0.68 + 0.32 * sin(c.chargePhase + j * 2.094)
      for (let h = 0; h <= steps; h++) {
        const p = tail[h],
          t = h / steps
        ray.subVectors(tail[min(steps, h + 1)], tail[max(0, h - 1)])
        sight.subVectors(eye, p)
        n.crossVectors(sight, ray).normalize()
        if (h && n.dot(prev) < 0) n.negate()
        prev.copy(n)
        const distance = sight.length() / scale
        const near = xr ? unit((distance - 0.49) / 0.53) : unit(distance / 0.45)
        const width =
          scale * min(0.14, 0.024 + 0.0082 * distance) * (0.44 + 0.56 * power) * (1 - 0.76 * t)
        const opacity = near * level * (1 - t * t) * (0.3 + 0.4 * pulse) * (1 - 0.5 * t)
        draw.strip(p, n.multiplyScalar(width), colour, core, opacity, h > 0)
      }
    }
  }

  function update(flight, lite, immersive, camera, head, layers) {
    if (disposed || !flight.spells || flight.ended) {
      root.visible = false
      return
    }
    const mask = Number(layers?.[0]?.visible !== false) + 2 * Number(layers?.[1]?.visible !== false)
    // Both eyes share the same head-facing triangle stream. Reuse the first
    // eye's upload when the pose and simulation did not advance.
    if (
      immersive &&
      head &&
      lastTime === flight.time &&
      lastEpoch === flight.epoch &&
      lastMask === mask &&
      head.equals(lastHead) &&
      draw === (lite ? low : full)
    )
      return
    lastTime = immersive && head ? flight.time : -1
    lastEpoch = flight.epoch
    lastMask = mask
    if (head) lastHead.copy(head)
    draw = lite ? low : full
    xr = immersive
    eye = (immersive && head) || camera?.position || fallback
    scale = flight.scale
    root.geometry = draw.geo
    const total = lite ? liteSquads : squads
    for (let i = 0; i < 2; i++) {
      if (!(mask & (1 << i))) continue
      const c = flight.clouds[i]
      const flying = c.travel >= 0,
        power = flying ? c.power : c.energy
      if (!(power > 0.035)) continue
      wakes(flight, c, i, power)
      tint.copy(c.tint)
      core.copy(tint).lerp(white, 0.83)
      const throb = 0.82 + 0.18 * sin(c.chargePhase)
      const clock = flight.time * (flying ? 7.4 : 3.2) + c.chargePhase * 0.11
      for (let j = 0; j < draw.arcs; j++) {
        const step = clock * (1 + j * 0.06) + i * 0.56 + j * 0.733
        const age = step - floor(step)
        const seed = 269 * floor(step) + 7919 * i + 521 * j + 101
        const strength = unit((power - 0.2 * j) * 3)
        if (!strength) continue
        const envelope = unit(age * 14) * unit((1 - age) * (j ? 2.15 : 5))
        const flash = flying ? 0.58 + 0.42 * c.cast : throb
        const light = strength * envelope * flash * (0.42 + 0.58 * power) * (xr ? 0.7 : 1)
        if (light < 0.055) continue
        const loop = j % 3
        const first = loop + 3 * floor(noise(seed) * Math.ceil((total - loop) / 3))
        const k = 8 * (i * squads + first)
        end.fromArray(flight.guides, k)
        // Wind-up strikes jump from the tip to a whorl, and from there to
        // another whorl. As the flock breaks free they stream behind it.
        if (!j && (!flying || c.travel < 0.16)) {
          start.copy(c.socket)
        } else if (flying) {
          tmp.fromArray(flight.guides, k + 4)
          if (tmp.lengthSq() < 0.04) tmp.subVectors(end, c.socket)
          start
            .copy(end)
            .addScaledVector(
              tmp.normalize(),
              -scale * (0.38 + 0.58 * power) * (0.43 + 0.55 * noise(seed + 1)),
            )
        } else {
          const second = (first + 1 + 3 * floor(noise(seed + 2) * (total / 3 - 1))) % total
          start.fromArray(flight.guides, 8 * (i * squads + second))
        }
        // Do not draw a close-up flash through the viewer's face.
        const length = start.distanceTo(end)
        if (length < 0.07 * scale) continue
        if (xr) {
          ray.subVectors(end, start)
          const t = unit(tmp.subVectors(eye, start).dot(ray) / (length * length))
          if (tmp.addScaledVector(ray, -t).length() < 0.28 * scale) continue
        }
        line[0].copy(start)
        line[draw.steps].copy(end)
        const size = min(scale * 1.4, length)
        jagged(line, draw.steps, seed + 9, 0.33 * size)
        const width = (0.71 + 0.39 * power) * (j === 0 ? 1.18 : 0.88) * (xr ? 0.83 : 1)
        stroke(line, draw.steps, light, width, age)
        for (let f = 0; f < draw.forks; f++) {
          const key = seed + 173 * f + 71
          if (f && noise(key) > power * 0.76) continue
          const k = floor(draw.steps * (0.17 + 0.58 * noise(key + 1)))
          ray.subVectors(line[k + 1], line[k - 1]).normalize()
          branch[0].copy(line[k])
          branch[4].copy(line[k]).addScaledVector(ray, size * 0.24)
          tmp.set(noise(key + 2) - 0.5, noise(key + 3) - 0.5, noise(key + 4) - 0.5)
          branch[4].addScaledVector(tmp, size * 0.53)
          jagged(branch, 4, key, 0.15 * size)
          stroke(branch, 4, light * 0.78, width * 0.63, age, true)
        }
      }
    }
    draw.finish()
    root.visible = draw.geo.drawRange.count > 0
  }
  function dispose() {
    if (disposed) return
    disposed = true
    root.visible = false
    root.removeFromParent()
    full.geo.dispose()
    low.geo.dispose()
    material.dispose()
  }
  return { root, update, dispose }
}
