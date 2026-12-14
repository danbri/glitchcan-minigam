// The whole of Drift City for #titancity, streamed by block: every 8 x 8 lot
// block of the city (titan-city-plan.js cityBlocks, about 340) has a far item
// (one box per lot, Drift's farInfo) and, near the eye, a detail item (the
// block's buildings, tubes, signs, markets, trees: planBlock). The layer only
// decides which items are visible, as terrain and Moglob cells do; the world
// merges the visible items into a few draws with mesh-batch.js. Detail items
// are made a few per frame, reported to the governor's pool 'titan-city' with
// their drawn vertices, refused when the pool has no room, and freed when the
// governor asks for idle items or when they have been hidden for a while.
// Units: Drift's local metres (x east, z south of the city centre).
// Design and measurements: docs/titan-world-20261214.md, section 7.
import { Group } from 'three'
import { BLOCK_LOTS, cityBlocks, planBlock } from './titan-city-plan.js'

export const STREAM_DEFAULTS = Object.freeze({
  detail: 450, // metres from the eye to a block's edge for full detail (divided by the governor's SSE factor)
  hysteresis: 90, // metres more before a detailed block goes back to its far boxes
  perUpdate: 3, // detail items made in one update at most (about 3 ms each in Node)
  keepFrames: 600, // hidden detail items are freed after this many updates
  far: 7000, // metres: the city's blocks out to here
})

/**
 * gen: createDriftGen(). build: { far(block, plan) -> Object3D | null,
 * detail(block, plan) -> { object, bytes, vertices } } (three.js objects in
 * the source root's space, metres). Options: STREAM_DEFAULTS, governor,
 * tubes (plan the tube network), onPlan(plan) (once per block: the people,
 * the graph). Returns { root, update(eye, alt), planOf, blocks, shownDetail,
 * stats, dispose } (root holds farRoot and detailRoot, one batcher each).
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
  const blocks = cityBlocks(gen, { far: o.far }).map((b) => ({ ...b, plan: null, far: null, detail: null, shown: null, used: -1, dist: Infinity }))
  const byKey = new Map(blocks.map((b) => [b.key, b]))
  const stats = { blocks: blocks.length, detailed: 0, far: 0, made: 0, freed: 0, refused: 0, planned: 0, planMs: 0, vertices: 0, bytes: 0, detailRadius: o.detail }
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
    b.detail.object.removeFromParent()
    b.detail.dispose?.()
    const bytes = b.detail.bytes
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
          .map((b) => ({ bytes: b.detail.bytes, age: frameNo - b.used, distance: b.dist, visible: false, free: () => freeDetail(b) })),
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
    const D = o.detail / (governor?.sseScale?.() ?? 1)
    stats.detailRadius = D
    let change = false
    const want = []
    for (const b of blocks) {
      const dx = Math.max(0, Math.abs(eye[0] - b.centre[0]) - half),
        dz = Math.max(0, Math.abs(eye[1] - b.centre[1]) - half)
      b.dist = Math.hypot(dx, dz, Math.max(0, alt - 120))
      const keep = b.shown === 'detail' ? D + o.hysteresis : D
      b.wantDetail = b.dist < keep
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
      if (pool && !pool.room(d.bytes, d.vertices)) {
        d.dispose?.()
        stats.refused++
        break
      }
      addV += d.vertices
      addB += d.bytes
      d.object.visible = false
      detailRoot.add(d.object)
      b.detail = d
      made++
      stats.made++
    }
    let detailed = 0,
      far = 0,
      vertices = 0,
      bytes = 0
    for (const b of blocks) {
      const show = b.wantDetail && b.detail ? 'detail' : b.far ? 'far' : null
      if (show !== b.shown) {
        if (b.detail) b.detail.object.visible = show === 'detail'
        if (b.far) b.far.visible = show === 'far'
        b.shown = show
        change = true
      }
      if (show === 'detail') {
        b.used = frameNo
        detailed++
        vertices += b.detail.vertices
      } else if (show === 'far') {
        far++
        vertices += b.far.userData.vertices ?? 0
      }
      if (b.detail) bytes += b.detail.bytes
      if (b.detail && show !== 'detail' && frameNo - b.used > o.keepFrames) freeDetail(b)
    }
    stats.detailed = detailed
    stats.far = far
    stats.vertices = vertices
    stats.bytes = bytes
    pool?.report({ bytes, vertices })
    return change
  }

  return {
    root,
    farRoot,
    detailRoot,
    blocks,
    update,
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
