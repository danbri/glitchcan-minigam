// Height data for the terrain layer: Moglob's world-base height tiles
// (Copernicus DEM GLO-90 box means, 35 x 35 Int16 per tile of the geodetic
// quadtree, levels 7-12, metres above the geoid) and the EGM96 geoid at whole
// degrees, the same two inputs from which the Moglob cells took the ground
// under each building (londat cwplans/tools/place-blocks.mjs worldBaseGround
// and build-place-tiles.mjs geoidSampler). Same data, same bilinear rule: the
// terrain and the cells agree by construction.
// Design, licences, measurements: docs/terrain-20261214.md.

/** The world base of the deployed Moglob page (same host as this site). */
export const WORLD_BASE = 'https://danbri.github.io/londat/cwplans/docklands/data/world-base/'
export const DEM_CREDIT =
  'Terrain: Copernicus DEM GLO-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, ' +
  'provided under COPERNICUS by the European Union and ESA; geoid EGM96 (NGA, public domain).'

const GRID = 35

/** Tile bounds [w, s, e, n] in degrees; y counted from the north (WorldCRS84Quad). */
export function tileBounds(L, x, y) {
  const s = 180 / 2 ** L
  return [-180 + x * s, 90 - (y + 1) * s, -180 + (x + 1) * s, 90 - y * s]
}

/** The level-L tile holding a point. */
export function tileAt(L, lon, lat) {
  const s = 180 / 2 ** L
  return [Math.floor((lon + 180) / s), Math.floor((90 - lat) / s)]
}

/** Bilinear height in one 35 x 35 tile: sample (i, j) at w + (i - 1) d, n - (j - 1) d, d = size / 32. */
export function tileHeight(h, b, lon, lat) {
  const d = (b[2] - b[0]) / (GRID - 3)
  const fx = Math.max(0, Math.min(GRID - 1.001, (lon - b[0]) / d + 1))
  const fy = Math.max(0, Math.min(GRID - 1.001, (b[3] - lat) / d + 1))
  const i = Math.floor(fx),
    j = Math.floor(fy),
    u = fx - i,
    v = fy - j,
    o = j * GRID + i
  return (h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + GRID] * (1 - u) + h[o + GRID + 1] * u) * v
}

/** Geoid sampler over a 361 x 181 grid of signed metres (row 0 at 90 N, column 0 at 180 W). */
export function geoidSampler(bytes) {
  const g = new Int8Array(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, 361 * 181)
  return (lon, lat) => {
    const fx = Math.max(0, Math.min(359.999, lon + 180)),
      fy = Math.max(0, Math.min(179.999, 90 - lat))
    const x0 = Math.floor(fx),
      y0 = Math.floor(fy),
      u = fx - x0,
      v = fy - y0
    const at = (x, y) => g[y * 361 + x]
    return (
      (at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u) * (1 - v) +
      (at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u) * v
    )
  }
}

/**
 * A world-base height source. `manifest` is base.json; `readTile(L, x, y)`
 * resolves to an Int16Array of 35 x 35 (injectable for tests). Tiles are
 * cached (about 2.4 kB each) with least-recently-used eviction above `maxTiles`
 * (default 768), or, with a `governor` (governor.js), in its pool "dem" (kind
 * height) by its byte budget (no tile cap unless `maxTiles` is given).
 */
