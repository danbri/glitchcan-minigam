// Morton-ordered clusters live beside the editable records. A cluster may
// stand in for its members only when its entire three-sigma support fits
// within a pixel or so. Original IDs (including equal-depth ties) survive
// selection, so brush picking, undo and export always see the authored data.
const TILE = 32
const CHUNK = 16384
export const lodSlots = (count) => (count < 16384 ? 0 : Math.ceil(count / TILE))

function spread10(x) {
  x = (x | (x << 16)) & 0x30000ff
  x = (x | (x << 8)) & 0x300f00f
  x = (x | (x << 4)) & 0x30c30c3
  return (x | (x << 2)) & 0x9249249
}

// Yield between fixed-size chunks. Even million-point imports never need a
// whole spatial index rebuild in the middle of a headset frame.
function* build(rows, count) {
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity
  for (let i = 0, j = 0; i < count; i++, j += 16) {
    minX = Math.min(minX, rows[j])
    minY = Math.min(minY, rows[j + 1])
    minZ = Math.min(minZ, rows[j + 2])
    maxX = Math.max(maxX, rows[j])
    maxY = Math.max(maxY, rows[j + 1])
    maxZ = Math.max(maxZ, rows[j + 2])
    if (i % CHUNK === CHUNK - 1) yield
  }
  const sx = 1023 / (maxX - minX || 1),
    sy = 1023 / (maxY - minY || 1),
    sz = 1023 / (maxZ - minZ || 1)
  const morton = new Uint32Array(count)
  let order = new Uint32Array(count),
    temp = new Uint32Array(count)
  for (let i = 0, j = 0; i < count; i++, j += 16) {
    morton[i] =
      spread10((rows[j] - minX) * sx) |
      (spread10((rows[j + 1] - minY) * sy) << 1) |
      (spread10((rows[j + 2] - minZ) * sz) << 2)
    order[i] = i
    if (i % CHUNK === CHUNK - 1) yield
  }
  const bins = new Uint32Array(1024)
  for (let shift = 0; shift < 30; shift += 10) {
    bins.fill(0)
    for (let i = 0; i < count; i++) {
      bins[(morton[i] >>> shift) & 1023]++
      if (i % CHUNK === CHUNK - 1) yield
    }
    for (let i = 0, sum = 0; i < 1024; i++) {
      const n = bins[i]
      bins[i] = sum
      sum += n
    }
    for (let i = 0; i < count; i++) {
      const id = order[i]
      temp[bins[(morton[id] >>> shift) & 1023]++] = id
      if (i % CHUNK === CHUNK - 1) yield
    }
    const prev = order
    order = temp
    temp = prev
  }

  const slots = lodSlots(count)
  const proxies = new Float32Array(slots * 16)
  const bounds = new Float64Array(slots * 4)
  for (let t = 0; t < slots; t++) {
    const start = t * TILE,
      end = Math.min(start + TILE, count)
    let x = 0,
      y = 0,
      z = 0,
      r = 0,
      g = 0,
      b = 0,
      w = 0,
      transmittance = 1
    for (let i = start; i < end; i++) {
      const j = order[i] * 16
      const a = Math.max(0, Math.min(1, rows[j + 15]))
      x += rows[j] * a
      y += rows[j + 1] * a
      z += rows[j + 2] * a
      r += rows[j + 12] * a
      g += rows[j + 13] * a
      b += rows[j + 14] * a
      w += a
      transmittance *= 1 - a
    }
    if (!w) {
      if (t % 128 === 127) yield
      continue
    }
    x /= w
    y /= w
    z /= w
    let radius = 0,
      xx = 0,
      yy = 0,
      zz = 0
    for (let i = start; i < end; i++) {
      const j = order[i] * 16
      const a = Math.max(0, Math.min(1, rows[j + 15]))
      if (!a) continue
      const dx = rows[j] - x,
        dy = rows[j + 1] - y,
        dz = rows[j + 2] - z
      const u = rows[j + 8],
        v = rows[j + 9],
        s = rows[j + 10]
      radius = Math.max(radius, Math.sqrt(dx * dx + dy * dy + dz * dz) + 3 * Math.max(u, v, s))
      // Diagonal spatial moments with the orientation-averaged variance
      // of the members. Subpixel clusters need no stored eigenvectors.
      const variance = (u * u + v * v + s * s) / 3
      xx += a * (dx * dx + variance)
      yy += a * (dy * dy + variance)
      zz += a * (dz * dz + variance)
    }
    const j = t * 16
    bounds[t * 4] = proxies[j] = x
    bounds[t * 4 + 1] = proxies[j + 1] = y
    bounds[t * 4 + 2] = proxies[j + 2] = z
    bounds[t * 4 + 3] = radius
    proxies[j + 7] = 1
    proxies[j + 8] = Math.sqrt(xx / w)
    proxies[j + 9] = Math.sqrt(yy / w)
    proxies[j + 10] = Math.sqrt(zz / w)
    // Overlaying N identical opaque Gaussian kernels integrates to H_N
    // kernels of coverage (H_N is the Nth harmonic number). Approximate
    // that gain for fractional opacity, or a dense cloud will darken when
    // many subpixel filter footprints collapse into one. The spare sigma.w
    // lane carries the extra screen-space filter variance.
    proxies[j + 11] = Math.log1p(0.65 * Math.max(0, w - 1))
    proxies[j + 12] = r / w
    proxies[j + 13] = g / w
    proxies[j + 14] = b / w
    proxies[j + 15] = 1 - transmittance
    if (t % 128 === 127) yield
  }
  return new Clusters(count, order, proxies, bounds)
}

