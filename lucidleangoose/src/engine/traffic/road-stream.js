// Road tiles in and out of a lane graph as the eye moves: a world says which
// source files cover a disc (filesNear) and how to load one into road lines in
// local metres (load); this keeps the lane graph's chunks (a square grid of
// `chunk` metres, lanes.js chunkRoads) loaded within `radius` of the eye and
// unloads them past `radius * keep`. Files load once and stay cached (a few
// hundred kilobytes each in Moglob). Docs: docs/traffic-20261215.md, section 2.
import { chunkRoads, chunksNear } from './lanes.js'

/**
 * graph: createLaneGraph; filesNear(x, z, r) -> [file keys]; load(key) -> Promise<[road lines in metres]>.
 * Returns { update(x, z) -> Promise (resolves when the chunks for this eye are in), stats, ready }.
 */
export function createRoadStream(graph, { filesNear, load, chunk = 250, radius = 1200, keep = 1.3, maxFiles = 24 } = {}) {
  const files = new Map() // key -> { promise, chunks: Map<chunk key, roads> | null, used }
  const loaded = new Set() // chunk keys in the graph
  const stats = { files: 0, chunks: 0, added: 0, removed: 0, ms: 0 }
  let busy = null,
    last = null
  function file(key) {
    let f = files.get(key)
    if (!f) {
      f = { chunks: null, used: 0 }
      f.promise = Promise.resolve(load(key))
        .catch(() => [])
        .then((roads) => {
          f.chunks = chunkRoads(roads ?? [], chunk)
          return f
        })
      files.set(key, f)
      stats.files = files.size
    }
    return f.promise
  }
  /** Bring the graph to the eye (x, z): add chunks within radius, drop those past radius * keep. */
  async function update(x, z) {
    if (busy) return busy
    busy = (async () => {
      const keys = filesNear(x, z, radius)
      const fs = await Promise.all(keys.map(file))
      const t0 = performance.now()
      const want = new Set(chunksNear(x, z, radius, chunk))
      const hold = new Set(chunksNear(x, z, radius * keep, chunk))
      for (const k of [...loaded]) {
        if (hold.has(k)) continue
        graph.removeChunk(k)
        loaded.delete(k)
        stats.removed++
      }
      for (const k of want) {
        if (loaded.has(k)) continue
        // a chunk's lines from every file that has some (a line near a file's edge can be in two files)
        const roads = []
        for (const f of fs) {
          f.used = t0
          const list = f.chunks?.get(k)
          if (list) roads.push(...list)
        }
        graph.addChunk(k, roads)
        loaded.add(k)
        stats.added++
      }
      // forget files no chunk needs (the least recently used past maxFiles)
      if (files.size > maxFiles) {
        const live = new Set(keys)
        const old = [...files.entries()].filter(([k]) => !live.has(k)).sort((a, b) => a[1].used - b[1].used)
        for (const [k] of old.slice(0, files.size - maxFiles)) files.delete(k)
      }
      stats.chunks = loaded.size
      stats.ms = performance.now() - t0
      last = [x, z]
    })().finally(() => {
      busy = null
    })
    return busy
  }
  return {
    update,
    stats,
    loaded,
    /** The eye the graph was last built for, [x, z], or null. */
    get centre() {
      return last
    },
  }
}
