// Infinite flat XYZ grid. y runs south (+Z). Tile addresses never depend on
// the render origin, frame order, travel direction, or which LODs are cached.
export function xyzTile(level, x, y, rootSize = 1024) {
  const size = rootSize / 2 ** level
  if (![x, y, level].every(Number.isSafeInteger) || level < 0 || !(size > 0 && Number.isFinite(size)))
    throw RangeError('Invalid XYZ tile')
  return {
    id: level + '/' + x + '/' + y,
    level,
    x,
    y,
    size,
    minX: x * size,
    minZ: y * size,
    centerX: (x + 0.5) * size,
    centerZ: (y + 0.5) * size,
  }
}

// Keep absolute positions in JS doubles. Quantize the common origin before
// writing tile transforms to float matrices. Shift the camera and controls by
// exactly the same delta when this origin changes.
export function tileOrigin({ x, z }, step = 256) {
  if (![x, z, step].every(Number.isFinite) || step <= 0) throw RangeError('Invalid tile origin')
  return { x: Math.round(x / step) * step, z: Math.round(z / step) * step }
}

function distance(tile, p) {
  const dx = Math.max(Math.abs(tile.centerX - p.x) - tile.size / 2, 0)
  const dz = Math.max(Math.abs(tile.centerZ - p.z) - tile.size / 2, 0)
  return Math.hypot(dx, dz, p.y ?? 0)
}

/**
 * update(absoluteCameraPosition) returns a Map of {tile, payload} by XYZ id.
 * load(tile, signal) returns a payload or a Promise for one. The tile covers
 * [minX,minX+size) × [minZ,minZ+size). Build positions relative to its center.
 * Pass signal through to fetch/worker jobs. unload(payload,tile) owns cleanup,
 * including stale results. Ignored aborts hold a concurrency slot until settled.
 *
 * tileBudget counts the whole desired tree, including fallback ancestors.
 * cacheSize adds inactive LRU slots. Budget enough roots for your view radius
 * (e.g. (ceil(2*radius/rootSize)+1)^2). Smaller budgets favor the nearest roots.
 * The time budget limits starts, it cannot preempt a synchronous tile generator.
 */
export class TileStream {
  constructor({
    load,
    unload = () => {},
    onError = (e) => console.warn(e),
    rootSize = 1024,
    maxLevel = 5,
    radius = 1200,
    refine = 1.4,
    hysteresis = 0.28,
    tileBudget = 160,
    cacheSize = 64,
    maxConcurrent = 6,
    loadsPerFrame = 6,
    frameBudgetMs = 3,
    retryMs = 1500,
  }) {
    if (typeof load !== 'function') throw new TypeError('TileStream needs load(tile, signal)')
    if (
      ![rootSize, radius, refine].every((v) => Number.isFinite(v) && v > 0) ||
      ![hysteresis, retryMs].every((v) => Number.isFinite(v) && v >= 0) ||
      ![tileBudget, maxConcurrent, loadsPerFrame].every((v) => Number.isSafeInteger(v) && v > 0) ||
      ![cacheSize, maxLevel].every((v) => Number.isSafeInteger(v) && v >= 0) ||
      maxLevel > 40 ||
      !(frameBudgetMs > 0)
    )
      throw RangeError('Invalid TileStream settings')
    Object.assign(this, {
      load,
      unload,
      onError,
      rootSize,
      maxLevel,
      radius,
      refine,
      hysteresis,
      tileBudget,
      cacheSize,
      maxConcurrent,
      loadsPerFrame,
      frameBudgetMs,
      retryMs,
    })
    this.visible = new Map()
    this.ready = new Map()
    this.pending = new Map()
    this.failed = new Map()
    this.split = new Set()
    this.active = 0
    this.stats = {
      loaded: 0,
      errors: 0,
      evicted: 0,
      aborted: 0,
      depth: 0,
      visible: 0,
      resident: 0,
      pending: 0,
      queued: 0,
      desired: 0,
    }
  }