class Clusters {
  constructor(count, order, proxies, bounds) {
    this.count = count
    this.order = order
    this.proxies = proxies
    this.bounds = bounds
    this.states = new Uint8Array(proxies.length / 16)
    this.mask = new Uint32Array(Math.ceil((count + this.states.length) / 32))
  }

  select(m, width, height, economy, allowMerge = true) {
    // Matrix rows (not model scale) retain a conservative bound under
    // non-uniform scale, skew and asymmetric XR eye projections.
    const sw = Math.hypot(m[3], m[7], m[11])
    const sx = Math.hypot(m[0], m[4], m[8]) + sw
    const sy = Math.hypot(m[1], m[5], m[9]) + sw
    const sz = Math.hypot(m[2], m[6], m[10])
    const far = Math.hypot(m[3] - m[2], m[7] - m[6], m[11] - m[10])
    const scale = 0.5 * Math.max(width * sx, height * sy)
    const padX = 1 + 4 / width,
      padY = 1 + 4 / height
    const tolerance = economy ? 1.4 : 0.8
    const { states, bounds, proxies } = this
    let dirty = false,
      merged = 0,
      culled = 0
    for (let t = 0, j = 0; t < states.length; t++, j += 4) {
      const x = bounds[j],
        y = bounds[j + 1],
        z = bounds[j + 2],
        r = bounds[j + 3]
      const d = m[3] * x + m[7] * y + m[11] * z + m[15],
        near = d - r * sw
      const depth = m[2] * x + m[6] * y + m[10] * z + m[14]
      let state = 1
      if (
        !proxies[t * 16 + 15] ||
        d + r * sw <= 0 ||
        depth + r * sz < 0 ||
        depth - d > r * far ||
        (d > 3 * r * sw &&
          (Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > d * padX + 2 * r * sx ||
            Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > d * padY + 2 * r * sy))
      ) {
        state = 0
        culled++
      } else if (
        allowMerge &&
        depth > r * sz &&
        d - depth > r * far &&
        r * scale < near * tolerance * (states[t] === 2 ? 1.15 : 1)
      ) {
        state = 2
        merged++
      }
      dirty ||= states[t] !== state
      states[t] = state
    }
    this.merged = merged
    this.culled = culled
    this.full = merged + culled === 0
    return dirty
  }

  // Spatial order would flicker at tied depths. A bitset enumerates the
  // selected rows in the exact same order as the original scene instead.
  visibleMask() {
    const { order, count, mask, states } = this
    mask.fill(0)
    for (let t = 0; t < states.length; t++) {
      if (!states[t]) continue
      if (states[t] === 2) {
        const id = count + t
        mask[id >>> 5] |= 1 << (id & 31)
      } else {
        const end = Math.min(count, (t + 1) * TILE)
        for (let i = t * TILE; i < end; i++) {
          const id = order[i]
          mask[id >>> 5] |= 1 << (id & 31)
        }
      }
    }
    return mask
  }
}

export function buildSplatLOD(rows, count) {
  const steps = build(rows, count)
  return function advance(budgetMs = 1.5) {
    const deadline = performance.now() + budgetMs
    do {
      const next = steps.next()
      if (next.done) return next.value
    } while (performance.now() < deadline)
    return null
  }
}
