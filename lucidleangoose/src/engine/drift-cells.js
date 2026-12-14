// Adapted from danbri/glitchcan-minigam, drift-city/src/world.js (hsh, vnoise,
// citySdf, zoneAt, computeBase, updateWindow). Reference snapshot:
// https://danbri.github.io/glitchcan-minigam/drift-city/dist/city.html
// SHA-256 5edfd992218c62a6610e56413cbccf6fbb9fddd27014542020b08d7f5661442a
// The harbour arm and its approach are in one tangent frame. Absolute cell
// addresses never wrap. At this scale only the core's noise lattice wraps.
export const DRIFT_CELL_SIZE = 26
export const DRIFT_WINDOW_SIZE = 32
const storageKey = 'lucid-goose.drift.heights.v1'
const half = DRIFT_WINDOW_SIZE / 2

function hash(x, z, k) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(k, 1442695041)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) & 0xffffff) / 16777216
}
const smooth = (u) => u * u * (3 - 2 * u)

function noise(x, z, spacing, k, period = 0) {
  const px = x / spacing,
    pz = z / spacing
  const ix = Math.floor(px),
    iz = Math.floor(pz)
  const wrap = (i) => (period ? ((i % period) + period) % period : i)
  const a = hash(wrap(ix), wrap(iz), k),
    b = hash(wrap(ix + 1), wrap(iz), k)
  const c = hash(wrap(ix), wrap(iz + 1), k),
    d = hash(wrap(ix + 1), wrap(iz + 1), k)
  const u = smooth(px - ix),
    v = smooth(pz - iz)
  const lo = a + (b - a) * u,
    hi = c + (d - c) * u
  return lo + (hi - lo) * v
}
const clamp01 = (x) => Math.max(0, Math.min(1, x))
const forest = (x, z) =>
  smooth(clamp01((0.7 * noise(x, z, 260, 7) + 0.3 * noise(x, z, 90, 8) - 0.5) / (0.66 - 0.5)))

// Union of the noisy central disc and the capsule ending at (3300,-3300).
// Keep the industrial belt (4), spaceport (5) and adjacent old town (2).
function district(x, z) {
  if (x < 0 || z > 0 || x > 3680 || z < -3680) return 0
  const r = Math.hypot(x, z)
  const t = clamp01((x * 3300 - z * 3300) / (2 * 3300 ** 2))
  const arm = Math.hypot(x - 3300 * t, z + 3300 * t)
  const core = 1700 + 380 * (noise(x, z, 1248, 201, 16) - 0.5) + 200 * (noise(x, z, 624, 202, 32) - 0.5)
  if (Math.min(r - core, arm - 380) > -13) return 0
  if (arm < 460 && r > 1530) return t < 0.72 ? 4 : 5
  return x >= 832 && z <= -832 ? 2 : 0
}

function modernTop(cell) {
  const { h, v, roof, fl, egg } = cell
  const body = h * (v < 0.4 ? 1.06 : 1)
  return Math.max(
    body + 0.3 + (h > 80 ? 15 : 0),
    roof ? body + 3.5 + 0.12 * h : 0,
    fl & 2 ? h + 7.3 : 0,
    egg === 23 ? body + 4.5 : egg === 21 ? body + 1.3 : 0,
  )
}

function top(cell) {
  const { h, typ, roof, v, wx, wz } = cell
  if (typ === 1) return modernTop(cell)
  if (typ === 2) {
    const extent =
      v < 0.45
        ? h + 4 + Math.min(wx, wz) * 0.62 + 2.8
        : v < 0.78
          ? Math.max(h * 2.2 + 0.5, h * 1.95 + 3.2)
          : h + wx * 0.32 + 0.5
    return Math.max(extent, roof ? h * 1.1 + 6.5 : 0)
  }
  if (typ === 9) return Math.max(12, h + (v >= 0.22 && v < 0.4 ? 17 : 2.5))
  // Drift's empty pad bound of 5.6 m cuts off the two 12 m light masts.
  if (typ === 10)
    return v < 0.28 ? h + 4 : v < 0.43 ? 12 : v < 0.63 ? 24 : v < 0.78 ? 17 : v < 0.9 ? 27 : 42
  if (typ === 4) return h + 4.5
  if (typ === 0) return Math.max(5.6, h + 0.5)
  return 0
}

