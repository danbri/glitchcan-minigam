// The whole of Drift City for #titancity, streamed by block: every 8 x 8 lot
// block of the city (titan-city-plan.js cityBlocks, about 340) has a far item
// (one box per lot, Drift's farInfo) and, near the eye, a detail item (the
// block's buildings, tubes, signs, markets, trees: planBlock). The layer only
// decides which items are visible, as terrain and Moglob cells do; the world
// merges the visible items into a few draws with mesh-batch.js. Detail items
// are made a few per frame, reported to the governor's pool 'titan-city' with
// their drawn vertices, refused when the pool has no room, and freed when the
// governor asks for idle items or when they have been hidden for a while.
// A detailed block has a core item (buildings, lights, signs) and two band
// items of which one is shown: 'near' (fine tubes, trees, stalls, SDF forms)
// within `near` metres of the eye, 'mid' (the same, coarser) further out. Far
// items that the haze hides (farVisible) are not drawn. Items carry a batch
// chunk (a group of chunk x chunk blocks), so mesh-batch.js rebuilds a few
// blocks at a time and spreads a jump over frames; settle() keeps a block's far
// boxes until its detail is in the batch (no hole while a chunk waits).
// Units: Drift's local metres (x east, z south of the city centre).
// Design and measurements: docs/titan-world-20261214.md, sections 7 and 8.
import { Group } from 'three'
import { BLOCK_LOTS, cityBlocks, planBlock } from './titan-city-plan.js'

export const STREAM_DEFAULTS = Object.freeze({
  detail: 450, // metres from the eye to a block's edge for full detail (divided by the governor's SSE and drawn factors)
  hysteresis: 90, // metres more before a detailed block goes back to its far boxes
  near: 120, // metres from the eye to a block's edge for the near band (divided by the governor's SSE and drawn factors)
  nearHysteresis: 30, // metres more before a block goes from the near band to the mid band
  chunk: 4, // blocks on a side of a batch chunk of detail items
  perUpdate: 3, // detail items made in one update at most (about 3 ms each in Node)
  keepFrames: 600, // hidden detail items are freed after this many updates
  far: 7000, // metres: the city's blocks out to here
})

/**
 * gen: createDriftGen(). build: { far(block, plan) -> Object3D | null,
 * detail(block, plan) -> { object, bytes, vertices, bands?: { near, mid } } }
 * (three.js objects in the source root's space, metres; a band is
 * { object, bytes, vertices }). Options: STREAM_DEFAULTS, governor, tubes
 * (plan the tube network), onPlan(plan) (once per block: the people, the
 * graph), farVisible(block, eye, alt) (false: the haze hides the block's far
 * boxes). Returns { root, update(eye, alt), settle(isDrawn), planOf, blocks,
 * shownDetail, stats, dispose } (root holds farRoot and detailRoot, one batcher
 * each).
 */