  plan(p) {
    const { rootSize, radius, refine, hysteresis, maxLevel, tileBudget } = this
    const wanted = new Map(),
      roots = [],
      nextSplit = new Set(),
      candidates = []
    function make(level, x, y) {
      const tile = xyzTile(level, x, y, rootSize)
      return { tile, dist: distance(tile, p) }
    }
    // Never enumerate an unbounded grid when the view radius exceeds the budget.
    const extent = Math.min(radius, rootSize * Math.ceil(Math.sqrt(tileBudget)))
    const cx = Math.floor(p.x / rootSize),
      cy = Math.floor(p.z / rootSize)
    if (
      ![cx, cy].every((i) => Number.isSafeInteger(i) && Math.abs(i) + tileBudget < 2 ** (52 - maxLevel))
    )
      throw RangeError('Camera outside exact XYZ range')
    const span = Math.ceil(extent / rootSize)
    for (let y = cy - span; y <= cy + span; y++)
      for (let x = cx - span; x <= cx + span; x++) {
        const n = make(0, x, y)
        if (n.dist <= radius || (x === cx && y === cy)) roots.push(n)
      }
    roots.sort((a, b) => a.dist - b.dist)
    roots.length = Math.min(roots.length, tileBudget)
    const admit = (n) => {
      const t = n.tile
      wanted.set(t.id, n)
      n.priority = n.dist / t.size / (this.split.has(t.id) ? 1 + hysteresis : 1)
      if (t.level < maxLevel && n.priority < refine && n.dist <= radius) candidates.push(n)
    }
    roots.forEach(admit)
    while (candidates.length && wanted.size + 4 <= tileBudget) {
      // Refine the largest apparent tile first. Existing splits retain their
      // priority over a wider band to avoid thrashing at the LOD boundary.
      let best = 0
      for (let i = 1; i < candidates.length; i++)
        if (candidates[i].priority < candidates[best].priority) best = i
      const parent = candidates.splice(best, 1)[0],
        { x, y, level, id } = parent.tile
      nextSplit.add(id)
      parent.children = []
      for (let i = 0; i < 4; i++) {
        const child = make(level + 1, 2 * x + (i & 1), 2 * y + (i >> 1))
        parent.children.push(child)
        admit(child)
      }
    }
    this.split = nextSplit
    return { roots, wanted }
  }

  start(tile) {
    const controller = new AbortController(),
      { id } = tile
    this.pending.set(id, controller)
    this.active++
    const settle = () => {
      this.active--
      if (this.pending.get(id) !== controller) return false
      this.pending.delete(id)
      return true
    }
    const accept = (payload) => {
      if (!settle()) return this.unload(payload, tile)
      this.ready.set(id, { tile, payload })
      this.stats.loaded++
    }
    const reject = (e) => {
      if (!settle()) return
      this.failed.set(id, performance.now() + this.retryMs)
      this.stats.errors++
      this.onError(e, tile)
    }
    let result
    try {
      result = this.load(tile, controller.signal)
    } catch (e) {
      reject(e)
      return
    }
    if (result && typeof result.then === 'function') Promise.resolve(result).then(accept, reject)
    else accept(result)
  }

  abort(id, controller) {
    this.pending.delete(id)
    this.stats.aborted++
    controller.abort()
  }

  update(position) {
    if (this.disposed) throw Error('TileStream is disposed')
    if (!Number.isFinite(position.y ?? 0)) throw RangeError('Invalid camera elevation')
    const { roots, wanted } = this.plan(position)
    for (const [id, controller] of this.pending) if (!wanted.has(id)) this.abort(id, controller)
    for (const id of this.failed.keys()) if (!wanted.has(id)) this.failed.delete(id)
    const queue = []
    let cached = 0
    for (const id of this.ready.keys()) if (!wanted.has(id)) cached++
    for (const [id, entry] of this.ready) {
      if (cached <= this.cacheSize) break
      if (wanted.has(id)) continue
      this.ready.delete(id)
      this.unload(entry.payload, entry.tile)
      this.stats.evicted++
      cached--
    }
    const start = performance.now()
    for (const [id, n] of wanted) {
      const entry = this.ready.get(id)
      if (entry) {
        this.ready.delete(id)
        this.ready.set(id, entry)
      } else if (!this.pending.has(id) && (this.failed.get(id) ?? 0) <= start) queue.push(n)
    }
    let starts = 0
    for (const { tile } of queue) {
      if (
        this.active >= this.maxConcurrent ||
        starts >= this.loadsPerFrame ||
        (starts && performance.now() - start >= this.frameBudgetMs)
      )
        break
      this.failed.delete(tile.id)
      this.start(tile)
      starts++
    }
    // An atomic quartet replaces its parent. A single slow child must never
    // uncover a hole, even when the grandchildren of another child are ready.
    this.visible.clear()
    let depth = 0
    const show = ({ tile, children }) => {
      if (children?.every((n) => this.ready.has(n.tile.id))) return children.forEach(show)
      const entry = this.ready.get(tile.id)
      if (!entry) return
      this.visible.set(tile.id, entry)
      depth = Math.max(depth, tile.level)
    }
    roots.forEach(show)
    Object.assign(this.stats, {
      visible: this.visible.size,
      depth,
      resident: this.ready.size,
      pending: this.active,
      desired: wanted.size,
      queued: queue.length - starts,
      cached,
    })
    return this.visible
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    for (const [id, c] of this.pending) this.abort(id, c)
    for (const { tile, payload } of this.ready.values()) this.unload(payload, tile)
    this.visible.clear()
    this.ready.clear()
    this.failed.clear()
    this.split.clear()
    Object.assign(this.stats, {
      visible: 0,
      resident: 0,
      pending: 0,
      queued: 0,
      desired: 0,
      cached: 0,
      depth: 0,
    })
  }
}