function towerFlags(cell, cb, X, Z, r4) {
  const { x, z, zone, typ, v, h, wx, wz, offx, offz } = cell
  const modern = typ === 1,
    twist = modern && v >= 0.72
  if (r4 > (modern ? 0.86 - 0.2 * cb + 0.1 : 0.97)) cell.roof = 1
  const nd = 0.12 + 0.3 * smooth(clamp01((noise(X, Z, 350, 33) - 0.42) / (0.7 - 0.42)))
  if (!twist && hash(x, z, 50) < 0.15 + 0.6 * nd) cell.fl |= 1
  if (modern && v >= 0.4 && !twist && h < 32 && hash(x, z, 51) < 0.07) {
    cell.fl |= 2
    cell.roof = 0
  }
  if (modern && nd > 0.35 && hash(x, z, 53) < 0.18) cell.fl |= 4
  if (hash(x, z, 54) < 0.3 + 0.6 * nd) cell.fl |= 1024
  if (modern && !twist) {
    if (hash(x, z, 55) < 0.3) cell.fl |= 64
    const side = (Math.floor(hash(x * 7919 + z * 104729, 1, 40) * 4) + 3) % 4
    const sign = side & 1 ? -1 : 1
    const wall = side < 2 ? offx + sign * wx : offz + sign * wz
    if (Math.abs(wall) <= 7.45 && hash(x, z, 56) < 0.35) cell.fl |= 128
    if (!cell.roof && !(cell.fl & 2)) {
      const e = hash(x, z, 70)
      if (e < 0.014) cell.egg = 21
      else if (zone === 5 && h < 60 && e < 0.06) cell.egg = 23
    }
  }
  if (modern && h > 45 && hash(x, z, 57) < 0.3 + 0.5 * nd) cell.fl |= 256
  if (hash(x, z, 58) < 0.035) cell.fl |= 512
}

function populate(cell, X, Z, r4) {
  const { x, z, zone, v } = cell
  const r = hash(x, z, 1),
    y = hash(x, z, 2)
  for (let j = 0; j < 4 && !cell.treeTop; j++)
    for (let i = 0; i < 4; i++) {
      const f = forest(x * DRIFT_CELL_SIZE - 5 + i * 12, z * DRIFT_CELL_SIZE - 5 + j * 12)
      if (smooth(clamp01((f - 0.12) / (0.55 - 0.12))) > 0.015) {
        cell.treeTop = 17
        break
      }
    }
  if (forest(X, Z) > 0.55) {
    if (r < 0.3) {
      cell.typ = 4
      cell.h = 14 + 24 * y
      cell.offx = cell.offz = 0
    }
    return
  }
  if (zone === 4 && r < 0.72) {
    cell.typ = 9
    cell.offx = cell.offz = 0
    cell.h =
      v < 0.22
        ? 70 + 30 * y
        : v < 0.4
          ? 48 + 12 * y
          : v < 0.55
            ? 50 + 12 * y
            : v < 0.75
              ? 16 + 5 * y
              : 11 + 3 * y
    return
  }
  if (zone === 5 && r < 0.62) {
    cell.typ = 10
    cell.offx = cell.offz = 0
    cell.h = v < 0.28 ? 44 + 22 * y : v < 0.43 ? 0 : v < 0.63 ? 18 : v < 0.78 ? 15 : v < 0.9 ? 20 : 34
    return
  }
  // In these two port zones all remaining lots are modern towers. Only the
  // small old town approach also has plazas and historic buildings.
  const cb = noise(X, Z, 420, 9)
  const oldTown = zone === 2
  if (oldTown && r < 0.07) {
    cell.typ = 0
    cell.h = 4 + 8 * y
    return
  }
  if (oldTown && r < 0.07 + (0.02 + 0.14 * cb * cb) * 0.09 + (0.06 + 0.22 * cb) * 0.3 + 0.72) {
    cell.typ = 2
    cell.h = 10 + 16 * y
  } else {
    cell.typ = 1
    cell.h = Math.max(12, (18 + 130 * y * y * y) * (zone === 4 ? 0.3 : zone === 5 ? 0.4 : 0.5))
  }
  towerFlags(cell, cb, X, Z, r4)
}

const address = (x, z) => `drift/${x}/${z}`