export function createCityStream(gen, build, options = {}) {
  const o = { ...STREAM_DEFAULTS, ...options }
  const governor = o.governor ?? null
  // Two roots, so a batcher each: the far boxes change seldom and stay merged while detail blocks come and go.
  const root = new Group()
  root.name = 'Drift City blocks'
  const farRoot = new Group(),
    detailRoot = new Group()
  farRoot.name = 'Drift City far boxes'
  detailRoot.name = 'Drift City detail blocks'
  root.add(farRoot, detailRoot)
  const half = (BLOCK_LOTS * gen.C) / 2
  const blocks = cityBlocks(gen, { far: o.far }).map((b) => ({ ...b, plan: null, far: null, detail: null, shown: null, band: null, used: -1, dist: Infinity }))
  const byKey = new Map(blocks.map((b) => [b.key, b]))
  const stats = { blocks: blocks.length, detailed: 0, near: 0, far: 0, hazed: 0, made: 0, freed: 0, refused: 0, planned: 0, planMs: 0, vertices: 0, bytes: 0, detailRadius: o.detail, nearRadius: o.near }
  // The batch chunk of a block's detail items: chunk x chunk blocks.
  const chunkOf = (b) => 'b' + Math.floor(b.bx / o.chunk) + ',' + Math.floor(b.bz / o.chunk)
  const objectsOf = (d) => [d.object, ...(d.bands ? [d.bands.near?.object, d.bands.mid?.object] : [])].filter(Boolean)
  const bandOf = (d, band) => (d.bands ? d.bands[band] ?? null : null)
  const detailVertices = (d, band) => d.vertices + (bandOf(d, band)?.vertices ?? 0)
  const detailBytes = (d) => d.bytes + (d.bands?.near?.bytes ?? 0) + (d.bands?.mid?.bytes ?? 0)
  let frameNo = 0,
    disposed = false

  function planOf(b) {
    if (typeof b === 'string') b = byKey.get(b)
    if (!b) return null
    if (!b.plan) {
      const t0 = globalThis.performance?.now() ?? 0
      b.plan = planBlock(gen, b.bx, b.bz, { tubes: o.tubes !== false })
      stats.planned++
      stats.planMs += (globalThis.performance?.now() ?? 0) - t0
      o.onPlan?.(b.plan)
    }
    return b.plan
  }
  /** The block (and its plan) of Drift's local point x, z, or null outside the city's blocks. */
  function blockAt(x, z) {
    const S = BLOCK_LOTS * gen.C
    return byKey.get(Math.floor(x / S) + ',' + Math.floor(z / S)) ?? null
  }

  function freeDetail(b) {
    if (!b.detail) return 0
    for (const obj of objectsOf(b.detail)) obj.removeFromParent()
    b.detail.dispose?.()
    const bytes = detailBytes(b.detail)
    b.detail = null
    if (b.shown === 'detail') b.shown = null
    stats.freed++
    return bytes
  }
  const pool =
    governor?.pool('titan-city', {
      kind: 'geometry',
      idle: () =>
        blocks
          .filter((b) => b.detail && b.shown !== 'detail')
          .map((b) => ({ bytes: detailBytes(b.detail), age: frameNo - b.used, distance: b.dist, visible: false, free: () => freeDetail(b) })),
      stats: () => ({ detailed: stats.detailed, far: stats.far }),
    }) ?? null

  // Far items: made once, for every block (16,000 boxes in about 90 ms).
  for (const b of blocks) {
    const plan = { far: null }
    const far = build.far(b, plan)
    if (far) {
      far.visible = false
      farRoot.add(far)
      b.far = far
    }
  }

  /**
   * eye: Drift's local [x, z] and alt (metres above the ground). Returns true
   * when the visible set changed (the batcher then rebuilds).
   */
  function update(eye, alt = 0, { perUpdate = o.perUpdate } = {}) {
    if (disposed) return false
    frameNo++
    // the tier's and quality step's error, times the drawn-triangle controller's (as terrain.js and moglob-cells.js)
    const sse = (governor?.sseScale?.() ?? 1) * (governor?.drawScale?.() ?? 1)
    const D = o.detail / sse,
      N = o.near / sse
    stats.detailRadius = D
    stats.nearRadius = N
    let change = false
    const want = []
    for (const b of blocks) {
      const dx = Math.max(0, Math.abs(eye[0] - b.centre[0]) - half),
        dz = Math.max(0, Math.abs(eye[1] - b.centre[1]) - half)
      b.dist = Math.hypot(dx, dz, Math.max(0, alt - 120))
      const keep = b.shown === 'detail' ? D + o.hysteresis : D
      b.wantDetail = b.dist < keep
      b.wantBand = b.dist < (b.band === 'near' ? N + o.nearHysteresis : N) ? 'near' : 'mid'
      if (b.wantDetail && !b.detail) want.push(b)
    }
    // Make the nearest missing detail items first, a few per update.
    want.sort((a, b) => a.dist - b.dist)
    let made = 0,
      addV = 0,
      addB = 0
    for (const b of want) {
      if (made >= perUpdate) break
      const plan = planOf(b)
      const d = build.detail(b, plan)
      if (!d) continue
      // the pool holds what it drew last update plus what this update made so far
      pool?.report({ bytes: stats.bytes + addB, vertices: stats.vertices + addV })
      const dv = detailVertices(d, b.wantBand),
        db = detailBytes(d)
      if (pool && !pool.room(db, dv)) {
        d.dispose?.()
        stats.refused++
        break
      }
      addV += dv
      addB += db
      for (const obj of objectsOf(d)) {
        obj.visible = false
        obj.userData.batchChunk = chunkOf(b)
        detailRoot.add(obj)
      }
      b.detail = d
      made++
      stats.made++
    }
    let detailed = 0,
      near = 0,
      far = 0,
      hazed = 0,
      vertices = 0,
      bytes = 0
    for (const b of blocks) {
      let show = b.wantDetail && b.detail ? 'detail' : b.far ? 'far' : null
      // far boxes the haze hides completely are not drawn (the sky behind them is the haze colour)
      if (show === 'far' && o.farVisible && !o.farVisible(b, eye, alt)) (show = null), hazed++
      const band = show === 'detail' ? b.wantBand : null
      if (show !== b.shown || band !== b.band) {
        if (b.detail) {
          b.detail.object.visible = show === 'detail'
          const bn = bandOf(b.detail, 'near'),
            bm = bandOf(b.detail, 'mid')
          if (bn) bn.object.visible = band === 'near'
          if (bm) bm.object.visible = band === 'mid'
        }
        // a block going into detail keeps its far boxes until settle() finds its detail drawn
        if (b.far && show !== 'detail') b.far.visible = show === 'far'
        b.shown = show
        b.band = band
        change = true
      }
      if (show === 'detail') {
        b.used = frameNo
        detailed++
        if (band === 'near') near++
        vertices += detailVertices(b.detail, band)
      } else if (show === 'far') {
        far++
        vertices += b.far.userData.vertices ?? 0
      }
      if (b.detail) bytes += detailBytes(b.detail)
      if (b.detail && show !== 'detail' && frameNo - b.used > o.keepFrames) freeDetail(b)
    }
    stats.detailed = detailed
    stats.near = near
    stats.far = far
    stats.hazed = hazed
    stats.vertices = vertices
    stats.bytes = bytes
    pool?.report({ bytes, vertices })
    return change
  }

  /**
   * After the detail batcher's update: a block shown in detail hides its far boxes only once the batcher draws
   * its core item (isDrawn(object)); until then the far boxes stand in (no hole while a chunk waits its turn).
   * Returns true when a far item changed (the far batcher then rebuilds).
   */
  function settle(isDrawn) {
    let change = false
    for (const b of blocks) {
      if (b.shown !== 'detail' || !b.far) continue
      const v = !isDrawn(b.detail.object)
      if (b.far.visible !== v) (b.far.visible = v), (change = true)
    }
    return change
  }

  return {
    root,
    farRoot,
    detailRoot,
    blocks,
    update,
    settle,
    planOf,
    blockAt,
    /** The plans of the blocks drawn at full detail now. */
    shownDetail: () => blocks.filter((b) => b.shown === 'detail').map((b) => b.plan),
    stats,
    options: o,
    dispose() {
      disposed = true
      for (const b of blocks) freeDetail(b)
      root.removeFromParent()
      pool?.dispose()
    },
  }
}