export function worldBaseSource({ manifest, readTile, maxTiles = null, maxFetch = 6, governor = null }) {
  const cap = maxTiles ?? (governor ? Infinity : 768)
  const avail = new Map()
  for (const [L, a] of Object.entries(manifest.dem.tiles)) {
    const s = new Set()
    for (let i = 0; i < a.length; i += 2) s.add(a[i] + ',' + a[i + 1])
    avail.set(Number(L), s)
  }
  const levels = [...avail.keys()].sort((a, b) => a - b)
  const minLevel = levels[0],
    maxLevel = levels[levels.length - 1]
  const tiles = new Map(),
    queue = new Map()
  let inflight = 0,
    tick = 0
  const stats = { loaded: 0, failed: 0, requested: 0, evicted: 0 }
  const key = (L, x, y) => L + '/' + x + '/' + y
  let bytes = 0
  const tell = () => pool?.report({ bytes })
  // Ready tiles not read in this frame, oldest first; tiles carry no distance.
  const pool = governor?.pool('dem', {
    kind: 'height',
    idle: () =>
      [...tiles.entries()]
        .filter(([, t]) => t.state === 'ready' && t.used < tick)
        .map(([k, t]) => ({
          bytes: t.h.byteLength,
          age: tick - t.used,
          visible: false,
          free: () => drop(k),
        })),
    stats: () => ({ tiles: [...tiles.values()].filter((t) => t.state === 'ready').length }),
  })
  // Put a ready tile in the cache; drop one out of it.
  function keep(k, t) {
    const old = tiles.get(k)
    if (old?.state === 'ready') bytes -= old.h.byteLength
    tiles.set(k, t)
    bytes += t.h.byteLength
    tell()
  }
  function drop(k) {
    const t = tiles.get(k)
    if (t?.state !== 'ready') return 0
    tiles.delete(k)
    bytes -= t.h.byteLength
    stats.evicted++
    tell()
    return t.h.byteLength
  }
  const has = (L, x, y) => !!avail.get(L)?.has(x + ',' + y)

  function pump(onLoad) {
    while (inflight < maxFetch && queue.size) {
      let best = null
      for (const q of queue.values()) if (!best || q.L < best.L) best = q
      queue.delete(best.k)
      inflight++
      stats.requested++
      tiles.set(best.k, { state: 'loading', L: best.L })
      Promise.resolve()
        .then(() => readTile(best.L, best.x, best.y))
        .then(
          (h) => {
            if (!(h instanceof Int16Array) || h.length !== GRID * GRID)
              throw Error('bad height tile ' + best.k)
            keep(best.k, {
              state: 'ready',
              L: best.L,
              x: best.x,
              y: best.y,
              h,
              b: tileBounds(best.L, best.x, best.y),
              used: tick,
            })
            stats.loaded++
          },
          (error) => {
            tiles.set(best.k, { state: 'failed', L: best.L })
            stats.failed++
            console.warn('terrain: height tile', best.k, error?.message ?? error)
          },
        )
        .finally(() => {
          inflight--
          trim()
          onLoad?.()
          pump(onLoad)
        })
    }
  }

  function trim() {
    governor?.enforce()
    let ready = 0
    for (const t of tiles.values()) if (t.state === 'ready') ready++
    if (ready <= cap) return
    const old = [...tiles.entries()]
      .filter(([, t]) => t.state === 'ready' && t.used < tick)
      .sort((a, b) => a[1].used - b[1].used)
    for (const [k] of old.slice(0, ready - cap)) drop(k)
  }

  return {
    minLevel,
    maxLevel,
    stats,
    has,
    /** A new frame for the LRU clock. */
    frame() {
      tick++
    },
    /** The loaded tile L/x/y, or null; asks for it when it exists and is not loaded. */
    tile(L, x, y, onLoad) {
      const k = key(L, x, y),
        t = tiles.get(k)
      if (t?.state === 'ready') {
        t.used = tick
        return t
      }
      if (!t && has(L, x, y) && !queue.has(k)) {
        queue.set(k, { k, L, x, y })
        pump(onLoad)
      }
      return null
    },
    /** State of tile L/x/y: 'ready', 'loading', 'failed', 'none' (no such tile) or 'idle'. */
    state(L, x, y) {
      if (!has(L, x, y)) return 'none'
      return tiles.get(key(L, x, y))?.state ?? (queue.has(key(L, x, y)) ? 'loading' : 'idle')
    },
    /** The deepest loaded tile at or above level `upTo` holding the point. */
    deepest(lon, lat, upTo = maxLevel) {
      for (let L = Math.min(upTo, maxLevel); L >= minLevel; L--) {
        const [x, y] = tileAt(L, lon, lat)
        const t = tiles.get(key(L, x, y))
        if (t?.state === 'ready') {
          t.used = tick
          return t
        }
      }
      return null
    },
    /** Metres above the geoid from the deepest loaded tile (0 where none: open sea or no data). */
    height(lon, lat, upTo = maxLevel) {
      const t = this.deepest(lon, lat, upTo)
      return t ? tileHeight(t.h, t.b, lon, lat) : 0
    },
    /** Deepest level with data at a point (loaded or not), or -1. */
    levelAt(lon, lat) {
      for (let L = maxLevel; L >= minLevel; L--) {
        const [x, y] = tileAt(L, lon, lat)
        if (has(L, x, y)) return L
      }
      return -1
    },
    pending: () => inflight + queue.size,
    /** Leave the governor (the terrain is gone). */
    dispose() {
      pool?.dispose()
    },
    /** Load the deepest tile with data at a point (tools and tests; the layer uses tile()). */
    async ensure(lon, lat) {
      const L = this.levelAt(lon, lat)
      if (L < 0) return null
      const [x, y] = tileAt(L, lon, lat)
      const k = key(L, x, y)
      if (tiles.get(k)?.state !== 'ready') {
        const h = await readTile(L, x, y)
        keep(k, { state: 'ready', L, x, y, h, b: tileBounds(L, x, y), used: tick })
        stats.loaded++
      }
      return tiles.get(k)
    },
  }
}

/** Fetch-based reader of a world-base root (manifest and tiles). */
export async function openWorldBase(root = WORLD_BASE, fetchImpl = globalThis.fetch) {
  const base = root.endsWith('/') ? root : root + '/'
  const manifest = await fetchImpl(base + 'base.json').then((r) => {
    if (!r.ok) throw Error('terrain: base.json ' + r.status)
    return r.json()
  })
  const url = (L, x, y) => base + manifest.dem.url.replace('{z}', L).replace('{x}', x).replace('{y}', y)
  const readTile = (L, x, y) =>
    fetchImpl(url(L, x, y)).then((r) => {
      if (!r.ok) throw Error(r.status)
      return r.arrayBuffer().then((b) => new Int16Array(b))
    })
  return { manifest, readTile, credit: manifest.dem.credit }
}

/**
 * Height regions that Lucid Goose serves itself (public/terrain/<id>/, the world-base format, heights only;
 * scripts/build-dem-region.mjs), for places that londat's world base does not cover: Stromboli, the home of
 * fire of the placed dragon (docs/multiverse-20261215.md).
 */
export const REGION_BASES = Object.freeze(['terrain/stromboli/'])

/**
 * One height source from several world bases (the first is the main one, as openWorldBase gives them): the
 * union of their tile lists, each tile read from the first base that lists it.
 */
export function mergeWorldBases(bases) {
  const [main, ...more] = bases
  if (!more.length) return main
  const owner = new Map()
  const tiles = {}
  for (const b of bases)
    for (const [L, a] of Object.entries(b.manifest.dem.tiles)) {
      const out = (tiles[L] ||= [])
      for (let i = 0; i < a.length; i += 2) {
        const k = L + '/' + a[i] + '/' + a[i + 1]
        if (owner.has(k)) continue
        owner.set(k, b)
        out.push(a[i], a[i + 1])
      }
    }
  return {
    manifest: { ...main.manifest, dem: { ...main.manifest.dem, tiles } },
    readTile: (L, x, y) => (owner.get(L + '/' + x + '/' + y) ?? main).readTile(L, x, y),
    credit: main.credit,
  }
}