export function driftCell(x, z) {
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z))
    throw RangeError('Expected integral Drift cell coordinates')
  const X = (x + 0.5) * DRIFT_CELL_SIZE,
    Z = (z + 0.5) * DRIFT_CELL_SIZE
  const zone = district(X, Z)
  const r2 = hash(x, z, 3),
    r3 = hash(x, z, 4),
    r4 = hash(x, z, 5)
  const wx = 5 + 3.5 * r2,
    wz = 5 + 3.5 * r3
  const cell = {
    id: address(x, z),
    x,
    z,
    zone,
    wild: !zone,
    typ: 5,
    fl: zone ? zone << 15 : 262144,
    roof: 0,
    treeTop: 0,
    egg: 0,
    v: hash(x, z, 6),
    s: hash(x, z, 7),
    offx: (r3 - 0.5) * 2 * (9 - wx),
    offz: (r4 - 0.5) * 2 * (9 - wz),
    wx,
    wz,
    h: 0,
  }
  if (zone) populate(cell, X, Z, r4)
  cell.top = top(cell)
  cell.baseHeight = cell.h
  cell.editable =
    cell.typ === 1 || cell.typ === 2 || cell.typ === 9 || (cell.typ === 10 && cell.v < 0.28)
  cell.edited = false
  return cell
}

function baseFor(id) {
  if (typeof id !== 'string' || !/^drift\/\d{1,3}\/-\d{1,3}$/.test(id)) return
  const [, x, z] = id.split('/')
  const cell = driftCell(+x, +z)
  if (cell.id === id && cell.editable) return cell
}
function apply(cell, patch) {
  if (!patch) return cell
  cell.edited = true
  cell.h = patch.height
  cell.top = top(cell)
  return cell
}
function browserStorage() {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

// CPU residents and editable deltas have independent lifetimes. Both
// coordinates passed to update are absolute metres (east, south).
export class DriftCells {
  constructor(storage = browserStorage()) {
    this.cells = new Map()
    this.edits = new Map()
    this.stats = { loaded: 0, evicted: 0, resident: 0, edited: 0, cx: null, cz: null }
    this.revision = 0
    this.storage = storage
    this.persistent = !!storage
    let raw
    try {
      raw = storage?.getItem(storageKey)
    } catch {
      this.persistent = false
    }
    if (!raw) return
    let records
    try {
      records = JSON.parse(raw)
    } catch {
      return
    }
    if (!Array.isArray(records)) return
    for (const item of records) {
      if (!Array.isArray(item)) continue
      const [id, height] = item
      if (!Number.isFinite(height) || height < 8 || height > 160) continue
      const cell = baseFor(id)
      if (cell && cell.h !== height) this.edits.set(id, { height })
    }
    this.stats.edited = this.edits.size
  }

  update(worldX, worldZ) {
    const cx = Math.floor(worldX / DRIFT_CELL_SIZE),
      cz = Math.floor(worldZ / DRIFT_CELL_SIZE)
    if (
      ![worldX, worldZ].every(Number.isFinite) ||
      ![cx, cz].every((i) => Number.isSafeInteger(Math.abs(i) + half))
    )
      throw RangeError('Invalid Drift camera coordinates')
    const { cells, stats } = this
    if (stats.cx === cx && stats.cz === cz) return cells
    for (const [id, { x, z }] of cells) {
      if (x < cx - half || x >= cx + half || z < cz - half || z >= cz + half) {
        cells.delete(id)
        stats.evicted++
      }
    }
    for (let z = cz - half; z < cz + half; z++)
      for (let x = cx - half; x < cx + half; x++) {
        const id = address(x, z)
        if (cells.has(id)) continue
        cells.set(id, apply(driftCell(x, z), this.edits.get(id)))
        stats.loaded++
      }
    Object.assign(stats, { cx, cz, resident: cells.size })
    this.revision++
    return cells
  }

  edit(id, { height } = {}) {
    if (!Number.isFinite(height)) throw RangeError('Expected a finite building height in metres')
    const cell = baseFor(id)
    if (!cell) throw RangeError('Expected an editable Drift building')
    height = Math.min(160, Math.max(8, height))
    if (height === cell.baseHeight) this.edits.delete(id)
    else this.edits.set(id, { height })
    return this.commit(cell)
  }

  reset(id) {
    const cell = baseFor(id)
    if (!cell) throw RangeError('Expected an editable Drift building')
    this.edits.delete(id)
    return this.commit(cell)
  }

  commit(cell) {
    const { id } = cell
    apply(cell, this.edits.get(id))
    if (this.cells.has(id)) this.cells.set(id, cell)
    this.revision++
    this.stats.edited = this.edits.size
    if (this.storage) {
      try {
        if (this.edits.size)
          this.storage.setItem(
            storageKey,
            JSON.stringify(Array.from(this.edits, ([key, value]) => [key, value.height])),
          )
        else this.storage.removeItem(storageKey)
        this.persistent = true
      } catch {
        this.persistent = false
      }
    }
    return cell
  }
}
